import { cn } from "@/lib/utils";

function Textarea({ className, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-lg border border-[#27272A] bg-[#141416] px-3 py-2 text-sm text-zinc-100 transition-colors outline-none placeholder:text-zinc-500 focus-visible:border-zinc-500 focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-500/60",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
