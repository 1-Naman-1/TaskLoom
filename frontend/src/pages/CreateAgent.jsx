import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  Circle,
  Cpu,
  Layers,
  Plus,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InlineAlert } from "@/components/ui/state-feedback";
import { Textarea } from "@/components/ui/textarea";
import { createAgentApi } from "@/features/agents/agentApi";
import {
  AGENT_MODELS,
  AGENT_TOOLS,
  formatAgentName,
  getModelLabel,
  TOOL_MAP,
} from "@/lib/agentMeta";
import { surfaceCard } from "@/lib/styles";
import { cn } from "@/lib/utils";

export default function CreateAgent() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    description: "",
    instructions: "",
    model: "openai/gpt-oss-120b",
    tools: [],
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const toggleTool = (toolId) => {
    setForm((previous) => ({
      ...previous,
      tools: previous.tools.includes(toolId)
        ? previous.tools.filter((item) => item !== toolId)
        : [...previous.tools, toolId],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    setError("");

    const trimmedName = form.name.trim();
    const trimmedDesc = form.description.trim();
    const trimmedInstructions = form.instructions.trim();

    if (!trimmedName || !trimmedInstructions) {
      setError("Agent name and instructions are required.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Agent name cannot exceed 100 characters.");
      return;
    }

    if (trimmedDesc.length > 500) {
      setError("Description cannot exceed 500 characters.");
      return;
    }

    setSaving(true);

    try {
      await createAgentApi({
        name: trimmedName,
        description: trimmedDesc,
        instructions: trimmedInstructions,
        model: form.model,
        tools: form.tools,
      });

      navigate("/agents", {
        replace: true,
        state: {
          successMessage: "Agent created successfully!",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create agent. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const hasName = Boolean(form.name.trim());
  const hasInstructions = Boolean(form.instructions.trim());

  return (
    <AppShell
      headerContent={
        <div className="flex items-center gap-2 text-sm">
          <Link
            to="/agents"
            className="text-zinc-400 transition-colors hover:text-zinc-100"
          >
            My Agents
          </Link>
          <span className="text-zinc-600">/</span>
          <span className="font-medium text-zinc-100">Create Agent</span>
        </div>
      }
      headerActions={
        <Link
          to="/agents"
          className={buttonVariants({ variant: "surface", size: "xs" })}
        >
          <ArrowLeft size={13} />
          <span className="hidden sm:inline">All agents</span>
        </Link>
      }
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:py-8">
        <div className="mb-7 border-b border-zinc-800/80 pb-6">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Agent Builder
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-zinc-100">
            Create Agent
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Define identity, system instructions, reasoning model, and tool permissions.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid items-start gap-6 lg:grid-cols-12"
        >
          {/* Left Configuration Column */}
          <div className="min-w-0 space-y-5 lg:col-span-8">
            {/* Identity & Prompt */}
            <section className={`${surfaceCard} space-y-4 p-5`}>
              <div className="border-b border-zinc-800/80 pb-3.5">
                <h2 className="text-sm font-medium text-zinc-100">
                  1. Identity & Instructions
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Specify what this agent is called and how it should behave.
                </p>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="agent-name"
                    className="text-xs font-medium text-zinc-200"
                  >
                    Agent name <span className="text-zinc-500">*</span>
                  </label>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {form.name.length}/100
                  </span>
                </div>
                <Input
                  id="agent-name"
                  value={form.name}
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="e.g. Executive Inbox Assistant"
                  maxLength={100}
                  required
                  className="bg-[#09090B]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="agent-description"
                    className="text-xs font-medium text-zinc-200"
                  >
                    Short description
                  </label>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {form.description.length}/500
                  </span>
                </div>
                <Input
                  id="agent-description"
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  placeholder="Summarize unread threads and draft email responses."
                  maxLength={500}
                  className="bg-[#09090B]"
                />
              </div>

              <div>
                <label
                  htmlFor="agent-instructions"
                  className="mb-1.5 block text-xs font-medium text-zinc-200"
                >
                  System instructions <span className="text-zinc-500">*</span>
                </label>
                <Textarea
                  id="agent-instructions"
                  value={form.instructions}
                  onChange={(event) =>
                    updateField("instructions", event.target.value)
                  }
                  placeholder="You are a concise executive assistant. Summarize emails clearly, propose calendar times in IST, and always ask before sending external messages..."
                  required
                  className="min-h-36 resize-y bg-[#09090B] leading-relaxed"
                />
              </div>
            </section>

            {/* Model Selector */}
            <section className={`${surfaceCard} space-y-4 p-5`}>
              <div className="border-b border-zinc-800/80 pb-3.5">
                <h2 className="text-sm font-medium text-zinc-100">
                  2. Intelligence Model
                </h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Choose the language model powering this agent.
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label="AI model"
                className="grid gap-2.5 sm:grid-cols-2"
              >
                {AGENT_MODELS.map((model) => {
                  const selected = form.model === model.id;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => updateField("model", model.id)}
                      className={cn(
                        "flex flex-col rounded-lg border p-3.5 text-left transition-colors",
                        selected
                          ? "border-zinc-500 bg-[#1F1F23]"
                          : "border-[#27272A] bg-[#09090B] hover:border-[#3F3F46] hover:bg-[#18181B]"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-mono text-xs font-medium text-zinc-100">
                          <Cpu size={14} className="text-zinc-400" />
                          {model.label}
                        </span>
                        <Badge variant={selected ? "default" : "neutral"}>
                          {model.badge}
                        </Badge>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                        {model.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Tools */}
            <section className={`${surfaceCard} space-y-4 p-5`}>
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3.5">
                <div>
                  <h2 className="text-sm font-medium text-zinc-100">
                    3. Tool Capabilities
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    Select which integrations and actions this agent can invoke.
                  </p>
                </div>
                <Badge variant="neutral" className="font-mono tabular-nums">
                  {form.tools.length} selected
                </Badge>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {AGENT_TOOLS.map((tool) => {
                  const selected = form.tools.includes(tool.id);
                  const Icon = tool.icon;

                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => toggleTool(tool.id)}
                      className={cn(
                        "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                        selected
                          ? "border-zinc-500 bg-[#1F1F23]"
                          : "border-[#27272A] bg-[#09090B] hover:border-[#3F3F46] hover:bg-[#18181B]"
                      )}
                    >
                      <div className="grid size-8 shrink-0 place-items-center rounded-md border border-[#27272A] bg-[#141416] text-zinc-300">
                        <Icon size={15} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-zinc-100">
                          {tool.name}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                          {tool.description}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                          selected
                            ? "border-[#FAFAFA] bg-[#FAFAFA] text-[#09090B]"
                            : "border-zinc-700 text-transparent"
                        )}
                      >
                        {selected && <Check size={11} strokeWidth={2.5} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Sticky Preview & Submit Column */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-6 lg:col-span-4">
            <div className={`${surfaceCard} p-5`}>
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                <Layers size={13} />
                Agent Blueprint
              </div>

              <div className="mt-3.5 rounded-lg border border-[#27272A] bg-[#09090B] p-4">
                <div className="flex items-center gap-3">
                  <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#27272A] bg-[#141416] text-zinc-200">
                    <Bot size={16} strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-100">
                      {form.name.trim()
                        ? formatAgentName(form.name)
                        : "Untitled Agent"}
                    </p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      {getModelLabel(form.model)}
                    </p>
                  </div>
                </div>

                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-zinc-400">
                  {form.description.trim() ||
                    "Your agent description will appear here."}
                </p>

                {form.tools.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-800/80 pt-3">
                    {form.tools.map((toolId) => (
                      <Badge key={toolId} variant="accent">
                        {TOOL_MAP[toolId]?.shortLabel || toolId}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Readiness Checklist */}
              <div className="mt-4 space-y-2 border-t border-zinc-800/80 pt-4 text-xs">
                <div className="flex items-center gap-2 text-zinc-300">
                  {hasName ? (
                    <CheckCircle2 size={14} className="text-emerald-500" />
                  ) : (
                    <Circle size={14} className="text-zinc-600" />
                  )}
                  <span>Agent name provided</span>
                </div>
                <div className="flex items-center gap-2 text-zinc-300">
                  {hasInstructions ? (
                    <CheckCircle2 size={14} className="text-emerald-500" />
                  ) : (
                    <Circle size={14} className="text-zinc-600" />
                  )}
                  <span>System instructions defined</span>
                </div>
              </div>

              {error && (
                <InlineAlert
                  variant="error"
                  className="mt-4"
                  onDismiss={() => setError("")}
                >
                  {error}
                </InlineAlert>
              )}

              <div className="mt-5 flex flex-col gap-2">
                <Button
                  type="submit"
                  variant="default"
                  size="default"
                  disabled={saving}
                  className="w-full"
                >
                  {saving ? "Creating agent..." : "Create agent"}
                  {!saving && <Plus size={15} />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/agents")}
                  className="w-full"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </aside>
        </form>
      </main>
    </AppShell>
  );
}
