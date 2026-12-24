import { Link } from "react-router-dom";
import { ArrowRight, Bot, Eye, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatAgentName, getModelLabel, TOOL_MAP } from "@/lib/agentMeta";
import { surfaceCard, surfaceInteractive } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function AgentCard({
  agent,
  isDeleting,
  onRequestDelete,
  onInspect,
}) {
  const agentId = agent._id ?? agent.id;
  const tools = Array.isArray(agent.tools) ? agent.tools : [];
  const isActive = agent.isActive !== false;

  return (
    <article
      className={`group flex min-h-56 min-w-0 flex-col p-5 ${surfaceCard} ${surfaceInteractive}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#27272A] bg-[#1F1F23] text-zinc-200">
            <Bot size={16} strokeWidth={1.75} />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
            <span
              className={cn(
                "size-1.5 rounded-full",
                isActive ? "bg-emerald-500" : "bg-zinc-600"
              )}
            />
            {isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onInspect?.(agent)}
            aria-label={`Inspect ${agent.name || "agent"}`}
            title="View instructions"
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-[#1F1F23] hover:text-zinc-100"
          >
            <Eye size={15} strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(agent)}
            disabled={isDeleting}
            aria-label={`Delete ${agent.name || "agent"}`}
            title="Delete agent"
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            <Trash2 size={15} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <h2 className="mt-4 truncate text-sm font-medium tracking-tight text-zinc-100">
        {formatAgentName(agent.name || "Untitled Agent")}
      </h2>

      <p className="mt-1.5 line-clamp-2 min-h-10 text-xs leading-relaxed text-zinc-400">
        {agent.description || "No description provided for this agent."}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        <Badge variant="neutral" className="font-mono">
          {getModelLabel(agent.model)}
        </Badge>
        {tools.slice(0, 2).map((toolId) => {
          const meta = TOOL_MAP[toolId];
          return (
            <Badge key={toolId} variant="accent">
              {meta?.shortLabel || toolId}
            </Badge>
          );
        })}
        {tools.length > 2 && (
          <Badge variant="outline" className="font-mono">
            +{tools.length - 2}
          </Badge>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-zinc-800/80 pt-3.5">
        <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
          {agent.createdAt
            ? new Date(agent.createdAt).toLocaleDateString("en-IN", {
                month: "short",
                day: "numeric",
              })
            : "Custom"}
        </span>

        <Link
          to="/"
          state={{ selectedAgentId: agentId }}
          className={cn(
            buttonVariants({ variant: "surface", size: "xs" }),
            "group/btn"
          )}
        >
          <span>Open in chat</span>
          <ArrowRight
            size={12}
            className="transition-transform group-hover/btn:translate-x-0.5"
          />
        </Link>
      </div>
    </article>
  );
}
