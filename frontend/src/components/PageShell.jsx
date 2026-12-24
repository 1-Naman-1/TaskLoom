import { cn } from "@/lib/utils";

export function PageShell({ children, className = "" }) {
  return (
    <div
      className={cn(
        "relative min-h-dvh bg-[#09090B] text-zinc-50",
        className
      )}
    >
      {children}
    </div>
  );
}
