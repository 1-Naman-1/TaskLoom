import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function TaskLoomLogo({ size = 18, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4.5 8.5H19.5M4.5 15.5H19.5"
        stroke="#A1A1AA"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8.5 4.5V19.5"
        stroke="#FAFAFA"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M15.5 4.5V19.5"
        stroke="#A1A1AA"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandMark({
  to = "/",
  orientation = "horizontal",
  size = "sm",
  subtitle = "",
  textClassName = "text-zinc-50",
  className = "",
}) {
  const iconBoxCls =
    size === "lg"
      ? "size-11 rounded-xl border border-[#27272A] bg-[#141416] text-zinc-50"
      : "size-7 rounded-md border border-[#27272A] bg-[#141416] text-zinc-50";

  const logoSize = size === "lg" ? 20 : 15;

  const content = (
    <>
      <span className={cn("grid shrink-0 place-items-center", iconBoxCls)}>
        <TaskLoomLogo size={logoSize} />
      </span>
      <span
        className={cn(
          "flex flex-col leading-none",
          orientation === "vertical" ? "items-center" : "items-start"
        )}
      >
        <span
          className={cn(
            "font-semibold tracking-tight",
            size === "lg" ? "text-base" : "text-sm",
            textClassName
          )}
        >
          TaskLoom
        </span>
        {subtitle && (
          <span className="mt-1 text-[11px] font-normal text-zinc-500">
            {subtitle}
          </span>
        )}
      </span>
    </>
  );

  const layoutCls =
    orientation === "vertical"
      ? "flex flex-col items-center gap-3 text-center"
      : "flex items-center gap-2.5";

  if (!to) {
    return <div className={cn(layoutCls, className)}>{content}</div>;
  }

  return (
    <Link to={to} className={cn(layoutCls, className)}>
      {content}
    </Link>
  );
}
