"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Store } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { isValidPhoneNumber } from "react-phone-number-input";
import { GUIDELINES } from "@/src/features/auth/constants/onboarding";
import { termsHref } from "@/src/legal/terms";
import { resendOtp } from "@/src/features/auth/api/resendOtp";
import { useLogin } from "@/src/features/auth/hooks/useLogin";
import { useSignup } from "@/src/features/auth/hooks/useSignUp";
import { accountDetailsSchema, toAustralianMobile } from "@/src/features/auth/schemas/accountDetailsSchema";
import { useAuthStore } from "@/src/features/auth/store/authStore";
import { useVouchRecoveryStore } from "@/src/features/auth/store/vouchRecoveryStore";
import { Alert, Button, Field, PasswordField, Stepper, toast } from "@/src/ui";
import { PhoneField } from "@/src/ui/PhoneField";
import { StateSelect } from "@/src/ui/StateSelect";
import { VerifyStep } from "./VerifyStep";
import { VouchStep } from "./VouchStep";

type Role = "BUYER" | "LISTER";
type Step = "role" | "details" | "verify" | "verifyPhone" | "vouch" | "finish";
type FieldName = "firstName" | "lastName" | "email" | "phoneNumber" | "password" | "state";
type Details = Record<FieldName, string>;

const EMPTY: Details = { firstName: "", lastName: "", email: "", phoneNumber: "", password: "", state: "" };

const STEP_LABELS: Record<Role, { step: Step; label: string }[]> = {
  BUYER: [
    { step: "details", label: "Your details" },
    { step: "verify", label: "Verify email" },
    { step: "finish", label: "Ready" },
  ],
  LISTER: [
    { step: "details", label: "Your details" },
    { step: "verify", label: "Verify email" },
    { step: "vouch", label: "Get vouched" },
    { step: "finish", label: "Ready" },
  ],
};

export function SignupScreen() {
  const params = useSearchParams();
  const roleParam = params.get("role");
  const invitationToken = params.get("token") ?? undefined;
  const initialRole: Role | null = roleParam === "BUYER" || roleParam === "LISTER" ? roleParam : null;

  const [role, setRole] = useState<Role | null>(initialRole);
  const [step, setStep] = useState<Step>(initialRole ? "details" : "role");
  const [userId, setUserId] = useState<string | null>(null);
  const [details, setDetails] = useState<Details>(EMPTY);
  // Set when the backend wants the mobile number confirmed with a WhatsApp code.
  const [phoneToVerify, setPhoneToVerify] = useState<string | null>(null);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  if (!role || step === "role") {
    return (
      <RoleStep
        onPick={(picked) => {
          setRole(picked);
          setStep("details");
        }}
      />
    );
  }

  const afterVerify: Step = role === "LISTER" ? "vouch" : "finish";
  // Add the "Verify mobile" step only for accounts that need it.
  const steps = phoneToVerify
    ? STEP_LABELS[role].flatMap((s) => (s.step === "verify" ? [s, { step: "verifyPhone" as Step, label: "Verify mobile" }] : [s]))
    : STEP_LABELS[role];
  const index = Math.max(0, steps.findIndex((s) => s.step === step));

  return (
    <div className="space-y-6">
      <Stepper steps={steps.map((s) => s.label)} current={index} />

      {step === "details" && (
        <DetailsStep
          role={role}
          invitationToken={invitationToken}
          initial={details}
          onDone={(values, id, phone) => {
            setDetails(values);
            setUserId(id);
            setPhoneToVerify(phone);
            setStep("verify");
          }}
          onChangeRole={() => setStep("role")}
        />
      )}
      {step === "verify" && userId && !sendingWhatsApp && (
        <VerifyStep
          userId={userId}
          destination={details.email}
          onVerified={async () => {
            if (!phoneToVerify) return setStep(afterVerify);
            // The WhatsApp code is sent only now, so it is fresh when the person reaches it.
            // If sending fails (e.g. one was sent moments ago), show the step anyway:
            // "Send a new code" is there after the countdown.
            setSendingWhatsApp(true);
            try {
              await resendOtp({ userId, channel: "PHONE" });
            } catch {
              // Ignored on purpose, see above.
            } finally {
              setSendingWhatsApp(false);
              setStep("verifyPhone");
            }
          }}
        />
      )}
      {sendingWhatsApp && (
        <p role="status" className="py-10 text-center text-muted">
          Email confirmed. Sending a code to your WhatsApp…
        </p>
      )}
      {step === "verifyPhone" && userId && phoneToVerify && (
        <VerifyStep
          key="phone"
          userId={userId}
          channel="PHONE"
          destination={phoneToVerify}
          onVerified={() => setStep(afterVerify)}
        />
      )}
      {step === "vouch" && userId && <VouchStep userId={userId} onDone={() => setStep("finish")} />}
      {step === "finish" && userId && (
        <FinishStep
          role={role}
          userId={userId}
          credentials={{ email: details.email, password: details.password }}
          onPasswordUsed={() => setDetails((d) => ({ ...d, password: "" }))}
        />
      )}
    </div>
  );
}

