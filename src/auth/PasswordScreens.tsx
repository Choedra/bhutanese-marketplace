"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { requestPasswordReset, resetPassword } from "@/src/features/auth/api/passwordReset";
import { useAuthStore } from "@/src/features/auth/store/authStore";
import { useVouchRecoveryStore } from "@/src/features/auth/store/vouchRecoveryStore";
import { Alert, Button, Field, PasswordField } from "@/src/ui";

const RESEND_MS = 60_000;

export function ForgotScreen() {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [nextAllowedAt, setNextAllowedAt] = useState(0);

  const request = useMutation({
    mutationFn: () => requestPasswordReset(email.trim().toLowerCase()),
    onSuccess: () => setNextAllowedAt(Date.now() + RESEND_MS),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (Date.now() < nextAllowedAt) {
      setNotice("Please wait a minute before asking for another link.");
      return;
    }
    setNotice("");
    request.mutate();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Forgot your password?</h1>
        <p className="text-muted">Enter your account email and we will send you a link to choose a new one.</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <Field
          label="Email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            request.reset();
            setNotice("");
          }}
          disabled={request.isPending}
        />
        {request.isSuccess && (
          <Alert tone="success">
            {request.data.message} The link works for 15 minutes, and only the newest link will work.
          </Alert>
        )}
        {notice && <Alert>{notice}</Alert>}
        {request.isError && <Alert tone="error">{request.error.message}</Alert>}
        <Button type="submit" size="lg" block loading={request.isPending}>
          {request.isPending ? "Sending the link" : request.isSuccess ? "Send another link" : "Send reset link"}
        </Button>
      </form>
      <p className="text-center text-sm">
        <Link href="/sign-in" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

export function ResetScreen() {
  const router = useRouter();
  const client = useQueryClient();
  const token = useSearchParams().get("token") ?? "";
  const validToken = /^[A-Za-z0-9_-]{43}$/.test(token);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [validation, setValidation] = useState("");

  const reset = useMutation({
    mutationFn: () => resetPassword(token, password),
    onSuccess: async () => {
      await client.cancelQueries();
      client.clear();
      useAuthStore.getState().clearSession();
      useVouchRecoveryStore.getState().clear();
      router.replace("/sign-in?reset=1");
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setValidation("");
    if (password.length < 10 || new TextEncoder().encode(password).length > 72) {
      setValidation("Use at least 10 characters, and no more than 72 bytes.");
      return;
    }
    if (password !== confirm) {
      setValidation("The passwords do not match.");
      return;
    }
    reset.mutate();
  }

  if (!validToken) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-semibold tracking-tight">Link not valid</h1>
        <Alert tone="error">This reset link is incomplete or has expired.</Alert>
        <Link href="/forgot" className="inline-block font-semibold underline underline-offset-4">
          Ask for a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Choose a new password</h1>
        <p className="text-muted">You will be signed out everywhere and asked to sign in again.</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <PasswordField
          label="New password"
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={72}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          hint="At least 10 characters."
        />
        <PasswordField
          label="Confirm new password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
        {(validation || reset.isError) && <Alert tone="error">{validation || reset.error?.message}</Alert>}
        <Button type="submit" size="lg" block loading={reset.isPending}>
          {reset.isPending ? "Resetting" : "Reset password"}
        </Button>
      </form>
    </div>
  );
}
