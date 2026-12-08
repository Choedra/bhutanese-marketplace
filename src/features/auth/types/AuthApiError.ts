export class AuthApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    /** Extra fields the server sent, e.g. `{ userId, email }` for EMAIL_NOT_VERIFIED. */
    public details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}