function RoleStep({ onPick }: { onPick: (role: Role) => void }) {
  const options = [
    { role: "LISTER" as const, icon: Store, title: "Sign up to list", body: "Offer your services and get contacted by buyers on WhatsApp." },
    { role: "BUYER" as const, icon: ShieldCheck, title: "Sign up to browse/vouch", body: "Find services, and vouch for listers you know and trust." },
  ];
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Join Bhutanese Marketplace</h1>
        <p className="text-muted">How will you use it? You can only pick one for this account.</p>
      </div>
      <div className="space-y-3">
        {options.map((option) => (
          <button
            key={option.role}
            type="button"
            onClick={() => onPick(option.role)}
            className="flex w-full items-start gap-4 rounded-[var(--radius-card)] border border-line bg-white p-4 text-left transition-colors hover:border-ink"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-wash">
              <option.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block font-semibold">{option.title}</span>
              <span className="mt-0.5 block text-sm text-muted">{option.body}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="text-center text-sm text-muted">
        Already a member?{" "}
        <Link href="/sign-in" className="font-semibold text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}

function DetailsStep({
  role,
  invitationToken,
  initial,
  onDone,
  onChangeRole,
}: {
  role: Role;
  invitationToken?: string;
  initial: Details;
  /** phone: the number to confirm on WhatsApp, or null when no WhatsApp code is needed. */
  onDone: (values: Details, userId: string, phone: string | null) => void;
  onChangeRole: () => void;
}) {
  const signup = useSignup();
  const [form, setForm] = useState<Details>(initial);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [serverError, setServerError] = useState("");

  const bind = (name: FieldName) => ({
    value: form[name],
    error: errors[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [name]: event.target.value }));
      setErrors((e) => ({ ...e, [name]: undefined }));
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setServerError("");
    const result = accountDetailsSchema.safeParse(form);
    const next: Partial<Record<FieldName, string>> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0] as FieldName;
        next[field] ??= issue.message;
      }
    }
    // Mobile number is mandatory for listers (Australian only) and optional for buyers (any country).
    if (role === "LISTER" && !form.phoneNumber.trim()) next.phoneNumber = "Enter your Australian mobile number.";
    if (role === "BUYER") {
      delete next.phoneNumber;
      const phone = form.phoneNumber.trim();
      if (phone && (!isValidPhoneNumber(phone) || (phone.startsWith("+61") && !toAustralianMobile(phone)))) {
        next.phoneNumber = phone.startsWith("+61") ? "Enter a valid Australian mobile number." : "Enter a valid mobile number for the country you chose.";
      }
    }
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }
    setErrors({});
    const phoneNumber = form.phoneNumber.trim() ? (toAustralianMobile(form.phoneNumber) ?? form.phoneNumber) : undefined;
    signup.mutate(
      {
        ...form,
        phoneNumber,
        accessType: role,
        communityGuidelinesAccepted: true,
        ...(invitationToken ? { vouchInvitationToken: invitationToken } : {}),
      },
      {
        onSuccess: (response) => onDone(form, response.userId, response.phoneOtpRequired && phoneNumber ? phoneNumber : null),
        onError: (error) => {
          if (error.code === "EMAIL_EXISTS") setErrors({ email: "An account already exists with this email." });
          else if (error.code === "PHONE_ACCESS_TYPE_EXISTS" || error.code === "PHONE_EXISTS") setErrors({ phoneNumber: error.message });
          else setServerError(error.message || "Could not create your account. Please try again.");
        },
      },
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-muted">
          Signing up to {role === "LISTER" ? "list" : "vouch"}.{" "}
          <button type="button" onClick={onChangeRole} className="font-medium text-ink underline underline-offset-4">
            Change
          </button>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name" autoComplete="given-name" {...bind("firstName")} />
        <Field label="Last name" autoComplete="family-name" {...bind("lastName")} />
      </div>
      <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...bind("email")} />
      {role === "LISTER" ? (
        <Field
          label="Mobile number"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="0412 345 678"
          hint="Required. An Australian mobile number. You can use the same number for one listing account and one browsing account."
          {...bind("phoneNumber")}
        />
      ) : (
        <PhoneField
          label="Mobile number (optional)"
          // The field holds +E.164; carry over a number typed on the lister form (0412 345 678).
          value={form.phoneNumber.startsWith("+") ? form.phoneNumber : (toAustralianMobile(form.phoneNumber) ?? "")}
          onChange={(phoneNumber) => {
            setForm((f) => ({ ...f, phoneNumber }));
            setErrors((e) => ({ ...e, phoneNumber: undefined }));
          }}
          error={errors.phoneNumber}
          hint="Optional. Choose your country, then enter your mobile number. We send a code on WhatsApp to check it."
        />
      )}
      <StateSelect value={form.state} error={errors.state} onChange={state=>{setForm(f=>({...f,state}));setErrors(e=>({...e,state:undefined}));}}/>
      <PasswordField autoComplete="new-password" hint="At least 10 characters." {...bind("password")} />
      {serverError && <Alert tone="error">{serverError}</Alert>}
      <Button type="submit" size="lg" block loading={signup.isPending}>
        {signup.isPending ? "Sending your code" : "Continue"}
      </Button>
      {signup.isPending && (
        <p role="status" className="text-center text-sm text-muted">
          We are emailing you a code. This can take a few seconds.
        </p>
      )}
      <p className="text-center text-xs text-muted">
        By continuing you agree to our{" "}
        <Link href={termsHref(role === "LISTER" ? "listers" : "users")} target="_blank" className="underline underline-offset-2">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" target="_blank" className="underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}

