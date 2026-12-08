interface MessageResponse { message: string }
async function request(path: string, body: unknown): Promise<MessageResponse> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL ?? ""}/api/v1/auth/${path}`, {
    method: "POST", credentials: "omit", cache: "no-store",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || "Unable to complete this request. Please try again.");
  return data;
}
export const requestPasswordReset = (email: string) => request("forgot-password", { email });
export const resetPassword = (token: string, newPassword: string) => request("reset-password", { token, newPassword });
