import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded border border-transparent px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-[#FAFAFA] text-[#09090B]",
        accent:
          "border-zinc-700/70 bg-[#1F1F23] text-zinc-200",
        success:
          "border-[#27272A] bg-[#141416] text-zinc-200",
        warning:
          "border-amber-500/25 bg-amber-500/10 text-amber-400",
        danger:
          "border-red-500/25 bg-red-500/10 text-red-400",
        neutral:
          "border-[#27272A] bg-zinc-900 text-zinc-400",
        secondary:
          "border-[#27272A] bg-[#18181B] text-zinc-300",
        destructive:
          "border-red-500/25 bg-red-500/10 text-red-400",
        outline:
          "border-[#27272A] bg-transparent text-zinc-400",
        ghost:
          "text-zinc-400 hover:bg-[#18181B] hover:text-zinc-200",
        link: "text-zinc-300 underline-offset-4 hover:text-zinc-50 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({
  className,
  variant = "default",
  render,
  ...props
}) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

// eslint-disable-next-line react-refresh/only-export-components
export { Badge, badgeVariants };
