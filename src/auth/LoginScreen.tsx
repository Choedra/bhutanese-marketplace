"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { resendOtp } from "@/src/features/auth/api/resendOtp";
import { useLogin } from "@/src/features/auth/hooks/useLogin";
import { useAuthStore } from "@/src/features/auth/store/authStore";
import { useVouchRecoveryStore } from "@/src/features/auth/store/vouchRecoveryStore";
import { safeNext, useSession } from "@/src/session/useSession";
import { Alert, Button, Field, PasswordField, toast } from "@/src/ui";
import { VerifyStep } from "./VerifyStep";

type Unverified = { userId: string; channel: "EMAIL" | "PHONE"; destination: string };

export function LoginScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next")) ?? "/";
  const resetDone = params.get("reset") === "1";

  const { ready, signedIn } = useSession();
  const login = useLogin();
  const recoveryNotice = useVouchRecoveryStore((state) => state.completionNotice);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState("");
  // Set when the password was right but the email address or mobile number was never verified.
  const [unverified, setUnverified] = useState<Unverified | null>(null);
  const [sendingCode, setSendingCode] = useState(false);

  // Already signed in: nothing to do here.
  useEffect(() => {
    if (ready && signedIn) router.replace(next);
  }, [ready, signedIn, router, next]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    setServerError("");
    if (Object.keys(nextErrors).length) return;

    useVouchRecoveryStore.getState().dismissCompletionNotice();
    signIn();
  }

  function signIn() {
    login.mutate(
      { identifier: email.trim().toLowerCase(), password },
      {
        onSuccess: (response) => {
          if (response.loginStatus === "VOUCH_REQUIRED") {
            // This account has lost vouches and must recover them before it can sign in.
            useAuthStore.getState().clearSession();
            useVouchRecoveryStore.getState().start(response);
            router.push("/vouch-recovery");
            return;
          }
          if (response.loginStatus !== "AUTHENTICATED" || !response.tokens?.accessToken || !response.tokens?.refreshToken) {
            useAuthStore.getState().clearSession();
            setServerError("Unable to sign in. Please try again.");
            return;
          }
          useVouchRecoveryStore.getState().clear();
          useAuthStore.getState().setSession(response.tokens);
          const first = response.tokens.user?.firstName;
          toast(first ? `Welcome back, ${first}.` : "Signed in.");
          router.replace(next);
        },
        onError: (error) => {
          const userId = error.details?.userId;
          if (error.code === "EMAIL_NOT_VERIFIED" && (typeof userId === "string" || typeof userId === "number")) {
            startVerification({
              userId: String(userId),
              channel: "EMAIL",
              destination: typeof error.details?.email === "string" ? error.details.email : email.trim().toLowerCase(),
            });
            return;
          }
          // Email is done but the mobile number still needs its WhatsApp code.
          if (
            error.code === "PHONE_NOT_VERIFIED" &&
            (typeof userId === "string" || typeof userId === "number") &&
            typeof error.details?.phone === "string"
          ) {
            startVerification({ userId: String(userId), channel: "PHONE", destination: error.details.phone });
            return;
          }
          setServerError(error.message || "Unable to sign in. Please try again.");
        },
      },
    );
  }

  // Send a fresh code, then show the code step. If sending fails (for example,
  // a code was sent moments ago), show the step anyway: the earlier code still works
  // and "Send a new code" is there after the countdown.
  async function startVerification(account: Unverified) {
    setSendingCode(true);
    try {
      await resendOtp({ userId: account.userId, channel: account.channel });
    } catch {
      // Ignored on purpose, see above.
    } finally {
      setSendingCode(false);
      setUnverified(account);
    }
  }

  if (unverified) {
    return (
      <div className="space-y-6">
        <Alert tone="info">
          {unverified.channel === "PHONE"
            ? "Your mobile number is not verified yet. Enter the code we sent on WhatsApp to finish signing in."
            : "Your email address is not verified yet. Enter the code we emailed you to finish signing in."}
        </Alert>
        <VerifyStep
          key={unverified.channel}
          userId={unverified.userId}
          channel={unverified.channel}
          destination={unverified.destination}
          onVerified={() => {
            setUnverified(null);
            signIn();
          }}
        />
        <p className="text-center text-sm text-muted">
          <button
            type="button"
            onClick={() => setUnverified(null)}
            className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4"
          >
            Back to sign in
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-muted">Sign in to message listers, post listings and manage your vouches.</p>
      </div>

      {resetDone && <Alert tone="success">Password reset. Sign in with your new password.</Alert>}
      {recoveryNotice && <Alert tone="success">You now have enough vouches. Sign in to get full access back.</Alert>}

      <form onSubmit={submit} noValidate className="space-y-4">
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email}
        />
        <PasswordField
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          error={errors.password}
          labelAction={
            <Link href="/forgot" className="inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-ink">
              Forgot password?
            </Link>
          }
        />
        {serverError && <Alert tone="error">{serverError}</Alert>}
        <Button type="submit" size="lg" block disabled={login.isPending || sendingCode}>
          {sendingCode ? "Sending code" : login.isPending ? "Signing in" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href="/sign-up" className="font-semibold text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </div>
  );
}
