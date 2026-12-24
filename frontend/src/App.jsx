import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Toaster } from "sonner";

import { BrandMark, TaskLoomLogo } from "./components/BrandMark";
import { PageShell } from "./components/PageShell";
import { buttonVariants } from "./components/ui/button";
import { ErrorState } from "./components/ui/state-feedback";
import useFetchMe from "./hooks/useFetchMe";
import Agents from "./pages/Agents";
import CreateAgent from "./pages/CreateAgent";
import Home from "./pages/Home";
import Integrations from "./pages/Integration";
import Login from "./pages/Login";
import Pricing from "./pages/Pricing";

function LegalPlaceholder({ title }) {
  return (
    <PageShell className="flex min-h-dvh flex-col px-4 py-6 sm:px-8">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between">
        <BrandMark to="/" />
        <Link to="/" className={buttonVariants({ variant: "surface", size: "sm" })}>
          <ArrowLeft size={14} />
          Back to TaskLoom
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 items-center py-12">
        <div className="w-full rounded-xl border border-[#27272A] bg-[#141416] p-6 sm:p-8">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-xs font-medium text-zinc-300">
            <ShieldCheck size={13} className="text-emerald-500" />
            Trust & Security
          </div>
          <h1 className="text-2xl font-medium tracking-tight text-zinc-100">
            {title}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-zinc-300">
            Your account profile, conversation history, and connected OAuth
            integrations are encrypted and used strictly to execute the agent
            workflows you explicitly configure and authorize.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Sensitive external actions—such as sending emails, scheduling
            calendar events, or publishing to Instagram—require explicit
            in-app approval before execution.
          </p>
          <div className="mt-6 border-t border-zinc-800/80 pt-5">
            <Link to="/" className={buttonVariants({ variant: "default", size: "sm" })}>
              Return to workspace
            </Link>
          </div>
        </div>
      </main>
    </PageShell>
  );
}

function AppBootLoader() {
  return (
    <PageShell className="flex min-h-dvh flex-col items-center justify-center px-4">
      <div className="flex flex-col items-center text-center">
        <div className="grid size-11 place-items-center rounded-xl border border-[#27272A] bg-[#141416] text-zinc-100">
          <TaskLoomLogo size={20} />
        </div>
        <p className="mt-4 text-sm font-medium text-zinc-200">
          Restoring TaskLoom workspace
        </p>
        <p className="mt-1 font-mono text-xs text-zinc-500">
          Verifying session and credits...
        </p>
      </div>
    </PageShell>
  );
}

function App() {
  useFetchMe();

  const { user, loading, error } = useSelector((state) => state.auth);

  if (loading) {
    return <AppBootLoader />;
  }

  if (error) {
    return (
      <PageShell className="flex min-h-dvh items-center justify-center px-4">
        <div className="w-full max-w-md">
          <ErrorState
            title="Unable to reach TaskLoom"
            message={error}
            onRetry={() => window.location.reload()}
          />
        </div>
      </PageShell>
    );
  }

  return (
    <BrowserRouter>
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          className:
            "border border-[#27272A] bg-[#141416] text-zinc-100 shadow-lg",
        }}
      />
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/" replace /> : <Login />}
        />
        <Route
          path="/agents/new"
          element={user ? <CreateAgent /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/agents"
          element={user ? <Agents /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/integrations"
          element={user ? <Integrations /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/pricing"
          element={user ? <Pricing /> : <Navigate to="/login" replace />}
        />
        <Route
          path="/terms"
          element={<LegalPlaceholder title="Terms of Service" />}
        />
        <Route
          path="/privacy"
          element={<LegalPlaceholder title="Privacy Policy" />}
        />
        <Route
          path="/"
          element={user ? <Home /> : <Navigate to="/login" replace />}
        />
        <Route
          path="*"
          element={<Navigate to={user ? "/" : "/login"} replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
