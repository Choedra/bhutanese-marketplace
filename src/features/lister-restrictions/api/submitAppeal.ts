import { apiFetch } from "@/src/lib/api/client";
import type {
  SubmitAppealRequest,
  SubmitAppealResponse,
} from "../types/listerAppeal";
import { readApiError } from "@/src/lib/api/readApiError";

export async function submitAppeal(
  data: SubmitAppealRequest,
): Promise<SubmitAppealResponse> {
  const response = await apiFetch("/api/v1/lister-restrictions/me/appeals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(await readApiError(response, `Failed to submit appeal (${response.status})`));
  }

  return (await response.json()) as SubmitAppealResponse;
}
