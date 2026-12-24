import { DynamicStructuredTool } from "@langchain/core/tools";
import * as z from "zod/v4";
import jwt from "jsonwebtoken";

const PROTECTED_TOOL_NAMES = new Set([
  "taskloom_send_email",
  "send_email",
  "taskloom_create_calendar_event",
  "create_calendar_event",
  "taskloom_list_calendar_events",
  "list_calendar_events",
  "taskloom_list_emails",
  "list_emails",
  "taskloom_read_email",
  "read_email",
  "taskloom_publish_instagram_image",
  "publish_instagram_image",
  "taskloom_analyze_image",
  "analyze_image",
  "taskloom_web_search",
  "web_search",
]);

const findTool = (tools, names) =>
  tools.find((tool) => names.includes(tool.name));

const makeAuthToken = (userId) =>
  jwt.sign({}, process.env.TASKLOOM_MCP_SECRET, {
    algorithm: "HS256",
    subject: String(userId),
    expiresIn: "2m",
    issuer: "taskloom-backend",
    audience: "taskloom-mcp",
  });

const invokeMcpTool = async (tool, args) => {
  if (!tool) {
    throw new Error("Requested MCP tool is not available.");
  }

  const result = await tool.invoke(args);

  if (result?.isError) {
    const message = Array.isArray(result.content)
      ? result.content.map((item) => item.text || "").join("\n")
      : "MCP tool failed.";

    throw new Error(message || "MCP tool failed.");
  }

  return typeof result === "string" ? result : JSON.stringify(result);
};

const createAuthenticatedTool = ({
  mcpTool,
  userId,
  name,
  description,
  schema,
  mapArgs = (args) => args,
}) =>
  new DynamicStructuredTool({
    name,
    description,
    schema,
    func: async (args) =>
      invokeMcpTool(mcpTool, {
        authToken: makeAuthToken(userId),
        ...mapArgs(args),
      }),
  });

