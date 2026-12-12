"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { AdminPage } from "./AdminPage";
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Sheet,
  Skeleton,
  toast,
} from "@/src/ui";
import { useSession } from "@/src/session/useSession";
import {
  getAdminAds,
  getAdPhoto,
  saveAd,
  deleteAd,
  adInput,
  type Advertisement,
} from "@/src/advertisements/api";
const input =
  "min-h-11 w-full rounded-lg border border-line bg-background px-3 py-2 text-sm outline-none focus:border-ink";
function state(ad: Advertisement) {
  const now = Date.now();
  return !ad.active
    ? "Draft / hidden"
    : ad.startsAt && Date.parse(ad.startsAt) > now
      ? "Scheduled"
      : ad.endsAt && Date.parse(ad.endsAt) <= now
        ? "Expired"
        : "Published";
}
export function AdvertisementsScreen() {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Advertisement | null | undefined>(
    undefined,
  );
  const [removing, setRemoving] = useState<Advertisement | null>(null);
  const client = useQueryClient();
  const { user } = useSession();
  const ads = useQuery({
    queryKey: ["admin-advertisements", user?.id, page],
    queryFn: ({ signal }) => getAdminAds(page, signal),
  });
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ["admin-advertisements"] });
    void client.invalidateQueries({ queryKey: ["home-advertisements"] });
  };
  const remove = useMutation({
    mutationFn: (id: string) => deleteAd(id),
    onSuccess: () => {
      setRemoving(null);
      refresh();
      if (ads.data?.advertisements.length === 1 && page > 1) setPage(page - 1);
      toast("Advertisement deleted.");
    },
  });
  const toggle = useMutation({
    mutationFn: (ad: Advertisement) =>
      saveAd(ad.id, { ...adInput(ad), active: !ad.active }),
    onSuccess: () => {
      refresh();
      toast("Advertisement updated.");
    },
  });
  return (
    <AdminPage
      title="Advertisements"
      description="Manage the banners shown at the top of the home page. Multiple admins can add and manage ads."
      wide
      actions={
        <Button onClick={() => setEditing(null)}>
          <Plus className="h-4 w-4" />
          New advertisement
        </Button>
      }
    >
      <p className="text-sm text-muted">
        Publish several advertisements and visitors can browse them in the
        home-page banner. One photo is enough; each ad supports up to 5 photos
        and optional scheduling.
      </p>
      {ads.isLoading && <Skeleton className="h-48 w-full" />}
      {ads.isError && (
        <Alert tone="error">
          {ads.error.message}
          <button onClick={() => void ads.refetch()} className="ml-2 underline">
            Retry
          </button>
        </Alert>
      )}
      {toggle.isError && <Alert tone="error">{toggle.error.message}</Alert>}
      {ads.data && (
        <>
          {ads.data.advertisements.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-6 w-6" />}
              title="No advertisements yet"
              body="Create your first ad to replace the empty banner space."
              action={
                <Button onClick={() => setEditing(null)}>
                  Create advertisement
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-sm">
                <thead className="bg-wash text-xs text-muted">
                  <tr>
                    {[
                      "Advertisement",
                      "Status",
                      "Order",
                      "Photos",
                      "Actions",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {ads.data.advertisements.map((ad) => (
                    <tr key={ad.id}>
                      <td className="max-w-sm px-4 py-4">
                        <p className="font-semibold">{ad.title}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-muted">
                          {ad.description}
                        </p>
                        {ad.startsAt && (
                          <p className="mt-1 text-xs text-muted">
                            Starts {new Date(ad.startsAt).toLocaleString()}
                          </p>
                        )}
                        {ad.endsAt && (
                          <p className="text-xs text-muted">
                            Ends {new Date(ad.endsAt).toLocaleString()}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="rounded-full bg-wash px-2 py-1 text-xs font-medium">
                          {state(ad)}
                        </span>
                      </td>
                      <td className="px-4 py-4">{ad.sortOrder}</td>
                      <td className="px-4 py-4">{ad.images.length}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="secondary"
                            size="md"
                            onClick={() => setEditing(ad)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit / photos
                          </Button>
                          <Button
                            variant="secondary"
                            size="md"
                            disabled={toggle.isPending}
                            onClick={() => toggle.mutate(ad)}
                          >
                            {ad.active ? "Hide" : "Publish"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="md"
                            onClick={() => {
                              remove.reset();
                              setRemoving(ad);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <nav
            aria-label="Advertisement pages"
            className="flex flex-wrap items-center justify-between gap-3 text-sm"
          >
            <span>
              {ads.data.total} ads · Page {page} of{" "}
              {Math.max(1, ads.data.totalPages)}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={page <= 1 || ads.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                disabled={page >= ads.data.totalPages || ads.isFetching}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </nav>
        </>
      )}
      {editing !== undefined && (
        <AdEditor
          key={editing?.id ?? "new"}
          ad={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            refresh();
            toast("Advertisement saved.");
          }}
        />
      )}
      <Sheet
        open={!!removing}
        onClose={() => {
          if (!remove.isPending) setRemoving(null);
        }}
        title="Delete advertisement?"
      >
        <p className="text-sm text-muted">
          Delete “{removing?.title}” and its photos? This cannot be undone.
        </p>
        <div className="mt-5 flex gap-2">
          <Button
            disabled={remove.isPending}
            variant="secondary"
            onClick={() => setRemoving(null)}
          >
            Cancel
          </Button>
          <Button
            loading={remove.isPending}
            onClick={() => removing && remove.mutate(removing.id)}
          >
            Delete advertisement
          </Button>
        </div>
        {remove.isError && <Alert tone="error">{remove.error.message}</Alert>}
      </Sheet>
    </AdminPage>
  );
}
function localDate(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function AdEditor({
  ad,
  onClose,
  onSaved,
}: {
  ad: Advertisement | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(ad?.title ?? "");
  const [description, setDescription] = useState(ad?.description ?? "");
  const [active, setActive] = useState(ad?.active ?? false);
  const [sortOrder, setSortOrder] = useState(ad?.sortOrder ?? 0);
  const [startsAt, setStartsAt] = useState(localDate(ad?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(localDate(ad?.endsAt ?? null));
  const [keep, setKeep] = useState(ad?.images.map((i) => i.id) ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () =>
      saveAd(
        ad?.id ?? null,
        {
          title: title.trim(),
          description: description.trim() || null,
          actionLabel: null,
          actionUrl: null,
          active,
          sortOrder,
          startsAt: startsAt ? new Date(startsAt).toISOString() : null,
          endsAt: endsAt ? new Date(endsAt).toISOString() : null,
          keepImageIds: keep,
          version: ad?.version,
        },
        files,
      ),
    onSuccess: onSaved,
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (keep.length + files.length > 5) {
      setError("Choose up to 5 photos in total.");
      return;
    }
    if (startsAt && endsAt && new Date(startsAt) >= new Date(endsAt)) {
      setError("End date must be after start date.");
      return;
    }
    setError("");
    save.mutate();
  }
  return (
    <Sheet
      open
      onClose={() => {
        if (!save.isPending) onClose();
      }}
      title={ad ? "Edit advertisement" : "New advertisement"}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field
          label="Title"
          required
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <label className="grid gap-1 text-sm font-medium">
          Description
          <textarea
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={input}
          />
        </label>
        <div className="max-w-xs">
          <Field
            label="Display order"
            type="number"
            min={0}
            max={100000}
            required
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Publish on the home page
        </label>
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Start date (optional)"
            type="datetime-local"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
          <Field
            label="End date (optional)"
            type="datetime-local"
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
          />
        </div>
        <p className="text-xs text-muted">
          Dates use your local time. Hidden, scheduled and expired ads are not
          shown to visitors. Lower display-order numbers appear first.
        </p>
        <div className="space-y-3 border-t border-line pt-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ImagePlus className="h-4 w-4" />
            Photos · {keep.length + files.length} selected
          </p>
          <p className="text-xs text-muted">
            One photo is enough. You can optionally add up to 5. JPEG, PNG or
            WebP, up to 5 MB and 24 megapixels each. Photos are centered and
            shown without cropping.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {ad?.images
              .filter((i) => keep.includes(i.id))
              .map((image) => (
                <div key={image.id} className="space-y-1">
                  <AdminPhoto id={image.id} title={ad.title} />
                  <button
                    type="button"
                    className="text-xs text-muted underline"
                    onClick={() =>
                      setKeep(keep.filter((id) => id !== image.id))
                    }
                  >
                    Remove photo
                  </button>
                </div>
              ))}
            {files.map((file, i) => (
              <div key={`${file.name}-${i}`} className="space-y-1">
                <FilePhoto file={file} />
                <button
                  type="button"
                  className="text-xs text-muted underline"
                  onClick={() => setFiles(files.filter((_, n) => n !== i))}
                >
                  Remove new photo
                </button>
              </div>
            ))}
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            aria-label="Add advertisement photos"
            className="w-full text-sm"
            onChange={(e) => {
              const selected = Array.from(e.target.files ?? []);
              if (
                selected.some(
                  (f) =>
                    f.size > 5 * 1024 * 1024 ||
                    !["image/jpeg", "image/png", "image/webp"].includes(f.type),
                )
              ) {
                setError("Choose JPEG, PNG or WebP photos up to 5 MB each.");
                e.target.value = "";
                return;
              }
              if (keep.length + files.length + selected.length > 5) {
                setError("Choose up to 5 photos in total.");
                e.target.value = "";
                return;
              }
              setError("");
              setFiles([...files, ...selected]);
              e.target.value = "";
            }}
          />
        </div>
        {(error || save.isError) && (
          <Alert tone="error">{error || save.error?.message}</Alert>
        )}
        <div className="flex gap-2 border-t border-line pt-4">
          <Button
            variant="secondary"
            type="button"
            disabled={save.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save advertisement
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
function AdminPhoto({ id, title }: { id: string; title: string }) {
  const { user } = useSession();
  const photo = useQuery({
    queryKey: ["admin-ad-photo", user?.id, id],
    queryFn: ({ signal }) => getAdPhoto(id, signal),
    staleTime: 60000,
    gcTime: 0,
  });
  return photo.isLoading ? (
    <Skeleton className="h-24 w-full" />
  ) : photo.isError ? (
    <p className="grid h-24 place-items-center rounded bg-wash text-xs text-muted">
      Photo unavailable
    </p>
  ) : (
    <BlobPhoto blob={photo.data} alt={title} />
  );
}
function FilePhoto({ file }: { file: File }) {
  return <BlobPhoto blob={file} alt={file.name} />;
}
function BlobPhoto({ blob, alt }: { blob: Blob | undefined; alt: string }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!blob || !ref.current) return;
    const url = URL.createObjectURL(blob);
    ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  // Object URLs are local previews, not remotely optimizable images.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      alt={alt}
      className="h-24 w-full rounded-lg border border-line bg-wash object-contain"
    />
  );
}
