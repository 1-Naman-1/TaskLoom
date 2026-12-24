import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bot, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";

import { AgentCard } from "@/components/agents/AgentCard";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmModal, Modal } from "@/components/ui/modal";
import { AgentCardSkeleton } from "@/components/ui/skeleton";
import {
  EmptyState,
  ErrorState,
  InlineAlert,
} from "@/components/ui/state-feedback";
import {
  deleteAgentApi,
  fetchAgentsApi,
  normalizeAgentsResponse,
} from "@/features/agents/agentApi";
import { AGENT_TOOLS, formatAgentName, getModelLabel, TOOL_MAP } from "@/lib/agentMeta";
import { surfaceCard } from "@/lib/styles";
import { cn } from "@/lib/utils";

function Agents() {
  const location = useLocation();
  const [agents, setAgents] = useState([]);
  const [search, setSearch] = useState("");
  const [toolFilter, setToolFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    () => location.state?.successMessage || ""
  );
  const [deletingId, setDeletingId] = useState(null);
  const [agentToDelete, setAgentToDelete] = useState(null);
  const [inspectedAgent, setInspectedAgent] = useState(null);

  const loadAgents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await fetchAgentsApi();
      setAgents(normalizeAgentsResponse(response));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load agents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (location.state?.successMessage) {
      window.history.replaceState({}, "", location.pathname);
    }

    const fetchInitialAgents = async () => {
      try {
        const response = await fetchAgentsApi();
        if (active) {
          setAgents(normalizeAgentsResponse(response));
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load agents.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchInitialAgents();
    return () => {
      active = false;
    };
  }, [location.pathname, location.state]);

  const handleConfirmDelete = async () => {
    if (!agentToDelete || deletingId) return;
    const agentId = agentToDelete._id ?? agentToDelete.id;
    if (!agentId) return;

    try {
      setDeletingId(agentId);
      setError("");

      await deleteAgentApi(agentId);

      setAgents((previous) =>
        previous.filter((item) => (item._id ?? item.id) !== agentId)
      );
      toast.success(`"${agentToDelete.name || "Agent"}" deleted.`);
      setAgentToDelete(null);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to delete agent.";
      setError(msg);
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const uniqueToolsConfigured = useMemo(() => {
    const set = new Set();
    agents.forEach((agent) => {
      if (Array.isArray(agent.tools)) {
        agent.tools.forEach((tool) => set.add(tool));
      }
    });
    return set.size;
  }, [agents]);

  const activeCount = useMemo(
    () => agents.filter((agent) => agent.isActive !== false).length,
    [agents]
  );

  const filteredAgents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return agents.filter((agent) => {
      const matchesTool =
        toolFilter === "all" ||
        (Array.isArray(agent.tools) && agent.tools.includes(toolFilter));
      if (!matchesTool) return false;
      if (!query) return true;

      const toolNames = (agent.tools || [])
        .map((id) => TOOL_MAP[id]?.name || id)
        .join(" ")
        .toLowerCase();

      return (
        agent.name?.toLowerCase().includes(query) ||
        agent.description?.toLowerCase().includes(query) ||
        toolNames.includes(query)
      );
    });
  }, [agents, search, toolFilter]);

  const hasActiveFilters = Boolean(search.trim()) || toolFilter !== "all";

  return (
    <AppShell
      headerContent={
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-100">My Agents</span>
          {!loading && (
            <span className="rounded border border-[#27272A] bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-zinc-400">
              {agents.length}
            </span>
          )}
        </div>
      }
      headerActions={
        <Link
          to="/agents/new"
          className={buttonVariants({ variant: "default", size: "xs" })}
        >
          <Plus size={13} />
          <span className="hidden sm:inline">New agent</span>
        </Link>
      }
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:py-8">
        {/* Page Heading */}
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Directory
            </p>
            <h1 className="mt-1 text-2xl font-medium tracking-tight text-zinc-100">
              My Agents
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Inspect, manage, and launch configured agents in the chat workspace.
            </p>
          </div>

          <Link
            to="/agents/new"
            className={buttonVariants({ variant: "default", size: "default" })}
          >
            <Plus size={15} />
            Create agent
          </Link>
        </div>

        {/* Summary Metrics */}
        {!loading && !error && agents.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className={`${surfaceCard} flex items-center justify-between px-4 py-3.5`}>
              <span className="text-xs text-zinc-400">Total Agents</span>
              <span className="font-mono text-lg font-medium text-zinc-100 tabular-nums">
                {agents.length}
              </span>
            </div>

            <div className={`${surfaceCard} flex items-center justify-between px-4 py-3.5`}>
              <span className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Active Agents
              </span>
              <span className="font-mono text-lg font-medium text-zinc-100 tabular-nums">
                {activeCount}
              </span>
            </div>

            <div className={`${surfaceCard} flex items-center justify-between px-4 py-3.5`}>
              <span className="text-xs text-zinc-400">Tools in Use</span>
              <span className="font-mono text-lg font-medium text-zinc-100 tabular-nums">
                {uniqueToolsConfigured}
              </span>
            </div>
          </div>
        )}

        {/* Search & Tool Filter Toolbar */}
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search agents or tools..."
              className="pl-9 pr-8"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:bg-[#1F1F23] hover:text-zinc-100"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setToolFilter("all")}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                toolFilter === "all"
                  ? "border-zinc-700/70 bg-[#1F1F23] text-[#FAFAFA]"
                  : "border-[#27272A] bg-[#141416] text-zinc-400 hover:border-[#3F3F46] hover:text-zinc-200"
              )}
            >
              All
            </button>
            {AGENT_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() =>
                  setToolFilter((prev) => (prev === tool.id ? "all" : tool.id))
                }
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  toolFilter === tool.id
                    ? "border-zinc-700/70 bg-[#1F1F23] text-[#FAFAFA]"
                    : "border-[#27272A] bg-[#141416] text-zinc-400 hover:border-[#3F3F46] hover:text-zinc-200"
                )}
              >
                {tool.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Feedback Banners */}
        {successMessage && (
          <InlineAlert
            variant="success"
            className="mt-5"
            onDismiss={() => setSuccessMessage("")}
          >
            {successMessage}
          </InlineAlert>
        )}

        {/* Loading / Error / Data / Empty States */}
        {loading ? (
          <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <AgentCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            className="mt-6"
            title="Could not load your agents"
            message={error}
            onRetry={loadAgents}
          />
        ) : filteredAgents.length > 0 ? (
          <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAgents.map((agent) => {
              const agentId = agent._id ?? agent.id;
              return (
                <AgentCard
                  key={agentId}
                  agent={agent}
                  isDeleting={deletingId === agentId}
                  onRequestDelete={setAgentToDelete}
                  onInspect={setInspectedAgent}
                />
              );
            })}
          </div>
        ) : (
          <EmptyState
            className="mt-6"
            icon={Bot}
            title={
              hasActiveFilters
                ? "No matching agents found"
                : "No agents created yet"
            }
            description={
              hasActiveFilters
                ? "Adjust your search query or clear active tool filters to see all agents."
                : "Create your first custom agent with tailored instructions and connected tools."
            }
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="surface"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setToolFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link
                  to="/agents/new"
                  className={buttonVariants({ variant: "default", size: "sm" })}
                >
                  <Plus size={14} />
                  Create your first agent
                </Link>
              )
            }
          />
        )}
      </main>

      {/* Inspect Agent Modal */}
      <Modal
        open={Boolean(inspectedAgent)}
        onOpenChange={(open) => {
          if (!open) setInspectedAgent(null);
        }}
        title={
          inspectedAgent
            ? formatAgentName(inspectedAgent.name || "Agent Details")
            : "Agent Details"
        }
        description={
          inspectedAgent?.description || "Configured behavior and capabilities."
        }
        maxWidth="max-w-xl"
        footer={
          inspectedAgent && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setInspectedAgent(null)}
              >
                Close
              </Button>
              <Link
                to="/"
                state={{
                  selectedAgentId: inspectedAgent._id ?? inspectedAgent.id,
                }}
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                Open in chat
              </Link>
            </>
          )
        }
      >
        {inspectedAgent && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral" className="font-mono">
                {getModelLabel(inspectedAgent.model)}
              </Badge>
              <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    inspectedAgent.isActive !== false
                      ? "bg-emerald-500"
                      : "bg-zinc-600"
                  )}
                />
                {inspectedAgent.isActive !== false ? "Active" : "Inactive"}
              </span>
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                System Instructions
              </p>
              <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-zinc-200">
                {inspectedAgent.instructions || "No instructions provided."}
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Enabled Tools
              </p>
              {Array.isArray(inspectedAgent.tools) &&
              inspectedAgent.tools.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {inspectedAgent.tools.map((toolId) => {
                    const meta = TOOL_MAP[toolId];
                    return (
                      <Badge key={toolId} variant="accent">
                        {meta?.name || toolId}
                      </Badge>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">
                  No external tools attached to this agent.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(agentToDelete)}
        onOpenChange={(open) => {
          if (!open) setAgentToDelete(null);
        }}
        title="Delete agent?"
        description={`Are you sure you want to permanently delete "${agentToDelete?.name || "this agent"}"? This action cannot be undone.`}
        confirmLabel="Delete agent"
        loading={Boolean(deletingId)}
        onConfirm={handleConfirmDelete}
      />
    </AppShell>
  );
}

export default Agents;
