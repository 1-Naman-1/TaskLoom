import { Link } from "react-router-dom";
import {
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  ImagePlus,
  Plus,
  Settings,
  Terminal,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatAgentName, getModelLabel } from "@/lib/agentMeta";
import {
  hideScrollbar,
  menuContent,
  menuItem,
  menuSeparator,
} from "@/lib/styles";

export function ChatComposer({
  prompt,
  onPromptChange,
  onSubmit,
  isBusy,
  hasPendingApproval,
  fileInputRef,
  selectedImage,
  imagePreview,
  uploadedImage,
  imageDescription,
  onImageDescriptionChange,
  onImageSelect,
  onClearImage,
  agents,
  agentsLoading,
  selectedAgent,
  onSelectAgent,
}) {
  const inputDisabled = isBusy || hasPendingApproval;
  const charCount = prompt.length;
  const canSend = !inputDisabled && Boolean(prompt.trim() || selectedImage);

  return (
    <div className="z-20 w-full shrink-0 bg-[#09090B] px-4 pt-2 pb-3 sm:px-6 sm:pb-4">
      <form
        onSubmit={onSubmit}
        className="mx-auto w-full max-w-2xl rounded-xl border border-[#27272A] bg-[#141416] p-3 transition-colors focus-within:border-zinc-600"
      >
        {imagePreview && (
          <div className="mb-3 flex items-start gap-3 rounded-lg border border-[#27272A] bg-[#09090B] p-2.5">
            <img
              src={imagePreview}
              alt="Selected upload preview"
              className="size-16 shrink-0 rounded-md border border-[#27272A] object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-xs font-medium text-zinc-200">
                  {selectedImage?.name}
                </p>
                <Badge variant="neutral" className="font-mono">
                  {uploadedImage ? "Uploaded" : "Queued"}
                </Badge>
              </div>
              <input
                value={imageDescription}
                onChange={(e) => onImageDescriptionChange(e.target.value)}
                placeholder="Optional context or caption guidance..."
                className="mt-2 w-full rounded-md border border-[#27272A] bg-[#141416] px-2.5 py-1.5 text-xs text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-zinc-500"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Remove image"
              onClick={onClearImage}
              className="text-zinc-500 hover:bg-red-500/10 hover:text-red-400"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        )}

        <Textarea
          value={prompt}
          onChange={(event) => onPromptChange(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={
            hasPendingApproval
              ? "Review the pending approval above to continue..."
              : selectedAgent
                ? `Message ${formatAgentName(selectedAgent.name)}...`
                : "Message TaskLoom..."
          }
          disabled={inputDisabled}
          className={`min-h-14 resize-none border-0 !bg-transparent px-1.5 py-1 text-sm text-zinc-50 shadow-none placeholder:text-zinc-500 focus-visible:ring-0 ${hideScrollbar}`}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onImageSelect}
        />

        <div className="mt-1 flex items-center justify-between gap-2 pt-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Attach image"
              title="Attach image"
              disabled={inputDisabled}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-md text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100"
            >
              <ImagePlus size={16} strokeWidth={1.75} />
            </Button>

            {agentsLoading ? (
              <Skeleton className="h-8 w-36 rounded-md" />
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      disabled={inputDisabled}
                      className="inline-flex h-8 max-w-52 items-center gap-2 rounded-md border border-[#27272A] bg-zinc-900 px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#3F3F46] hover:bg-[#18181B] hover:text-zinc-50 disabled:pointer-events-none disabled:opacity-50"
                    />
                  }
                >
                  {selectedAgent ? (
                    <Bot size={14} strokeWidth={1.75} className="shrink-0 text-zinc-400" />
                  ) : (
                    <Terminal size={14} strokeWidth={1.75} className="shrink-0 text-zinc-400" />
                  )}
                  <span className="truncate">
                    {selectedAgent ? formatAgentName(selectedAgent.name) : "General AI"}
                  </span>
                  <ChevronDown size={13} className="shrink-0 text-zinc-500" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  side="top"
                  className={`mb-2 w-72 ${menuContent}`}
                >
                  <DropdownMenuItem
                    onClick={() => onSelectAgent(null)}
                    className={`cursor-pointer gap-2.5 py-2 ${menuItem}`}
                  >
                    <Terminal size={14} className="shrink-0 text-zinc-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-zinc-100">
                        General AI
                      </p>
                      <p className="truncate font-mono text-[11px] text-zinc-500">
                        Standard · 5 credits/msg
                      </p>
                    </div>
                    {!selectedAgent && (
                      <Check size={14} className="shrink-0 text-zinc-100" />
                    )}
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className={menuSeparator} />

                  {!agents.length && (
                    <DropdownMenuItem disabled className={menuItem}>
                      No custom agents created yet
                    </DropdownMenuItem>
                  )}

                  {agents.map((agent) => {
                    const id = String(agent._id ?? agent.id);
                    const selectedId = String(
                      selectedAgent?._id ?? selectedAgent?.id ?? ""
                    );
                    const isSelected = selectedId === id;
                    return (
                      <DropdownMenuItem
                        key={id}
                        onClick={() => onSelectAgent(agent)}
                        className={`cursor-pointer gap-2.5 py-2 ${menuItem}`}
                      >
                        <Bot size={14} className="shrink-0 text-zinc-400" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium text-zinc-100">
                            {formatAgentName(agent.name)}
                          </p>
                          <p className="truncate font-mono text-[11px] text-zinc-500">
                            {getModelLabel(agent.model)}
                            {Array.isArray(agent.tools) && agent.tools.length > 0
                              ? ` · ${agent.tools.length} tool${agent.tools.length === 1 ? "" : "s"}`
                              : ""}
                          </p>
                        </div>
                        {isSelected && (
                          <Check size={14} className="shrink-0 text-zinc-100" />
                        )}
                      </DropdownMenuItem>
                    );
                  })}

                  <DropdownMenuSeparator className={menuSeparator} />
                  <DropdownMenuItem
                    render={<Link to="/agents/new" />}
                    className={`flex cursor-pointer items-center gap-2 py-2 text-xs ${menuItem}`}
                  >
                    <Plus size={14} />
                    Create new agent
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={<Link to="/agents" />}
                    className={`flex cursor-pointer items-center gap-2 py-2 text-xs ${menuItem}`}
                  >
                    <Settings size={14} />
                    Manage agents
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          <div className="flex items-center gap-2">
            {charCount > 8000 && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  charCount > 10000 ? "text-red-500" : "text-amber-500"
                }`}
              >
                {charCount.toLocaleString()}/10,000
              </span>
            )}
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-100 text-zinc-950 transition-colors hover:bg-zinc-200 disabled:pointer-events-none disabled:bg-zinc-800 disabled:text-zinc-600"
            >
              <ArrowUp size={16} strokeWidth={2} />
            </button>
          </div>
        </div>
      </form>

      <div className="mx-auto mt-2 flex max-w-2xl items-center justify-between px-1 text-[11px] text-zinc-500">
        <span>Review drafted actions before executing.</span>
        <span className="hidden font-mono sm:inline">
          Enter to send · Shift+Enter for new line
        </span>
      </div>
    </div>
  );
}
