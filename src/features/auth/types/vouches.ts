export interface VouchCountResponse {
  userId: string;
  activeVouches: number;
  requiredVouches: number;
  remainingVouches: number;
  requirementMet: boolean;
}

export interface VouchUserSearchResponse {
  withdrawnBefore?: boolean;
  profileImageUrl?: string | null;
  userId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  accessType: string;
}

export interface InviteUserRequest {
  email: string;
  message: string;
}

export interface InviteUserResponse {
  message?: string;
}

export interface CreateVouchRequestPayload {
  targetUserId: string;
  message: string;
}