function FinishStep({
  role,
  userId,
  credentials,
  onPasswordUsed,
}: {
  role: Role;
  userId: string;
  credentials: { email: string; password: string };
  onPasswordUsed: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const login = useLogin();
  const [error, setError] = useState("");

  const guidelines = [...GUIDELINES.shared, ...(role === "LISTER" ? GUIDELINES.lister : [])];

  async function finish() {
    if (login.isPending) return;
    setError("");
    try {
      const response = await login.mutateAsync({ identifier: credentials.email, password: credentials.password });
      if (response.loginStatus === "VOUCH_REQUIRED") {
        useAuthStore.getState().clearSession();
        useVouchRecoveryStore.getState().start(response);
        router.replace("/vouch-recovery");
        return;
      }
      if (!response.tokens?.accessToken || !response.tokens?.refreshToken || response.tokens.user.id !== userId) {
        throw new Error("Unable to finish signing in. Please try again.");
      }
      // Drop anything cached for a previous account before showing this one.
      await queryClient.cancelQueries();
      queryClient.clear();
      useVouchRecoveryStore.getState().clear();
      useAuthStore.getState().setSession(response.tokens);
      onPasswordUsed();
      toast("Welcome to Bhutanese Marketplace.");
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">You are in</h1>
        <p className="text-muted">A few community rules keep everyone safe.</p>
      </div>
      <ul className="space-y-3">
        {guidelines.map((item) => (
          <li key={item.title} className="flex gap-3 rounded-[var(--radius-card)] border border-line bg-white p-4">
            <item.icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{item.title}</p>
              <p className="mt-0.5 text-sm text-muted">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
      {error && <Alert tone="error">{error}</Alert>}
      <Button size="lg" block onClick={finish} loading={login.isPending}>
        {login.isPending ? "Signing you in" : "Agree and start"}
      </Button>
    </div>
  );
}
