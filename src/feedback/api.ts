import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";

export type FeedbackType = "BUG" | "SUGGESTION" | "OTHER";

export async function sendFeedback(
  data: { type: FeedbackType; perspective: "LISTER" | "BROWSING_USER"; message: string; anonymous: boolean },
  screenshot?: File,
): Promise<{ message: string }> {
  const form = new FormData();
  form.append("request", JSON.stringify(data));
  if (screenshot) form.append("screenshot", screenshot);

  const response = await apiFetch("/api/v1/feedback/form", { method: "POST", body: form });
  if (!response.ok) throw new Error(await readApiError(response, "Could not send your feedback."));
  return response.json();
}
