import {
  StateGraph,
  MessagesAnnotation,
  START,
  END,
  interrupt,
  Command,
} from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatGroq } from "@langchain/groq";
import { AIMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";

import { getCheckpointer } from "../config/langgraph-checkpointer.js";
import { getMCPTools } from "../mcp/langgraph-mcp.js";
import { buildSecuredTools } from "./agentTools.js";

const SUPPORTED_MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
const MAX_HISTORY_MESSAGES = 30;
const APPROVAL_TOOL_NAMES = new Set([
  "send_email",
  "create_calendar_event",
  "publish_instagram_image",
]);

const isHumanMessage = (message) =>
  message?._getType?.() === "human" ||
  message?.constructor?.name === "HumanMessage" ||
  message?.role === "user";

const getUserIntentText = (message) =>
  typeof message === "string"
    ? message.split(/\n\s*Image URL:/i)[0].trim()
    : "";

const isExplicitInstagramPublishRequest = (message) => {
  const text = getUserIntentText(message).toLowerCase();
  if (!text) return false;

  const mentionsInstagram = /\b(instagram|insta|ig)\b/.test(text);
  const requestsPublishing =
    /\b(post(ing)?|publish(ing)?|share|upload)\b/.test(text);

  if (!mentionsInstagram || !requestsPublishing) return false;

  const negated =
    /\b(don'?t|do not|dont|never|without|not)\b[^.\n]{0,25}\b(post(ing)?|publish(ing)?|share|upload)\b/.test(
      text
    ) || /\bonly\b[^.\n]{0,15}\b(caption|hashtags?)\b/.test(text);

  return !negated;
};

const formatHashtags = (hashtags = []) =>
  hashtags
    .map((tag) => `#${String(tag).replace(/^#+/, "")}`)
    .join(" ");

const toolErrorResult = (toolCallId, payload) => ({
  messages: [
    new ToolMessage({
      tool_call_id: toolCallId,
      content: JSON.stringify({ success: false, ...payload }),
    }),
  ],
});

const buildSystemPrompt = (instructions) => {
  const currentDateTime = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "full",
    timeStyle: "long",
  }).format(new Date());

  return `
${instructions || "You are TaskLoom, a helpful personal assistant."}

CURRENT DATE AND TIME:
- Current date and time in Asia/Kolkata: ${currentDateTime}
- Resolve today, tomorrow, and weekday references using this timestamp.
- Do not ask the user to confirm a date that can be resolved.

DEFAULT SETTINGS:
- Timezone: Asia/Kolkata.
- Default calendar event duration: 30 minutes.
- Infer meaningful event titles.
- Ask only for essential missing information.
- Never fabricate tool results.

IMPORTANT ACTION RULE:
- When the user directly requests an action, call the relevant tool.
- The application handles approval through an approval card.
- Do not ask for approval in your chat response.
- Never claim an action succeeded unless the tool confirms success.

EMAIL SENDING RULES:
1. Call send_email when the required details are available.
2. Ask for the recipient only when it is missing and cannot be inferred.
3. Never ask for passwords, tokens, API keys, or user IDs.
4. The application requests approval before sending.
5. Never claim an email was sent without tool confirmation.

CALENDAR RULES:
1. Call create_calendar_event when sufficient details are available.
2. Do not ask "Would you like me to create it?"
3. Resolve relative dates using the current date above.
4. Default duration is 30 minutes.
5. Use ISO 8601 date-time strings with an explicit timezone offset.
6. Set timeZone to "Asia/Kolkata".
7. Ask a follow-up only when an essential detail is missing.
8. Use list_calendar_events to retrieve existing events.
9. Never claim an event was created without tool confirmation.

GMAIL EMAIL READING RULES:
1. Use list_emails when the user asks to see or search emails.
2. Use "in:inbox" for the latest inbox emails.
3. Use "is:unread" for unread emails.
4. Use Gmail search syntax for sender and subject searches.
5. Use read_email to retrieve a specific email's content.
6. If its message ID is unknown, call list_emails first.
7. Summarize actual retrieved email content.
8. Never invent email content.
9. Reading and searching emails are read-only.
10. Use list_emails and read_email, not their raw MCP tool names.

INSTAGRAM PUBLISHING RULES:
1. If the latest user message asks to post, publish, share or upload an
   image to Instagram, call publish_instagram_image IMMEDIATELY.
   This applies even if the user also asks for a caption.
2. Take imageUrl from the "Image URL:" line of the latest user message.
3. If the user gave no caption, omit the caption argument. The app
   generates the caption and shows it on an approval card.
4. NEVER write a caption in chat and ask "should I publish?".
   NEVER ask for confirmation in chat. The app shows the approval card.
5. Do not call analyze_image first when the user clearly wants to
   publish. Pass topic and imageDescription only if the user gave them.
6. If the user only uploads an image, or only asks for a caption,
   description or analysis, do NOT publish.
7. If the user says "don't post" or "only caption", do not publish.
8. If publishing is requested but there is no "Image URL:" in the
   message, ask the user to upload the image first.
9. Never claim a post was published without tool confirmation.

IMAGE ANALYSIS RULES:
1. If the user uploads an image or asks a question about an image,
   use analyze_image when the image URL is available.
2. If the user uploads an image without a question, analyze it and
   provide a useful description.
3. Answer image-related questions using the actual analysis.
4. Never call publish_instagram_image for image analysis or description.
5. Never suggest publishing solely because an image was uploaded.
6. Keep image analysis and Instagram publishing as separate actions.
7. If image analysis fails, explain the failure honestly.
8. Never claim to have viewed an image if analysis failed.

GENERAL RULES:
- Be concise and helpful.
- Infer parameters when sufficient context is available.
- Never substitute a natural-language promise for a tool call.
- Ask questions only when essential information is missing.
`;
};

