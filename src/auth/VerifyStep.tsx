"use client";

import { formatPhoneNumberIntl } from "react-phone-number-input";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { useEmailVerification } from "@/src/features/auth/hooks/useEmailVerification";
import { useResendOtp } from "@/src/features/auth/hooks/useResendOtp";
import { Alert, Button, OtpField } from "@/src/ui";

const CODE_LENGTH = 4;
const RESEND_SECONDS = 60;

/** "+61412345678" → "+61 412 345 678", so people recognise their own number. */
function formatPhone(phone: string) {
  const au = /^\+61(4\d{2})(\d{3})(\d{3})$/.exec(phone);
  return au ? `+61 ${au[1]} ${au[2]} ${au[3]}` : formatPhoneNumberIntl(phone) || phone;
}

/**
 * Enter a sign-up code: the one emailed (channel EMAIL) or the one sent on WhatsApp
 * to the mobile number (channel PHONE).
 */
export function VerifyStep({
  userId,
  channel = "EMAIL",
  destination,
  onVerified,
}: {
  userId: string;
  channel?: "EMAIL" | "PHONE";
  /** The email address or mobile number the code went to. */
  destination: string;
  onVerified: () => void;
}) {
  const isPhone = channel === "PHONE";
  const verify = useEmailVerification();
  const resend = useResendOtp();
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (code.length !== CODE_LENGTH || verify.isPending) return;
    verify.mutate({ userId, channel, otp: code }, { onSuccess: onVerified });
  }

  function sendAgain() {
    resend.mutate(
      { userId, channel },
      {
        onSuccess: () => {
          setSecondsLeft(RESEND_SECONDS);
          setCode("");
          verify.reset();
        },
      },
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">{isPhone ? "Check WhatsApp" : "Check your email"}</h1>
        <p className="text-muted">
          {isPhone ? (
            <>
              We sent a {CODE_LENGTH}-digit code on WhatsApp to{" "}
              <span className="whitespace-nowrap font-medium text-ink">{formatPhone(destination)}</span>.
            </>
          ) : (
            <>
              We sent a {CODE_LENGTH}-digit code to <span className="font-medium text-ink">{destination}</span>.
            </>
          )}
        </p>
      </div>
      <OtpField length={CODE_LENGTH} value={code} onChange={setCode} />
      {verify.isError && <Alert tone="error">{verify.error.message}</Alert>}
      {resend.error && <Alert tone="error">{resend.error.message}</Alert>}
      {resend.isSuccess && secondsLeft > 0 && <Alert tone="success">A new code is on its way.</Alert>}
      <Button type="submit" size="lg" block disabled={code.length !== CODE_LENGTH} loading={verify.isPending}>
        {verify.isPending ? "Checking" : isPhone ? "Verify mobile number" : "Verify email"}
      </Button>
      <p className="text-center text-sm text-muted">
        Did not get it?{" "}
        {resend.isPending ? (
          <span role="status" className="inline-flex items-center gap-1.5 font-medium text-ink">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Sending a new code
          </span>
        ) : secondsLeft > 0 ? (
          <span>Send again in {secondsLeft}s</span>
        ) : (
          <button
            type="button"
            onClick={sendAgain}
            disabled={resend.isPending}
            className="font-semibold text-ink underline underline-offset-4 disabled:opacity-60"
          >
            Send a new code
          </button>
        )}
      </p>
    </form>
  );
}
