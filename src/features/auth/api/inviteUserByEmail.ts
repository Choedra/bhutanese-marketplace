import { InviteUserRequest, InviteUserResponse } from "../types/vouches";
import { readApiError } from "@/src/lib/api/readApiError";

export async function inviteUserByEmail(
  userId: string,
  data: InviteUserRequest,
): Promise<InviteUserResponse> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_BACKEND_URL ?? ""}/api/v1/vouch-requests/users/${userId}/invitations`,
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
    throw new Error(await readApiError(res, "Failed to send invitation"));
  }

  return res.json();
}
