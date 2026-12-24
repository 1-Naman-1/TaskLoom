import { ArrowUpRight, Loader2, Unplug } from "lucide-react";

import { Button } from "@/components/ui/button";
import { surfaceCard, surfaceInteractive } from "@/lib/styles";

export function IntegrationCard({
  item,
  integration,
  loading,
  isConnecting,
  isDisconnecting,
  onConnect,
  onRequestDisconnect,
}) {
  const connected = Boolean(integration?.connected);
  const Icon = item.icon;
  const accountHandle =
    integration?.email ||
    integration?.username ||
    integration?.displayName ||
    "";

  return (
    <article
      className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${surfaceCard} ${surfaceInteractive}`}
    >
      <div className="flex items-start gap-4">
        <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-[#27272A] bg-[#1F1F23] text-zinc-200">
          <Icon className="size-4" />
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-medium text-zinc-100">{item.name}</h2>

            {!loading &&
              (connected ? (
                <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] font-medium text-zinc-200">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                  <span className="size-1.5 rounded-full bg-zinc-600" />
                  Not connected
                </span>
              ))}
          </div>

          <p className="max-w-lg text-xs leading-relaxed text-zinc-400">
            {item.description}
          </p>

          {connected && accountHandle && (
            <p className="pt-0.5 text-xs text-zinc-500">
              Account:{" "}
              <span className="font-mono text-zinc-200">{accountHandle}</span>
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {connected ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={loading || isDisconnecting}
            onClick={() => onRequestDisconnect(item)}
          >
            {isDisconnecting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Disconnecting...
              </>
            ) : (
              <>
                <Unplug className="size-3.5" />
                Disconnect
              </>
            )}
          </Button>
        ) : (
          <Button
            type="button"
            variant="default"
            size="sm"
            disabled={loading || isConnecting}
            onClick={() => onConnect(item.id)}
          >
            {isConnecting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                Connect
                <ArrowUpRight className="size-3.5" />
              </>
            )}
          </Button>
        )}
      </div>
    </article>
  );
}
