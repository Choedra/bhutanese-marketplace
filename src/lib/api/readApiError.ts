/**
 * Turns a failed API response into a message people can read.
 *
 * The backend replies with JSON like `{"code":"…","message":"Invalid listing data format",…}`.
 * Showing that body as-is puts raw JSON on screen, so this pulls out `message`
 * (or `error`) and falls back to plain text, then to `fallback`.
 */
export async function readApiError(response: Response, fallback: string): Promise<string> {
  const text = await response.text().catch(() => "");
  if (!text) return fallback;
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === "object") {
      const { message, error } = body as { message?: unknown; error?: unknown };
      if (typeof message === "string" && message.trim()) return message;
      if (typeof error === "string" && error.trim()) return error;
    }
    return fallback;
  } catch {
    // Not JSON: short plain-text errors are fine to show; HTML error pages are not.
    return text.length <= 200 && !text.trimStart().startsWith("<") ? text : fallback;
  }
}
