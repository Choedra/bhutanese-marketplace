import { ACCOUNT_STATES } from "@/src/features/listing/constants/categories";
import { z } from "zod";

/**
 * Turns an Australian mobile number into the +614XXXXXXXX form the backend stores,
 * or returns null if it is not one.
 *
 * Accepted: 0412 345 678, 412 345 678, +61 412 345 678, 61412345678, (04) 1234-5678.
 */
export function toAustralianMobile(value: string): string | null {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("61")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return /^4\d{8}$/.test(digits) ? `+61${digits}` : null;
}

export const accountDetailsSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name must be at least 2 characters.")
    .max(50, "First name must be 50 characters or less."),

  lastName: z
    .string()
    .trim()
    .min(2, "Last name must be at least 2 characters.")
    .max(50, "Last name must be 50 characters or less."),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address."),

  /* An Australian mobile number, in any common format: see toAustralianMobile. */
  phoneNumber: z
    .string()
    .trim()
    // Optional here; the sign-up screen requires it for Lister accounts only.
    .refine((value) => value === "" || toAustralianMobile(value) !== null, {
      message: "Enter a valid Australian mobile number.",
    }),

  state: z.string().refine(value => ACCOUNT_STATES.some(state => state.code === value), {message: "Choose your state or territory, or Outside Australia."}),

  password: z
    .string()
    .min(10, "Use at least 10 characters.")
    .max(72, "Password must be 72 characters or less."),
});

export type AccountDetailsForm =
  z.infer<typeof accountDetailsSchema>;