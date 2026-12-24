import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }) {
  return (
    <div
      aria-hidden="true"
      className={cn("tl-skeleton rounded-md", className)}
      {...props}
    />
  );
}

export function AgentCardSkeleton() {
  return (
    <div className="flex min-h-56 flex-col rounded-xl border border-[#27272A] bg-[#141416] p-5">
      <div className="flex items-start justify-between">
        <Skeleton className="size-9 rounded-lg" />
        <Skeleton className="h-5 w-16 rounded" />
      </div>
      <Skeleton className="mt-4 h-5 w-2/3" />
      <Skeleton className="mt-2.5 h-3.5 w-full" />
      <Skeleton className="mt-1.5 h-3.5 w-4/5" />
      <div className="mt-4 flex gap-1.5">
        <Skeleton className="h-5 w-20 rounded" />
        <Skeleton className="h-5 w-16 rounded" />
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-zinc-800/80 pt-4">
        <Skeleton className="h-3.5 w-20" />
        <Skeleton className="h-8 w-24 rounded-md" />
      </div>
    </div>
  );
}

export function IntegrationCardSkeleton() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[#27272A] bg-[#141416] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <Skeleton className="size-10 shrink-0 rounded-lg" />
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-5 w-20 rounded" />
          </div>
          <Skeleton className="h-3.5 w-64 max-w-full" />
          <Skeleton className="h-3 w-40" />
        </div>
      </div>
      <Skeleton className="h-9 w-28 shrink-0 rounded-lg" />
    </div>
  );
}
