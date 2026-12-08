import type { VerifyOtpRequest, VerifyOtpResponse } from "../types/signup";
import { readApiError } from "@/src/lib/api/readApiError";

export async function verifyOtp(
  data: VerifyOtpRequest,
): Promise<VerifyOtpResponse> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL ?? ""}/api/v1/auth/verify-otp`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(data),
    },
  );

  if (!res.ok) {
    throw new Error(await readApiError(res, "Failed to verify OTP"));
  }

  return res.json();
}
