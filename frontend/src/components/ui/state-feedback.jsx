import { AlertCircle, CheckCircle2, Info, RefreshCw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className,
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-[#27272A] bg-[#141416] px-6 py-12 text-center",
        className
      )}
    >
      {Icon && (
        <div className="grid size-10 place-items-center rounded-lg border border-[#27272A] bg-[#18181B] text-zinc-400">
          <Icon size={18} strokeWidth={1.75} />
        </div>
      )}
      <h2 className="mt-4 text-base font-medium text-zinc-100">{title}</h2>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-400">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
  retrying = false,
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-red-500/25 bg-[#141416] px-6 py-10 text-center",
        className
      )}
    >
      <div className="grid size-10 place-items-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-400">
        <AlertCircle size={18} />
      </div>
      <h2 className="mt-4 text-base font-medium text-zinc-100">{title}</h2>
      {message && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-zinc-400">
          {message}
        </p>
      )}
      {onRetry && (
        <Button
          type="button"
          variant="surface"
          size="sm"
          disabled={retrying}
          onClick={onRetry}
          className="mt-5"
        >
          <RefreshCw size={14} className={retrying ? "animate-spin" : ""} />
          {retrying ? "Retrying..." : "Try again"}
        </Button>
      )}
    </div>
  );
}

const ALERT_STYLES = {
  error: {
    container: "border-red-500/30 bg-red-500/10 text-red-200",
    Icon: AlertCircle,
    iconColor: "text-red-400",
  },
  success: {
    container: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
    Icon: CheckCircle2,
    iconColor: "text-emerald-400",
  },
  info: {
    container: "border-[#27272A] bg-[#141416] text-zinc-200",
    Icon: Info,
    iconColor: "text-zinc-400",
  },
};

export function InlineAlert({
  variant = "error",
  children,
  onDismiss,
  action,
  className,
}) {
  const style = ALERT_STYLES[variant] || ALERT_STYLES.error;
  const { Icon } = style;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm",
        style.container,
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <Icon size={16} className={cn("shrink-0", style.iconColor)} />
        <div className="min-w-0 leading-snug">{children}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss message"
            className="rounded-md p-1 opacity-75 transition-opacity hover:bg-zinc-800 hover:opacity-100"
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