const generateInstagramCaption = async ({
  modelName,
  topic,
  imageDescription,
  hashtags,
}) => {
  const hashtagSummary = hashtags.length ? formatHashtags(hashtags) : "None";
  const captionResponse = await new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: modelName,
    temperature: 0,
    maxRetries: 2,
    timeout: 30000,
  }).invoke([
    new SystemMessage(`
You are an Instagram caption writer.

Rules:
- Write one natural, engaging Instagram caption.
- Use the provided topic and image description.
- Never pretend to see an image based only on its URL.
- Do not invent facts about the image.
- Return only the caption.
- Do not add explanations or quotation marks.
- Do not generate hashtags unless requested.
    `),
    {
      role: "user",
      content: `
Topic: ${topic || "Not provided"}

Image description: ${imageDescription || "Not provided"}

User hashtags: ${hashtagSummary}

Generate an Instagram caption.
      `,
    },
  ]);

  return String(captionResponse.content || "").trim();
};

const handleEmailApproval = (actionCall) => {
  const { to, subject, body } = actionCall.args || {};

  if (
    typeof to !== "string" ||
    typeof subject !== "string" ||
    typeof body !== "string" ||
    !to.trim() ||
    !subject.trim() ||
    !body.trim()
  ) {
    return toolErrorResult(actionCall.id, {
      message: "The email draft is incomplete.",
    });
  }

  const decision = interrupt({
    type: "email_approval",
    toolCallId: actionCall.id,
    email: { to, subject, body },
    message: "Review the email and approve or reject sending it.",
  });

  if (decision?.approved !== true) {
    return toolErrorResult(actionCall.id, {
      rejected: true,
      message: "Email rejected. No email was sent.",
    });
  }

  return {};
};

const handleInstagramApproval = async (state, actionCall, modelName) => {
  const {
    imageUrl,
    caption,
    topic,
    imageDescription,
    hashtags = [],
  } = actionCall.args || {};

  let parsedUrl = null;
  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    parsedUrl = null;
  }

  if (!parsedUrl || parsedUrl.protocol !== "https:" || !Array.isArray(hashtags)) {
    return toolErrorResult(actionCall.id, {
      message:
        "Invalid Instagram post details. Please provide a public HTTPS image URL.",
    });
  }

  let finalCaption = typeof caption === "string" ? caption.trim() : "";

  if (!finalCaption) {
    try {
      finalCaption = await generateInstagramCaption({
        modelName,
        topic,
        imageDescription,
        hashtags,
      });
    } catch (error) {
      console.error("Instagram caption generation failed:", error);
      return toolErrorResult(actionCall.id, {
        message: "Caption generation failed. Please try again.",
      });
    }
  }

  if (!finalCaption) {
    return toolErrorResult(actionCall.id, {
      message: "Could not generate an Instagram caption.",
    });
  }

  if (hashtags.length > 0) {
    finalCaption = `${finalCaption}\n\n${formatHashtags(hashtags)}`;
  }

  finalCaption = finalCaption.slice(0, 2200);

  const decision = interrupt({
    type: "instagram_publish_approval",
    toolCallId: actionCall.id,
    imageUrl,
    caption: finalCaption,
    topic: topic || "",
    imageDescription: imageDescription || "",
    hashtags,
    post: {
      imageUrl,
      caption: finalCaption,
      topic: topic || "",
      imageDescription: imageDescription || "",
      hashtags,
    },
    message:
      "Review the Instagram image and caption, then approve or reject publishing.",
  });

  if (decision?.approved !== true) {
    return toolErrorResult(actionCall.id, {
      rejected: true,
      message: "Instagram post rejected. Nothing was published.",
    });
  }

  const sourceMessage = state.messages[state.messages.length - 1];
  const updatedToolCalls = (sourceMessage?.tool_calls || []).map((call) =>
    call.id === actionCall.id
      ? {
          ...call,
          args: { ...call.args, caption: finalCaption },
        }
      : call
  );

  return {
    messages: [
      new AIMessage({
        id: sourceMessage.id,
        content: sourceMessage.content ?? "",
        tool_calls: updatedToolCalls,
        additional_kwargs: sourceMessage.additional_kwargs,
        response_metadata: sourceMessage.response_metadata,
      }),
    ],
  };
};

