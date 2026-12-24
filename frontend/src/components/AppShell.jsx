import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Bot,
  CreditCard,
  LogOut,
  Menu,
  MessageSquare,
  Plug,
  Plus,
  SquarePen,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { BrandMark } from "@/components/BrandMark";
import { PageShell } from "@/components/PageShell";
import { Button, buttonVariants } from "@/components/ui/button";
import { logoutApi } from "@/features/auth";
import { cn } from "@/lib/utils";
import { clearUser } from "@/redux/userSlice";

const NAV_SECTIONS = [
  {
    label: "Workspace",
    items: [
      { to: "/", label: "AI Chat", icon: MessageSquare, end: true },
      { to: "/agents", label: "My Agents", icon: Bot, end: true },
      { to: "/agents/new", label: "Create Agent", icon: Plus, end: true },
    ],
  },
  {
    label: "Platform",
    items: [
      { to: "/integrations", label: "Integrations", icon: Plug, end: true },
      { to: "/pricing", label: "Credits & Plans", icon: CreditCard, end: true },
    ],
  },
];

function SidebarContent({
  currentUser,
  logoutLoading,
  onLogout,
  onNavigate,
  onNewChat,
}) {
  const credits = Math.max(0, Number(currentUser?.credits ?? 0));
  const isLowCredits = credits <= 15;
  const creditPercent =
    credits === 0 ? 0 : Math.min(100, Math.max(6, Math.round((credits / 1000) * 100)));

  return (
    <div className="flex h-full flex-col bg-[#111113] text-zinc-50">
      {/* Brand Header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-800/80 px-4">
        <BrandMark to="/" />
        <button
          type="button"
          onClick={onNavigate}
          aria-label="Close navigation"
          className="rounded-md p-1 text-zinc-500 transition-colors hover:bg-[#1F1F23] hover:text-zinc-100 lg:hidden"
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      </div>

      {/* Primary Action */}
      <div className="px-3 pt-3">
        {onNewChat ? (
          <Button
            type="button"
            onClick={() => {
              onNewChat();
              onNavigate?.();
            }}
            className="h-9 w-full justify-start gap-2 rounded-lg bg-[#FAFAFA] px-3 text-sm font-medium text-[#09090B] hover:bg-zinc-200"
          >
            <SquarePen size={15} strokeWidth={1.75} />
            New chat
          </Button>
        ) : (
          <Link
            to="/"
            onClick={onNavigate}
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-9 w-full justify-start gap-2 rounded-lg bg-[#FAFAFA] px-3 text-sm font-medium text-[#09090B] hover:bg-zinc-200"
            )}
          >
            <SquarePen size={15} strokeWidth={1.75} />
            New chat
          </Link>
        )}
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4 tl-scrollbar"
      >
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "group flex h-8 items-center gap-2.5 rounded-md border px-2.5 text-[13px] font-medium transition-colors",
                        isActive
                          ? "border-zinc-700/70 bg-[#1F1F23] text-[#FAFAFA]"
                          : "border-transparent text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          size={16}
                          strokeWidth={1.75}
                          className={cn(
                            "shrink-0 transition-colors",
                            isActive
                              ? "text-[#FAFAFA]"
                              : "text-zinc-500 group-hover:text-zinc-300"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Credits Widget + User Footer */}
      <div className="shrink-0 border-t border-zinc-800/80">
        <div className="p-3">
          <div className="rounded-lg border border-[#27272A] bg-[#141416] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">Credits</span>
              <Link
                to="/pricing"
                onClick={onNavigate}
                className="text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
              >
                Top up
              </Link>
            </div>
            <p
              className={cn(
                "mt-1.5 font-mono text-xs font-medium tabular-nums",
                isLowCredits ? "text-amber-500" : "text-zinc-100"
              )}
            >
              {credits.toLocaleString("en-IN")} remaining
            </p>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  isLowCredits ? "bg-amber-500" : "bg-zinc-200"
                )}
                style={{ width: `${creditPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* User Footer */}
        <div className="flex h-12 items-center gap-2.5 border-t border-zinc-800/80 px-3">
          <div className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#27272A] bg-[#141416]">
            {currentUser?.profilePicture ? (
              <img
                src={currentUser.profilePicture}
                alt={currentUser.name || "Profile"}
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            ) : (
              <UserRound size={14} className="text-zinc-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium leading-tight text-zinc-100">
              {currentUser?.name || "TaskLoom User"}
            </p>
            {currentUser?.email && (
              <p className="truncate text-[11px] leading-tight text-zinc-500">
                {currentUser.email}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onLogout}
            disabled={logoutLoading}
            title="Log out"
            aria-label="Log out"
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-[#18181B] hover:text-zinc-200 disabled:opacity-50"
          >
            <LogOut size={15} strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  children,
  headerContent,
  headerActions,
  fullHeight = false,
  onNewChat,
  onLogout: customOnLogout,
  logoutLoading: externalLogoutLoading,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);

  const [mobileMenuPath, setMobileMenuPath] = useState(null);
  const [internalLogoutLoading, setInternalLogoutLoading] = useState(false);

  const mobileMenuOpen = mobileMenuPath === location.pathname;
  const logoutLoading = externalLogoutLoading ?? internalLogoutLoading;

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMobileMenuPath(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    if (customOnLogout) {
      await customOnLogout();
      return;
    }
    if (internalLogoutLoading) return;
    try {
      setInternalLogoutLoading(true);
      await logoutApi();
      dispatch(clearUser());
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Logout failed. Please try again."
      );
    } finally {
      setInternalLogoutLoading(false);
    }
  };

  return (
    <PageShell className="flex h-dvh overflow-hidden">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-[240px] shrink-0 border-r border-zinc-800/80 lg:block">
        <SidebarContent
          currentUser={currentUser}
          logoutLoading={logoutLoading}
          onLogout={handleLogout}
          onNewChat={onNewChat}
        />
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileMenuPath(null)}
            className="fixed inset-0 bg-black/75"
          />
          <aside className="relative z-10 h-full w-[240px] max-w-[85vw] border-r border-zinc-800/80">
            <SidebarContent
              currentUser={currentUser}
              logoutLoading={logoutLoading}
              onLogout={handleLogout}
              onNavigate={() => setMobileMenuPath(null)}
              onNewChat={onNewChat}
            />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-zinc-800/80 bg-[#09090B] px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuPath(location.pathname)}
              aria-label="Open navigation menu"
              className="grid size-8 shrink-0 place-items-center rounded-md border border-[#27272A] bg-[#141416] text-zinc-400 transition-colors hover:border-[#3F3F46] hover:text-zinc-100 lg:hidden"
            >
              <Menu size={16} strokeWidth={1.75} />
            </button>
            <div className="min-w-0 flex-1">{headerContent}</div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            <Link
              to="/pricing"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#27272A] bg-[#141416] px-2 font-mono text-[11px] font-medium tabular-nums text-zinc-300 transition-colors hover:border-[#3F3F46] hover:text-zinc-100 lg:hidden"
            >
              {Number(currentUser?.credits ?? 0).toLocaleString("en-IN")} cr
            </Link>
          </div>
        </header>

        {/* Page Body */}
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col",
            fullHeight ? "overflow-hidden" : "overflow-y-auto tl-scrollbar"
          )}
        >
          {children}
        </div>
      </div>
    </PageShell>
  );
}
