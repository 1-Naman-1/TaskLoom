import { useState } from "react";
import { Bot, Check, Copy } from "lucide-react";

import { TaskLoomLogo } from "@/components/BrandMark";
import { ApprovalCard } from "@/components/chat/ApprovalCard";
import { InlineAlert } from "@/components/ui/state-feedback";
import { formatAgentName } from "@/lib/agentMeta";

const GENERAL_STARTER_PROMPTS = [
  "Break down a multi-step operational task into clear steps.",
  "Draft a concise status update for my engineering team.",
  "Review a workflow idea and suggest edge cases to handle.",
  "Summarize pasted meeting notes into concrete action items.",
];

const TOOL_STARTER_PROMPTS = {
  "gmail.read": [
    "Summarize my latest unread emails and flag urgent threads.",
    "Find recent invoices, receipts, or attachments in my inbox.",
    "List emails from this week that still need a reply.",
    "Extract key action items from my newest inbox threads.",
  ],
  "gmail.send": [
    "Draft a concise follow-up email for my last meeting.",
    "Compose a project status update email for my team.",
    "Prepare a polite scheduling confirmation email for review.",
    "Draft an outreach email introducing our latest update.",
  ],
  "event.schedule": [
    "Schedule a 30-minute project sync tomorrow at 11:00 AM.",
    "Draft a calendar invite for Friday's architecture review.",
    "Set up a 45-minute sprint retrospective next Monday.",
    "Prepare a kickoff meeting invite with agenda notes.",
  ],
  "web.search": [
    "Search the web for recent AI orchestration best practices.",
    "Look up the latest release notes and breaking changes.",
    "Compare pricing and rate limits for top API providers.",
    "Find current benchmarks and technical docs for my topic.",
  ],
  "image.analyze": [
    "Attach an image to extract key text and visual details.",
    "Analyze an uploaded screenshot and summarize UI issues.",
    "Inspect a diagram or chart and explain the main takeaways.",
    "Review an uploaded photo and describe its contents clearly.",
  ],
  "post.instagram": [
    "Attach an image to draft an Instagram caption and hashtags.",
    "Prepare an Instagram product launch post for my approval.",
    "Write three concise caption variations for my uploaded photo.",
    "Generate relevant hashtags and copy for an Instagram update.",
  ],
};

function getStarterPrompts(selectedAgent) {
  if (!selectedAgent) {
    return GENERAL_STARTER_PROMPTS;
  }

  const tools = Array.isArray(selectedAgent.tools) ? selectedAgent.tools : [];
  const pools = tools
    .map((toolId) => TOOL_STARTER_PROMPTS[toolId])
    .filter(Boolean);

  if (pools.length === 0) {
    return GENERAL_STARTER_PROMPTS;
  }

  const selected = [];
  const seen = new Set();
  let round = 0;

  while (selected.length < 4 && round < 4) {
    for (const pool of pools) {
      const candidate = pool[round];
      if (candidate && !seen.has(candidate)) {
        seen.add(candidate);
        selected.push(candidate);
        if (selected.length === 4) break;
      }
    }
    round += 1;
  }

  return selected;
}

function CopyReplyButton({ text }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard access denied
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy response"
      className="mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-zinc-500 transition-colors hover:bg-[#1F1F23] hover:text-zinc-200"
    >
      {copied ? (
        <>
          <Check size={12} className="text-emerald-500" />
          <span className="text-zinc-300">Copied</span>
        </>
      ) : (
        <>
          <Copy size={12} />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export function MessageList({
  selectedAgent,
  messages,
  pendingApproval,
  approvalLoading,
  onApprove,
  chatLoading,
  imageUploading,
  error,
  onDismissError,
  onSelectStarterPrompt,
  messagesEndRef,
}) {
  const starterPrompts = getStarterPrompts(selectedAgent);
  const agentName = selectedAgent ? formatAgentName(selectedAgent.name) : "TaskLoom";
  const description = selectedAgent
    ? selectedAgent.description?.trim() ||
      "Run connected tools, query live information, or prepare drafted actions for your approval."
    : "Ask questions, draft content, or switch to a specialized agent from the composer below.";

  return (
    <div className="min-h-0 flex-1 overflow-y-auto tl-scrollbar">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-5 px-6 py-6">
        {messages.length === 0 && (
          <div className="my-auto w-full py-4">
            <h2 className="text-2xl font-medium tracking-tight text-zinc-100">
              What would you like {agentName} to handle?
            </h2>

            <p className="mt-2 text-sm leading-snug text-zinc-400">
              {description}
            </p>

            <div className="mt-7 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2">
              {starterPrompts.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => onSelectStarterPrompt?.(starter)}
                  className="group rounded-lg border border-[#27272A] bg-[#141416] p-3.5 text-left text-sm leading-snug text-zinc-300 transition-colors hover:border-[#3F3F46] hover:bg-[#18181B] hover:text-zinc-100"
                >
                  <span className="line-clamp-2">{starter}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => {
          const isUser = message.role === "user";
          return (
            <div
              key={`${message.role}-${index}`}
              className={`group/msg flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div className="mr-3 mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-[#27272A] bg-[#141416] text-zinc-300">
                  {selectedAgent ? (
                    <Bot size={14} strokeWidth={1.75} />
                  ) : (
                    <TaskLoomLogo size={13} />
                  )}
                </div>
              )}

              <div
                className={`min-w-0 max-w-[88%] break-words text-sm leading-relaxed sm:max-w-[82%] ${
                  isUser
                    ? "rounded-xl border border-zinc-700/70 bg-[#1F1F23] px-4 py-2.5 text-zinc-50"
                    : "rounded-xl border border-[#27272A] bg-[#141416] px-4 py-3 text-zinc-200"
                }`}
              >
                {message.imageUrl && (
                  <img
                    src={message.imageUrl}
                    alt="Attached image"
                    className="mb-3 max-h-64 rounded-lg border border-[#27272A] object-contain"
                  />
                )}
                <p className="whitespace-pre-wrap">{message.content}</p>
                {!isUser && message.content && (
                  <CopyReplyButton text={message.content} />
                )}
              </div>
            </div>
          );
        })}

        {pendingApproval && (
          <ApprovalCard
            pendingApproval={pendingApproval}
            approvalLoading={approvalLoading}
            onApprove={onApprove}
          />
        )}

        {chatLoading && (
          <div className="flex items-center gap-3">
            <div className="grid size-7 shrink-0 place-items-center rounded-md border border-[#27272A] bg-[#141416] text-zinc-300">
              <TaskLoomLogo size={13} />
            </div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141416] px-3 py-2 font-mono text-xs text-zinc-400">
              <span className="size-1.5 animate-pulse rounded-full bg-zinc-400" />
              {imageUploading
                ? "Uploading image..."
                : "Running workflow..."}
            </div>
          </div>
        )}

        {error && (
          <InlineAlert variant="error" onDismiss={onDismissError}>
            {error}
          </InlineAlert>
        )}

        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}
