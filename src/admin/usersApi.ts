import { apiFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";
export interface UserRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  accessType: "BUYER" | "LISTER";
  status: string;
  state: string | null;
  profileImageUrl: string | null;
  createdAt: string;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  showEmail: boolean;
  showPhoneNumber: boolean;
}
export interface UserDetail {
  account: UserRow;
  bio: string | null;
  location: string | null;
  updatedAt: string;
  lastLoginAt: string | null;
  roles: string[];
}
export interface UserPage {
  users: UserRow[];
  total: number;
  page: number;
  totalPages: number;
}
export interface StateCount {
  state: string;
  total: number;
  buyers: number;
  listers: number;
}
export interface UserStats {
  total: number;
  buyers: number;
  listers: number;
  states: StateCount[];
}
async function read<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(`/api/v1/admin/users${path}`, {
    cache: "no-store",
    signal,
  });
  if (!response.ok)
    throw new Error(await readApiError(response, "Could not load accounts."));
  return response.json();
}
export function getUsers(
  filters: {
    q: string;
    state: string;
    accessType: string;
    status: string;
    page: number;
  },
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(filters.page),
    size: "20",
  });
  for (const key of ["q", "state", "accessType", "status"] as const)
    if (filters[key]) params.set(key, filters[key]);
  return read<UserPage>(`?${params}`, signal);
}
export const getUserStats = (signal?: AbortSignal) =>
  read<UserStats>("/stats", signal);
export const getUserDetail = (id: string, signal?: AbortSignal) =>
  read<UserDetail>(`/${id}`, signal);
