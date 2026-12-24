import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Lock, Mail } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { toast } from "sonner";

import api from "@/api";
import { AppShell } from "@/components/AppShell";
import { IntegrationCard } from "@/components/integrations/IntegrationCard";
import { ConfirmModal } from "@/components/ui/modal";
import { IntegrationCardSkeleton } from "@/components/ui/skeleton";
import { ErrorState, InlineAlert } from "@/components/ui/state-feedback";

const integrationList = [
  {
    id: "gmail",
    name: "Gmail",
    description:
      "Read inbox threads, summarize conversations, and send approval-gated emails.",
    icon: Mail,
    provider: "google",
  },
  {
    id: "googleCalendar",
    name: "Google Calendar",
    description:
      "Check availability and create calendar events after you confirm details.",
    icon: CalendarDays,
    provider: "google",
  },
  {
    id: "instagram",
    name: "Instagram",
    description:
      "Generate captions and hashtags, then publish images with explicit approval.",
    icon: FaInstagram,
    provider: "instagram",
  },
];

const CONNECT_ENDPOINTS = {
  google: {
    url: "/api/integrations/google/connect",
    missingUrlError: "Google authorization URL not received.",
  },
  instagram: {
    url: "/api/integrations/instagram/auth",
    missingUrlError: "Instagram authorization URL not received.",
  },
};

const DISCONNECT_ENDPOINTS = {
  google: "/api/integrations/google/disconnect",
  instagram: "/api/integrations/instagram/disconnect",
};

function getInitialOAuthFeedback() {
  const params = new URLSearchParams(window.location.search);
  const googleStatus = params.get("google");
  const instagramStatus = params.get("instagram");
  const oauthError = params.get("error");

  let initialSuccess = "";
  let initialError = "";

  if (googleStatus === "connected") {
    initialSuccess = "Google account connected successfully.";
  } else if (instagramStatus === "connected") {
    initialSuccess = "Instagram account connected successfully.";
  } else if (
    googleStatus === "error" ||
    instagramStatus === "error" ||
    oauthError
  ) {
    initialError = "Account connection failed. Please try again.";
  }

  return {
    initialSuccess,
    initialError,
    hasParams: Boolean(googleStatus || instagramStatus || oauthError),
  };
}

const fetchIntegrationsData = async () => {
  const { data } = await api.get("/api/integrations");
  return data.integrations || {};
};

