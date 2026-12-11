"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "./cn";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  /** Extra content on the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode;
  /** Content inside the right edge of the input, e.g. a show-password button. Centred on the input. */
  trailing?: ReactNode;
};

const inputClass =
  "h-12 w-full rounded-xl border bg-white px-3.5 text-base outline-none transition-colors placeholder:text-faint focus:border-ink disabled:opacity-60 sm:text-sm";

/** Label, input, hint and error message wired together for screen readers. */
export function Field({ label, hint, error, labelAction, trailing, className, ...props }: FieldProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClass, error ? "border-danger" : "border-line-strong", className)}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordField({ label = "Password", ...props }: Omit<FieldProps, "type" | "label"> & { label?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      label={label}
      type={visible ? "text" : "password"}
      // Geist draws the password dots very small. While hidden, use a font with full-size dots.
      className={cn("pr-12", !visible && "font-[Verdana,Tahoma,sans-serif] tracking-[0.12em]")}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="grid h-10 w-10 place-items-center rounded-lg text-muted hover:text-ink"
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      }
      {...props}
    />
  );
}

/** One field for short numeric codes. Uses the phone's one-time-code autofill. */
export function OtpField({
  length = 4,
  value,
  onChange,
  error,
  label = "Verification code",
}: {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  label?: string;
}) {
  return (
    <Field
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, length))}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={length}
      placeholder={"0".repeat(length)}
      error={error}
      className="text-center text-2xl font-semibold tracking-[0.5em] sm:text-2xl"
    />
  );
}

export function Alert({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: ReactNode }) {
  const tones = {
    info: "bg-wash text-ink",
    error: "bg-danger-tint text-danger",
    success: "bg-trust-tint text-trust-ink",
  };
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cn("rounded-xl px-4 py-3 text-sm", tones[tone])}>
      {children}
    </p>
  );
}
