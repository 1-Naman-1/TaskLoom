import { Bot, Lock, Plug, ShieldCheck } from "lucide-react";

import { BrandMark } from "@/components/BrandMark";
import { LoginForm } from "@/components/login-form";
import { PageShell } from "@/components/PageShell";

const CAPABILITIES = [
  {
    icon: Bot,
    title: "Custom Multi-Tool Agents",
    description:
      "Configure tailored instructions, select models, and attach web search, Gmail, Calendar, or Instagram tools.",
  },
  {
    icon: ShieldCheck,
    title: "Human-in-the-Loop Approvals",
    description:
      "Review every outbound email, calendar invite, or social post before your agent executes it.",
  },
  {
    icon: Plug,
    title: "Encrypted OAuth Connections",
    description:
      "Connect Google and Instagram securely and revoke access anytime from workspace settings.",
  },
];

function Login() {
  return (
    <PageShell className="flex min-h-dvh w-full flex-col justify-between px-4 py-6 sm:px-8 lg:px-12">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandMark to={null} />
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#141416] px-2.5 py-1 text-xs text-zinc-400">
          <Lock size={12} className="text-emerald-500" />
          Secured by Google & Firebase Auth
        </span>
      </header>

      {/* Main Split Showcase */}
      <main className="mx-auto my-auto grid w-full max-w-5xl items-center gap-10 py-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Product Overview */}
        <section className="hidden space-y-7 lg:col-span-7 lg:block">
          <div className="space-y-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              AI Agent Orchestration
            </p>
            <h1 className="max-w-xl text-3xl leading-tight font-medium tracking-tight text-zinc-100 xl:text-4xl">
              Operational AI agents built for controlled execution.
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-zinc-400">
              TaskLoom unifies conversational AI, custom tool-enabled agents, and
              approval-gated integrations in one crisp workspace.
            </p>
          </div>

          <div className="grid gap-3">
            {CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-xl border border-[#27272A] bg-[#141416] p-4"
                >
                  <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-[#27272A] bg-[#1F1F23] text-zinc-200">
                    <Icon size={16} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-sm font-medium text-zinc-100">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Sign-in Card */}
        <section className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
          <div className="mb-6 flex justify-center lg:hidden">
            <BrandMark to={null} orientation="vertical" size="lg" />
          </div>

          <div className="rounded-xl border border-[#27272A] bg-[#141416] p-6 sm:p-8">
            <LoginForm />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mx-auto flex w-full max-w-5xl items-center justify-between border-t border-zinc-800/80 pt-5 text-xs text-zinc-500">
        <span>TaskLoom</span>
        <span>Built for human-in-the-loop automation</span>
      </footer>
    </PageShell>
  );
}

export default Login;