export default function Integrations() {
  const [initialFeedback] = useState(getInitialOAuthFeedback);
  const [integrations, setIntegrations] = useState({});
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [connecting, setConnecting] = useState(null);
  const [disconnecting, setDisconnecting] = useState(null);
  const [disconnectTarget, setDisconnectTarget] = useState(null);
  const [actionError, setActionError] = useState(initialFeedback.initialError);
  const [success, setSuccess] = useState(initialFeedback.initialSuccess);

  const loadIntegrations = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError("");
      const data = await fetchIntegrationsData();
      setIntegrations(data);
    } catch (err) {
      console.error("Failed to fetch integrations:", err);
      setFetchError(
        err.response?.data?.message ||
          "Failed to load integrations. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (initialFeedback.hasParams) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    const loadInitialIntegrations = async () => {
      try {
        const data = await fetchIntegrationsData();
        if (active) {
          setIntegrations(data);
        }
      } catch (err) {
        console.error("Failed to fetch integrations:", err);
        if (active) {
          setFetchError(
            err.response?.data?.message ||
              "Failed to load integrations. Please try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadInitialIntegrations();
    return () => {
      active = false;
    };
  }, [initialFeedback.hasParams]);

  const handleConnect = async (id) => {
    const item = integrationList.find((entry) => entry.id === id);
    const config = item ? CONNECT_ENDPOINTS[item.provider] : null;
    if (!config) return;

    try {
      setConnecting(id);
      setActionError("");
      setSuccess("");

      const { data } = await api.get(config.url);
      if (!data.success || !data.url) {
        throw new Error(config.missingUrlError);
      }

      window.location.assign(data.url);
    } catch (err) {
      console.error("Integration connection failed:", err);
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        "Unable to connect integration.";
      setActionError(errMsg);
      toast.error(errMsg);
      setConnecting(null);
    }
  };

  const handleConfirmDisconnect = async () => {
    if (!disconnectTarget || disconnecting) return;

    try {
      setDisconnecting(disconnectTarget.id);
      setActionError("");
      setSuccess("");

      const endpoint = DISCONNECT_ENDPOINTS[disconnectTarget.provider];
      if (endpoint) {
        await api.post(endpoint);
      }

      const msg = `${disconnectTarget.name} disconnected successfully.`;
      setSuccess(msg);
      toast.success(msg);
      setDisconnectTarget(null);

      setIntegrations(await fetchIntegrationsData());
    } catch (err) {
      console.error("Integration disconnection failed:", err);
      const errMsg =
        err.response?.data?.message ||
        `Failed to disconnect ${disconnectTarget.name}.`;
      setActionError(errMsg);
      toast.error(errMsg);
    } finally {
      setDisconnecting(null);
    }
  };

  const connectedCount = integrationList.filter(
    (item) => integrations[item.id]?.connected
  ).length;

  const disconnectingProvider = integrationList.find(
    (entry) => entry.id === disconnecting
  )?.provider;

  return (
    <AppShell
      headerContent={
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-100">Integrations</span>
          {!loading && !fetchError && (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-zinc-900 px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-300">
              {connectedCount > 0 && (
                <span className="size-1.5 rounded-full bg-emerald-500" />
              )}
              {connectedCount}/{integrationList.length} connected
            </span>
          )}
        </div>
      }
    >
      <main className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:py-8">
        <div className="flex flex-col justify-between gap-4 border-b border-zinc-800/80 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Connected Accounts
            </p>
            <h1 className="mt-1 text-2xl font-medium tracking-tight text-zinc-100">
              Integrations
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Authorize TaskLoom agents to act on your behalf across connected services.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-[#27272A] bg-[#141416] px-2.5 py-1 text-xs text-zinc-400">
            <Lock size={12} className="text-emerald-500" />
            Tokens encrypted at rest
          </span>
        </div>

        <div className="mt-6 space-y-3.5">
          {actionError && (
            <InlineAlert
              variant="error"
              onDismiss={() => setActionError("")}
            >
              {actionError}
            </InlineAlert>
          )}

          {success && (
            <InlineAlert variant="success" onDismiss={() => setSuccess("")}>
              {success}
            </InlineAlert>
          )}

          {loading ? (
            <div className="space-y-3.5">
              {Array.from({ length: 3 }).map((_, idx) => (
                <IntegrationCardSkeleton key={idx} />
              ))}
            </div>
          ) : fetchError ? (
            <ErrorState
              title="Unable to load integrations"
              message={fetchError}
              onRetry={loadIntegrations}
            />
          ) : (
            <div className="space-y-3.5">
              {integrationList.map((item) => {
                const isDisconnecting =
                  disconnecting === item.id ||
                  (item.provider === "google" &&
                    disconnectingProvider === "google");

                return (
                  <IntegrationCard
                    key={item.id}
                    item={item}
                    integration={integrations[item.id]}
                    loading={loading}
                    isConnecting={connecting === item.id}
                    isDisconnecting={isDisconnecting}
                    onConnect={handleConnect}
                    onRequestDisconnect={setDisconnectTarget}
                  />
                );
              })}
            </div>
          )}
        </div>

        <p className="mt-8 text-xs leading-relaxed text-zinc-500">
          OAuth credentials are stored encrypted on the server and never exposed
          to the browser. Disconnecting revokes TaskLoom&apos;s stored access
          immediately.
        </p>
      </main>

      <ConfirmModal
        open={Boolean(disconnectTarget)}
        onOpenChange={(open) => {
          if (!open) setDisconnectTarget(null);
        }}
        title={`Disconnect ${disconnectTarget?.name || "integration"}?`}
        description={
          disconnectTarget?.provider === "google"
            ? "Gmail and Google Calendar share your Google OAuth connection. Disconnecting will remove access for both services until you reconnect."
            : "Your agents will no longer be able to publish or interact with your Instagram account until you reconnect."
        }
        confirmLabel="Disconnect"
        loading={Boolean(disconnecting)}
        onConfirm={handleConfirmDisconnect}
      />
    </AppShell>
  );
}
