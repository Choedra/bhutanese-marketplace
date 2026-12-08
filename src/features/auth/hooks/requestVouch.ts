import { CreateVouchRequestPayload } from "../types/vouches";
import { readApiError } from "@/src/lib/api/readApiError";

export async function requestVouch(
  requesterUserId: string,
  payload: CreateVouchRequestPayload,
): Promise<void> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL ?? ""}/api/v1/vouch-requests/users/${requesterUserId}/requests`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(payload),
    },
  );

  if (!res.ok) {
    throw new Error(await readApiError(res, "Failed to request vouch"));
  }
}
