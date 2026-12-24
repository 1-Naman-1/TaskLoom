import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors duration-150 outline-none select-none focus-visible:border-zinc-500 focus-visible:ring-1 focus-visible:ring-zinc-500/40 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[#FAFAFA] text-[#09090B] hover:bg-zinc-200 hover:text-[#09090B] disabled:bg-zinc-800 disabled:text-zinc-600 disabled:opacity-100",
        brand:
          "bg-[#FAFAFA] text-[#09090B] hover:bg-zinc-200 hover:text-[#09090B] disabled:bg-zinc-800 disabled:text-zinc-600 disabled:opacity-100",
        surface:
          "border-[#27272A] bg-[#141416] text-zinc-200 hover:border-[#3F3F46] hover:bg-[#18181B] hover:text-zinc-50",
        outline:
          "border-[#27272A] bg-transparent text-zinc-300 hover:border-[#3F3F46] hover:bg-[#18181B] hover:text-zinc-50 aria-expanded:bg-[#1F1F23] aria-expanded:text-zinc-50",
        secondary:
          "border-[#27272A] bg-[#1F1F23] text-zinc-100 hover:bg-zinc-800 aria-expanded:bg-zinc-800",
        ghost:
          "text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100 aria-expanded:bg-[#1F1F23] aria-expanded:text-zinc-50",
        destructive:
          "border-red-500/25 bg-red-500/10 text-red-400 hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300 focus-visible:border-red-500/50 focus-visible:ring-red-500/25",
        link: "text-zinc-300 underline-offset-4 hover:text-zinc-50 hover:underline",
      },
      size: {
        default:
          "h-9 gap-2 px-3.5 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-7 gap-1 rounded-md px-2 text-xs in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-md px-3 text-xs in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-10 gap-2 px-4 text-sm has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5",
        icon: "size-9",
        "icon-xs": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 rounded-md",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export { Button, buttonVariants };