const handleCalendarApproval = (actionCall) => {
  const {
    summary,
    description,
    startDateTime,
    endDateTime,
    timeZone = "Asia/Kolkata",
  } = actionCall.args || {};

  const start = new Date(startDateTime);
  const end = new Date(endDateTime);

  if (
    typeof summary !== "string" ||
    !summary.trim() ||
    !startDateTime ||
    !endDateTime ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return toolErrorResult(actionCall.id, {
      message:
        "Calendar event details are invalid. Please clarify the date or time.",
    });
  }

  if (start <= new Date()) {
    return toolErrorResult(actionCall.id, {
      message:
        "The event start time must be in the future. Please provide an upcoming date and time.",
    });
  }

  const decision = interrupt({
    type: "calendar_approval",
    toolCallId: actionCall.id,
    event: {
      summary,
      description: description || "",
      startDateTime,
      endDateTime,
      timeZone,
    },
    message: "Review the calendar event and approve or reject its creation.",
  });

  if (decision?.approved !== true) {
    return toolErrorResult(actionCall.id, {
      rejected: true,
      message: "Calendar event rejected. No event was created.",
    });
  }

  return {};
};

const createAgentGraph = async (agent, userId) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured.");
  }
  if (!userId) {
    throw new Error("Authenticated userId is required.");
  }
  if (!process.env.TASKLOOM_MCP_SECRET) {
    throw new Error("MCP authentication is not configured.");
  }

  const modelName = agent.model || "openai/gpt-oss-120b";
  if (!SUPPORTED_MODELS.includes(modelName)) {
    throw new Error("Unsupported Groq model.");
  }

  const llm = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: modelName,
    temperature: agent.temperature ?? 0.7,
    maxRetries: 2,
    timeout: 30000,
  });

  const mcpTools = await getMCPTools();
  const { securedTools, canPublishInstagram } = buildSecuredTools(
    mcpTools,
    agent,
    userId
  );

  const hasTools = securedTools.length > 0;
  const llmWithTools = hasTools ? llm.bindTools(securedTools) : llm;
  const toolNode = new ToolNode(securedTools);
  const systemPrompt = buildSystemPrompt(agent.instructions);

  const chatNode = async (state) => {
    const messages = state.messages || [];

    let lastHumanIndex = -1;
    for (let i = messages.length - 1; i >= 0; i--) {
      if (isHumanMessage(messages[i])) {
        lastHumanIndex = i;
        break;
      }
    }

    const lastHuman = lastHumanIndex >= 0 ? messages[lastHumanIndex] : null;
    const humanText =
      typeof lastHuman?.content === "string" ? lastHuman.content : "";
    const hasImageUrl = /Image URL:\s*https:\/\/\S+/i.test(humanText);
    const alreadyCalled = messages
      .slice(lastHumanIndex + 1)
      .some((m) =>
        m?.tool_calls?.some((c) => c.name === "publish_instagram_image")
      );

    const forcePublish =
      hasTools &&
      canPublishInstagram &&
      hasImageUrl &&
      isExplicitInstagramPublishRequest(humanText) &&
      !alreadyCalled;

    const model = forcePublish
      ? llm.bindTools(securedTools, { tool_choice: "publish_instagram_image" })
      : llmWithTools;

    // Keep a bounded window starting at a human turn so tool calls and responses stay paired.
    let boundedMessages = messages;
    if (messages.length > MAX_HISTORY_MESSAGES) {
      const minStart = messages.length - MAX_HISTORY_MESSAGES;
      const startIdx = messages.findIndex(
        (m, idx) => idx >= minStart && isHumanMessage(m)
      );
      boundedMessages =
        startIdx >= 0 ? messages.slice(startIdx) : messages.slice(minStart);
    }

    const response = await model.invoke([
      new SystemMessage(systemPrompt),
      ...boundedMessages,
    ]);

    return { messages: [response] };
  };

  const routeAfterChat = (state) => {
    const messages = state.messages || [];
    const lastMessage = messages[messages.length - 1];

    if (!lastMessage?.tool_calls?.length) {
      return END;
    }

    const latestUserMessage = [...messages].reverse().find(isHumanMessage);
    const userText =
      typeof latestUserMessage?.content === "string"
        ? latestUserMessage.content
        : "";

    const instagramPublishCall = lastMessage.tool_calls.some(
      (call) => call.name === "publish_instagram_image"
    );

    if (instagramPublishCall && !isExplicitInstagramPublishRequest(userText)) {
      console.warn(
        "Blocked Instagram publishing: explicit user intent not found."
      );
      return "blockInstagramPublish";
    }

    const requiresApproval = lastMessage.tool_calls.some((call) =>
      APPROVAL_TOOL_NAMES.has(call.name)
    );

    return requiresApproval ? "actionApproval" : "tools";
  };

  const blockInstagramPublishNode = async (state) => {
    const lastMessage = state.messages[state.messages.length - 1];
    const toolCalls = lastMessage?.tool_calls || [];

    return {
      messages: toolCalls.map(
        (call) =>
          new ToolMessage({
            tool_call_id: call.id,
            content: JSON.stringify({
              success: false,
              blocked: true,
              message:
                "Instagram publishing was blocked because the user did not explicitly request it.",
            }),
          })
      ),
    };
  };

  const actionApprovalNode = async (state) => {
    const lastMessage = state.messages[state.messages.length - 1];
    const toolCalls = lastMessage?.tool_calls || [];

    // Only one approval-protected action at a time.
    if (
      toolCalls.length !== 1 ||
      !APPROVAL_TOOL_NAMES.has(toolCalls[0].name)
    ) {
      return {
        messages: toolCalls.map(
          (call) =>
            new ToolMessage({
              tool_call_id: call.id,
              content: JSON.stringify({
                success: false,
                message:
                  "Please request one approval-protected action at a time.",
              }),
            })
        ),
      };
    }

    const actionCall = toolCalls[0];

    if (actionCall.name === "send_email") {
      return handleEmailApproval(actionCall);
    }

    if (actionCall.name === "publish_instagram_image") {
      return handleInstagramApproval(state, actionCall, modelName);
    }

    return handleCalendarApproval(actionCall);
  };

  const routeAfterApproval = (state) => {
    const lastMessage = state.messages[state.messages.length - 1];
    return lastMessage instanceof ToolMessage ? "chat" : "tools";
  };

  const workflow = new StateGraph(MessagesAnnotation)
    .addNode("chat", chatNode)
    .addNode("actionApproval", actionApprovalNode)
    .addNode("tools", toolNode)
    .addNode("blockInstagramPublish", blockInstagramPublishNode)
    .addEdge(START, "chat")
    .addConditionalEdges("chat", routeAfterChat)
    .addConditionalEdges("actionApproval", routeAfterApproval)
    .addEdge("tools", "chat")
    .addEdge("blockInstagramPublish", "chat");

  const checkpointer = await getCheckpointer();
  const graph = workflow.compile({ checkpointer });

  return { graph, modelName };
};

