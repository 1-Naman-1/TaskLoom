import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Coins } from "lucide-react";
import { toast } from "sonner";

import api from "@/api";
import { AppShell } from "@/components/AppShell";
import { PlanCard } from "@/components/pricing/PlanCard";
import { fetchMeApi } from "@/features/auth";
import { loadRazorpayScript, PRICING_PLANS } from "@/features/pricingPlans";
import { surfaceCard } from "@/lib/styles";
import { setUser, updateCredits } from "@/redux/userSlice";

function Pricing() {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);
  const [loadingPlan, setLoadingPlan] = useState(null);

  const handlePurchase = async (planId) => {
    if (planId === "starter" || loadingPlan) return;

    try {
      setLoadingPlan(planId);

      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || typeof window.Razorpay !== "function") {
        toast.error("Unable to load Razorpay. Please try again.");
        setLoadingPlan(null);
        return;
      }

      const { data: orderData } = await api.post("/api/payment/create", {
        plan: planId,
      });

      const { order, plan, key_id } = orderData;

      if (!order?.id || !key_id) {
        throw new Error("Invalid order response from server");
      }

      const options = {
        key: key_id,
        amount: order.amount,
        currency: order.currency,
        name: "TaskLoom",
        description: `${plan.name} Plan - ${plan.credits} Credits`,
        order_id: order.id,

        handler: async (response) => {
          try {
            const { data: verifyData } = await api.post("/api/payment/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (typeof verifyData?.credits === "number") {
              dispatch(updateCredits(verifyData.credits));
            } else {
              const refreshedUser = await fetchMeApi();
              dispatch(setUser(refreshedUser));
            }

            toast.success(
              verifyData.message || "Payment verified successfully!"
            );
          } catch (error) {
            toast.error(
              error.response?.data?.message ||
                "Payment verification failed. Please contact support if money was deducted."
            );
          } finally {
            setLoadingPlan(null);
          }
        },

        modal: {
          ondismiss: () => {
            setLoadingPlan(null);
          },
        },

        theme: {
          color: "#18181B",
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        toast.error(
          response.error?.description || "Payment failed. Please try again."
        );
        setLoadingPlan(null);
      });

      razorpay.open();
    } catch (error) {
      console.error("Purchase error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to start payment. Please try again."
      );

      setLoadingPlan(null);
    }
  };

  const credits = Number(currentUser?.credits ?? 0);

  return (
    <AppShell
      headerContent={
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-100">
            Credits & Plans
          </span>
          <span className="rounded border border-[#27272A] bg-zinc-900 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-300">
            {credits.toLocaleString("en-IN")} cr
          </span>
        </div>
      }
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:py-8">
        {/* Top Balance & Usage Summary */}
        <div
          className={`${surfaceCard} mb-8 flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center`}
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Billing & Usage
            </p>
            <h1 className="text-2xl font-medium tracking-tight text-zinc-100">
              Credits & Plans
            </h1>
            <p className="max-w-xl text-sm text-zinc-400">
              Purchase one-time credit packs whenever you need more capacity. No
              recurring subscriptions or lock-in.
            </p>
          </div>

          <div className="shrink-0 rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3.5 sm:min-w-60">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Coins size={13} className="text-zinc-400" />
                Current Balance
              </span>
              <span className="inline-flex items-center gap-1.5 text-zinc-300">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Active
              </span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-medium tracking-tight text-zinc-100 tabular-nums">
              {credits.toLocaleString("en-IN")}
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">
              5/chat · 10/agent · 15/action
            </p>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid items-stretch gap-5 pt-2 md:grid-cols-2 lg:grid-cols-3">
          {PRICING_PLANS.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isLoading={loadingPlan === plan.id}
              isAnyPlanLoading={loadingPlan !== null}
              onPurchase={handlePurchase}
            />
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500 sm:flex-row">
          <span>Payments processed securely via Razorpay</span>
          <p>
            Need help choosing a pack?{" "}
            <a
              href="mailto:support@taskloom.com"
              className="text-zinc-300 underline-offset-4 transition-colors hover:text-zinc-100 hover:underline"
            >
              Contact support
            </a>
          </p>
        </div>
      </main>
    </AppShell>
  );
}

export default Pricing;
