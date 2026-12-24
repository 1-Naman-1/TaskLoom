import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { signInWithPopup } from "firebase/auth";
import { ArrowRight, Loader2, Shield } from "lucide-react";
import { FcGoogle } from "react-icons/fc";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field";
import { InlineAlert } from "@/components/ui/state-feedback";
import { loginApi } from "@/features/auth";
import { cn } from "@/lib/utils";
import { setUser } from "@/redux/userSlice";
import { auth, googleProvider } from "../firebase";

export function LoginForm({ className, ...props }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    if (loading) return;

    try {
      setLoading(true);
      setError("");

      const result = await signInWithPopup(auth, googleProvider);
      const firebaseToken = await result.user.getIdToken();
      const data = await loginApi(firebaseToken);

      if (!data?.user) {
        throw new Error("Invalid login response from server.");
      }

      dispatch(setUser(data.user));
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Google login failed:", err);

      if (err?.code === "auth/popup-closed-by-user") {
        setError("Sign-in popup was closed before completing login.");
      } else if (err?.code === "auth/popup-blocked") {
        setError(
          "Sign-in popup was blocked by your browser. Please allow popups and try again."
        );
      } else {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Login failed. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-5", className)} {...props}>
      <div className="space-y-1.5 text-center sm:text-left">
        <h2 className="text-xl font-medium tracking-tight text-zinc-100">
          Sign in to TaskLoom
        </h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          Access your agents, connected integrations, and credit balance.
        </p>
      </div>

      <form onSubmit={(e) => e.preventDefault()}>
        <FieldGroup className="gap-4">
          {error && (
            <InlineAlert variant="error" onDismiss={() => setError("")}>
              {error}
            </InlineAlert>
          )}

          <Field>
            <Button
              onClick={handleGoogleLogin}
              disabled={loading}
              variant="surface"
              type="button"
              className="h-11 w-full justify-between rounded-lg border-[#27272A] bg-[#18181B] px-4 text-sm font-medium text-zinc-100 transition-colors hover:border-[#3F3F46] hover:bg-[#1F1F23] disabled:opacity-60"
            >
              <span className="flex items-center gap-3">
                {loading ? (
                  <Loader2 className="size-4 animate-spin text-zinc-300" />
                ) : (
                  <FcGoogle className="size-4" />
                )}
                <span>{loading ? "Signing in..." : "Continue with Google"}</span>
              </span>
              {!loading && <ArrowRight className="size-4 text-zinc-400" />}
            </Button>
          </Field>

          <div className="flex items-center gap-2.5 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2.5 text-xs text-zinc-400">
            <Shield size={14} className="shrink-0 text-emerald-500" />
            <span>
              HttpOnly session authentication. New accounts start with free credits.
            </span>
          </div>

          <Field>
            <FieldDescription className="pt-1 text-center text-xs leading-6 text-zinc-500 sm:text-left">
              By continuing, you agree to our{" "}
              <Link
                to="/terms"
                className="text-zinc-300 underline underline-offset-4 transition-colors hover:text-zinc-100"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                to="/privacy"
                className="text-zinc-300 underline underline-offset-4 transition-colors hover:text-zinc-100"
              >
                Privacy Policy
              </Link>
              .
            </FieldDescription>
          </Field>
        </FieldGroup>
      </form>
    </div>
  );
}