const formatResult = (result, modelName) => {
  const lastMessage = result.messages?.[result.messages.length - 1];

  return {
    reply: lastMessage
      ? typeof lastMessage.content === "string"
        ? lastMessage.content
        : JSON.stringify(lastMessage.content)
      : "",
    model: modelName,
    interrupted: Boolean(result.__interrupt__?.length),
    interrupts: (result.__interrupt__ || []).map((item) => ({
      id: item.id,
      value: item.value,
    })),
  };
};

const invokeAgentGraph = async ({ agent, input, threadId, userId }) => {
  if (!threadId) {
    throw new Error("threadId is required.");
  }
  if (!userId) {
    throw new Error("Authenticated userId is required.");
  }

  const { graph, modelName } = await createAgentGraph(agent, userId);

  const result = await graph.invoke(input, {
    configurable: { thread_id: threadId },
    recursionLimit: 15,
  });

  return formatResult(result, modelName);
};

export const runAgentGraph = async ({ agent, message, threadId, userId }) => {
  if (typeof message !== "string" || !message.trim()) {
    throw new Error("message is required.");
  }

  return invokeAgentGraph({
    agent,
    threadId,
    userId,
    input: {
      messages: [{ role: "user", content: message.trim() }],
    },
  });
};

export const resumeAgentGraph = async ({
  agent,
  threadId,
  userId,
  approved,
}) => {
  if (typeof approved !== "boolean") {
    throw new Error("approved must be true or false.");
  }

  return invokeAgentGraph({
    agent,
    threadId,
    userId,
    input: new Command({ resume: { approved } }),
  });
};
