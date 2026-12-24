import { ArrowRight, Check, Coins, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export function PlanCard({ plan, isLoading, isAnyPlanLoading, onPurchase }) {
  const Icon = plan.icon;

  return (
    <div className="relative flex">
      {plan.popular && (
        <Badge
          variant="default"
          className="absolute -top-2.5 left-5 z-10 rounded px-2 py-0.5 text-[11px] font-medium"
        >
          Most Popular
        </Badge>
      )}

      <article
        className={cn(
          "flex w-full flex-col rounded-xl border bg-[#141416] p-6 transition-colors",
          plan.popular
            ? "border-zinc-500"
            : "border-[#27272A] hover:border-[#3F3F46]"
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div
            className={cn(
              "grid size-9 place-items-center rounded-lg border",
              plan.popular
                ? "border-zinc-700 bg-[#1F1F23] text-zinc-100"
                : "border-[#27272A] bg-[#09090B] text-zinc-400"
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} />
          </div>
          {plan.disabled && <Badge variant="neutral">Default Tier</Badge>}
        </div>

        <h2 className="mt-4 text-lg font-medium tracking-tight text-zinc-100">
          {plan.name}
        </h2>
        <p className="mt-1 min-h-9 text-xs leading-relaxed text-zinc-400">
          {plan.description}
        </p>

        <div className="mt-4 flex items-baseline gap-1.5">
          {plan.price !== "Free" && (
            <span className="text-base font-medium text-zinc-400">₹</span>
          )}
          <span className="font-mono text-3xl font-medium tracking-tight text-zinc-100 tabular-nums">
            {plan.price}
          </span>
          {plan.price !== "Free" && (
            <span className="text-xs text-zinc-500">/ one-time</span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2">
          <span className="flex items-center gap-2 font-mono text-xs font-medium text-zinc-200 tabular-nums">
            <Coins className="size-3.5 text-zinc-400" />
            {plan.credits.toLocaleString("en-IN")} credits
          </span>
          <span className="text-[11px] text-zinc-500">Top-up pack</span>
        </div>

        <Separator className="my-5 bg-zinc-800/80" />

        <div className="flex-1">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Included
          </p>
          <ul className="space-y-2.5">
            {plan.features.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-300"
              >
                <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <Button
            type="button"
            variant={plan.popular ? "default" : "surface"}
            size="default"
            disabled={plan.disabled || isAnyPlanLoading}
            onClick={() => onPurchase(plan.id)}
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {plan.buttonText}
                {!plan.disabled && <ArrowRight className="size-4" />}
              </>
            )}
          </Button>
        </div>
      </article>
    </div>
  );
}