export const buildSecuredTools = (mcpTools, agent, userId) => {
  const hasConfiguredTools = Array.isArray(agent.tools);
  const enabledToolIds = new Set(hasConfiguredTools ? agent.tools : []);
  const isToolEnabled = (toolId) =>
    !hasConfiguredTools || enabledToolIds.has(toolId);

  const sendEmailMcpTool = findTool(mcpTools, [
    "taskloom_send_email",
    "send_email",
  ]);
  const createCalendarMcpTool = findTool(mcpTools, [
    "taskloom_create_calendar_event",
    "create_calendar_event",
  ]);
  const listCalendarMcpTool = findTool(mcpTools, [
    "taskloom_list_calendar_events",
    "list_calendar_events",
  ]);
  const listEmailsMcpTool = findTool(mcpTools, [
    "taskloom_list_emails",
    "list_emails",
  ]);
  const readEmailMcpTool = findTool(mcpTools, [
    "taskloom_read_email",
    "read_email",
  ]);
  const publishInstagramImageMcpTool = findTool(mcpTools, [
    "taskloom_publish_instagram_image",
    "publish_instagram_image",
  ]);
  const analyzeImageMcpTool = findTool(mcpTools, [
    "taskloom_analyze_image",
    "analyze_image",
  ]);
  const webSearchMcpTool = findTool(mcpTools, [
    "taskloom_web_search",
    "web_search",
  ]);

  const securedTools = mcpTools.filter(
    (tool) => !PROTECTED_TOOL_NAMES.has(tool.name)
  );

  if (sendEmailMcpTool && isToolEnabled("gmail.send")) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: sendEmailMcpTool,
        userId,
        name: "send_email",
        description: `
Send an email using the authenticated user's connected Gmail account.

Infer a suitable email subject and body from the user's request.

If the user says "send an email and say hello":
- Subject: Hello
- Body: hello

Ask for the recipient email only if it is missing and cannot be
inferred from the conversation.

Never ask for authentication tokens, API keys, passwords, or user IDs.

The application will request explicit approval before sending the email.
`,
        schema: z.object({
          to: z.string().email().describe("Recipient email address"),
          subject: z.string().trim().min(1).max(200).describe("Email subject"),
          body: z.string().trim().min(1).max(20000).describe("Email body"),
        }),
      })
    );
  }

  if (createCalendarMcpTool && isToolEnabled("event.schedule")) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: createCalendarMcpTool,
        userId,
        name: "create_calendar_event",
        description: `
Create an event in the authenticated user's primary Google Calendar.

Infer the title and description from the user's request.

Date and time rules:
- Interpret today, tomorrow, and weekday references using the current
  date and time supplied in the conversation.
- Default timezone: Asia/Kolkata.
- If duration is missing, use 30 minutes.
- Use ISO 8601 date-time strings with explicit timezone offsets.
- If an essential meeting time is missing and cannot be inferred,
  ask the user instead of inventing a time.

The application requires explicit approval before creating an event.
`,
        schema: z.object({
          summary: z
            .string()
            .trim()
            .min(1)
            .max(200)
            .describe("Calendar event title"),
          description: z
            .string()
            .trim()
            .max(5000)
            .optional()
            .describe("Event description"),
          startDateTime: z
            .string()
            .datetime({ offset: true })
            .describe("Event start in ISO 8601 with timezone offset"),
          endDateTime: z
            .string()
            .datetime({ offset: true })
            .describe("Event end in ISO 8601 with timezone offset"),
          timeZone: z
            .string()
            .trim()
            .min(1)
            .default("Asia/Kolkata")
            .describe("IANA timezone"),
        }),
      })
    );
  }

  if (listCalendarMcpTool && isToolEnabled("event.schedule")) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: listCalendarMcpTool,
        userId,
        name: "list_calendar_events",
        description: `
Retrieve events from the authenticated user's primary Google Calendar.

Examples:
- "What are my meetings today?"
- "Show tomorrow's events."
- "What meetings do I have this week?"

Infer the requested date range using Asia/Kolkata unless the user
specifies another timezone.

Use ISO 8601 date-time strings with explicit timezone offsets.
Use maxResults 10 by default.

This is a read-only action and does not require approval.
`,
        schema: z.object({
          timeMin: z
            .string()
            .datetime({ offset: true })
            .describe("Start of the requested date range"),
          timeMax: z
            .string()
            .datetime({ offset: true })
            .describe("End of the requested date range"),
          maxResults: z.number().int().min(1).max(50).default(10),
        }),
      })
    );
  }

  if (listEmailsMcpTool && isToolEnabled("gmail.read")) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: listEmailsMcpTool,
        userId,
        name: "list_emails",
        description: `
Search or list emails from the authenticated user's connected Gmail.

Examples:
- Show my latest emails.
- Show unread emails.
- Find emails from a specific sender.
- Find emails about an invoice.

Use Gmail search syntax:
- in:inbox
- is:unread
- from:someone@example.com
- subject:invoice
- newer_than:7d

Rules:
- For latest inbox emails, use "in:inbox".
- For unread emails, use "is:unread".
- Use maxResults 10 by default.
- This is read-only and does not require approval.
- Never invent email results.
`,
        schema: z.object({
          query: z
            .string()
            .trim()
            .max(500)
            .optional()
            .default("")
            .describe("Gmail search query"),
          maxResults: z
            .number()
            .int()
            .min(1)
            .max(25)
            .optional()
            .default(10)
            .describe("Maximum number of emails"),
        }),
        mapArgs: ({ query, maxResults }) => ({
          query: query || "in:inbox",
          maxResults,
        }),
      })
    );
  }

  if (readEmailMcpTool && isToolEnabled("gmail.read")) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: readEmailMcpTool,
        userId,
        name: "read_email",
        description: `
Read the full content of a specific email from the authenticated
user's connected Gmail account.

Use the messageId returned by list_emails.

Workflow:
1. If the email ID is unknown, call list_emails first.
2. Select the relevant email from the results.
3. Call read_email with its messageId.
4. Summarize the actual retrieved content.

This is read-only and does not require approval.
Never invent email content.
`,
        schema: z.object({
          messageId: z.string().trim().min(1).describe("Gmail message ID"),
        }),
      })
    );
  }

  if (analyzeImageMcpTool && isToolEnabled("image.analyze")) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: analyzeImageMcpTool,
        userId,
        name: "analyze_image",
        description: `
Analyze an image using the vision model.

Use this tool when the user asks to explain, describe,
inspect, or understand an image.

Pass the publicly accessible image URL and the user's question.
Return the actual analysis from the image, not guesses based on its URL.
`,
        schema: z.object({
          imageUrl: z
            .string()
            .url()
            .describe("Publicly accessible image URL"),
          prompt: z
            .string()
            .trim()
            .min(1)
            .max(2000)
            .default("Describe this image clearly.")
            .describe("What the user wants to know about the image"),
        }),
      })
    );
  }

  if (webSearchMcpTool && isToolEnabled("web.search")) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: webSearchMcpTool,
        userId,
        name: "web_search",
        description:
          "Search the web for current information. Use this read-only tool when the user asks for recent facts, news, or web lookups.",
        schema: z.object({
          query: z.string().trim().min(1).max(500).describe("Search query"),
          maxResults: z.number().int().min(1).max(10).optional().default(5),
        }),
      })
    );
  }

  const canPublishInstagram =
    Boolean(publishInstagramImageMcpTool) && isToolEnabled("post.instagram");

  if (canPublishInstagram) {
    securedTools.push(
      createAuthenticatedTool({
        mcpTool: publishInstagramImageMcpTool,
        userId,
        name: "publish_instagram_image",
        description: `
Publish an image to the authenticated user's connected Instagram account.

Requirements:
- imageUrl must be a public HTTPS URL, usually a Cloudinary secure_url.
- caption is optional. If omitted, the MCP tool generates a caption with AI.
- topic and imageDescription help generate a relevant caption.
- hashtags are optional.
- The application requires explicit user approval before publishing.
- Never claim the post was published unless the tool confirms success.
`,
        schema: z.object({
          imageUrl: z
            .string()
            .url()
            .refine((url) => url.startsWith("https://"), {
              message: "Image URL must use HTTPS",
            })
            .describe("Public HTTPS image URL from Cloudinary"),
          caption: z
            .string()
            .trim()
            .max(2200)
            .optional()
            .describe("Optional Instagram caption"),
          topic: z
            .string()
            .trim()
            .max(300)
            .optional()
            .describe("Optional topic for AI caption generation"),
          imageDescription: z
            .string()
            .trim()
            .max(1000)
            .optional()
            .describe("Optional description of the image"),
          hashtags: z
            .array(z.string().trim().min(1).max(100))
            .max(30)
            .optional()
            .describe("Optional hashtags"),
        }),
      })
    );
  }

  return { securedTools, canPublishInstagram };
};
