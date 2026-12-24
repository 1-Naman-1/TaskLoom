export const hideScrollbar =
  "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

/* TaskLoom Neutral Zinc Surface & Interactive Tokens */
export const surfaceCard =
  "rounded-xl border border-[var(--tl-border)] bg-[var(--tl-surface)]";

export const surfaceInteractive =
  "transition-colors duration-150 hover:border-[var(--tl-border-hover)] hover:bg-[var(--tl-surface-hover)]";

export const darkPanel = surfaceCard;

export const primaryBrandBtn =
  "rounded-lg border-0 bg-[var(--tl-cta-bg)] text-[var(--tl-cta-fg)] hover:bg-zinc-200 hover:text-[var(--tl-cta-fg)]";

export const whiteBtn = primaryBrandBtn;

export const surfaceBtn =
  "rounded-lg border border-[var(--tl-border)] bg-[var(--tl-surface)] text-zinc-200 hover:border-[var(--tl-border-hover)] hover:bg-[var(--tl-surface-hover)] hover:text-zinc-50";

export const iconBtn =
  "size-8 rounded-lg border border-[var(--tl-border)] bg-[var(--tl-surface)] p-0 text-zinc-400 hover:border-[var(--tl-border-hover)] hover:bg-[var(--tl-surface-hover)] hover:text-zinc-50";

export const fieldCls =
  "rounded-lg border border-[var(--tl-border)] bg-[var(--tl-canvas)] text-sm text-zinc-50 placeholder:text-zinc-500 transition-colors focus-visible:border-zinc-500 focus-visible:ring-0";

export const menuContent =
  "rounded-xl border border-[var(--tl-border)] bg-[var(--tl-surface)] p-1 text-zinc-100 shadow-lg";

export const menuItem =
  "rounded-lg text-zinc-300 focus:bg-[var(--tl-surface-active)] focus:text-zinc-50";

export const menuSeparator = "bg-[var(--tl-border)]";
