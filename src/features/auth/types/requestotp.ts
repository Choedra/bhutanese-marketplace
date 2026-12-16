export interface ResendOtpPayload {
  userId: string;
  channel: "EMAIL" | "PHONE";
}

export interface ResendOtpResponse {
  message: string;
}