import { apiFetch, publicFetch } from "@/src/lib/api/client";
import { readApiError } from "@/src/lib/api/readApiError";
export type AdPhoto = { id: string; imageUrl: string };
export type Advertisement = {
  id: string;
  title: string;
  description: string | null;
  actionLabel: string | null;
  actionUrl: string | null;
  active: boolean;
  sortOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  updatedAt: string;
  version: number;
  images: AdPhoto[];
};
export type AdInput = {
  title: string;
  description: string | null;
  actionLabel: string | null;
  actionUrl: string | null;
  active: boolean;
  sortOrder: number;
  startsAt: string | null;
  endsAt: string | null;
  keepImageIds?: string[];
  version?: number;
};
export type AdPage = {
  advertisements: Advertisement[];
  total: number;
  page: number;
  totalPages: number;
};
async function read<T>(response: Response): Promise<T> {
  if (!response.ok)
    throw new Error(
      await readApiError(response, "Could not load advertisements."),
    );
  return response.json();
}
export const getPublicAds = (signal?: AbortSignal) =>
  publicFetch("/api/v1/public/advertisements", {
    signal,
    cache: "no-store",
  }).then(read<Advertisement[]>);
export const getAdminAds = (page: number, signal?: AbortSignal) =>
  apiFetch(`/api/v1/admin/advertisements?page=${page}&size=20`, {
    signal,
    cache: "no-store",
  }).then(read<AdPage>);
export async function saveAd(
  id: string | null,
  input: AdInput,
  images: File[] = [],
) {
  const body = new FormData();
  body.append(
    "data",
    new Blob([JSON.stringify(input)], { type: "application/json" }),
  );
  images.forEach((f) => body.append("images", f));
  return read<Advertisement>(
    await apiFetch(`/api/v1/admin/advertisements${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      body,
    }),
  );
}
export async function deleteAd(id: string) {
  const r = await apiFetch(`/api/v1/admin/advertisements/${id}`, {
    method: "DELETE",
  });
  if (!r.ok)
    throw new Error(await readApiError(r, "Could not delete advertisement."));
}
export async function getAdPhoto(id: string, signal?: AbortSignal) {
  const r = await apiFetch(`/api/v1/admin/advertisements/images/${id}`, {
    signal,
    cache: "no-store",
  });
  if (!r.ok) throw new Error("Photo unavailable");
  return r.blob();
}
export function adInput(ad: Advertisement): AdInput {
  return {
    title: ad.title,
    description: ad.description,
    actionLabel: ad.actionLabel,
    actionUrl: ad.actionUrl,
    active: ad.active,
    sortOrder: ad.sortOrder,
    startsAt: ad.startsAt,
    endsAt: ad.endsAt,
    keepImageIds: ad.images.map((i) => i.id),
    version: ad.version,
  };
}
