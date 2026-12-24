import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatAgentName, getModelLabel, TOOL_MAP } from "@/lib/agentMeta";

export function HomeHeader({
  selectedAgent,
  agentsLoading,
  hasMessages,
  isBusy,
  onNewChat,
}) {
  const tools = Array.isArray(selectedAgent?.tools) ? selectedAgent.tools : [];
  const agentTitle = agentsLoading
    ? "Loading workspace..."
    : selectedAgent
      ? formatAgentName(selectedAgent.name)
      : "General AI";

  return (
    <div className="flex min-w-0 items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="truncate text-sm font-medium text-zinc-100">
          {agentTitle}
        </h1>

        {!agentsLoading && (
          <span className="hidden shrink-0 rounded border border-[#27272A] bg-zinc-900 px-2 py-0.5 font-mono text-[11px] text-zinc-400 sm:inline-flex">
            {selectedAgent?.model
              ? getModelLabel(selectedAgent.model)
              : "GPT-OSS 120B"}
          </span>
        )}

        {!agentsLoading && selectedAgent && tools.length > 0 && (
          <div className="hidden min-w-0 items-center gap-1.5 md:flex">
            {tools.slice(0, 3).map((toolId) => {
              const meta = TOOL_MAP[toolId];
              return (
                <span
                  key={toolId}
                  className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300"
                >
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
                  <span>{meta?.shortLabel || toolId}</span>
                </span>
              );
            })}
            {tools.length > 3 && (
              <span className="font-mono text-[11px] text-zinc-500">
                +{tools.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {hasMessages && (
        <Button
          type="button"
          variant="surface"
          size="xs"
          disabled={isBusy}
          onClick={onNewChat}
          className="shrink-0"
        >
          <RotateCcw size={12} />
          <span className="hidden sm:inline">New thread</span>
        </Button>
      )}
    </div>
  );
}
