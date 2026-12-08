"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { assetUrl } from "@/src/market/format";
import { MAX_PHOTOS, imageProblem, prepareImage } from "./imageUtils";

export type ExistingPhoto = { imageId: string; imageUrl: string };

/**
 * Photo grid: photos already on the listing (edit) plus new ones. Big photos are shrunk
 * in the browser before upload. The first photo is the cover.
 */
export function PhotoPicker({
  existing = [],
  keptIds = [],
  onKeptChange,
  files,
  onFilesChange,
  error,
}: {
  existing?: ExistingPhoto[];
  keptIds?: string[];
  onKeptChange?: (ids: string[]) => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  error?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const kept = existing.filter((photo) => keptIds.includes(photo.imageId));
  const total = kept.length + files.length;

  async function pick(list: FileList | null) {
    if (!list?.length) return;
    setProblem("");
    const room = MAX_PHOTOS - total;
    const chosen = Array.from(list);
    if (chosen.length > room) setProblem(`You can add ${room} more ${room === 1 ? "photo" : "photos"}. Extra ones were skipped.`);

    setBusy(true);
    const prepared: File[] = [];
    for (const file of chosen.slice(0, Math.max(0, room))) {
      const ready = await prepareImage(file);
      const issue = imageProblem(ready);
      if (issue) {
        setProblem(issue);
        continue;
      }
      prepared.push(ready);
    }
    setBusy(false);
    if (prepared.length) onFilesChange([...files, ...prepared]);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium">Photos</p>
        <p className="text-xs text-muted">{total} of {MAX_PHOTOS}</p>
      </div>

      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {kept.map((photo, index) => (
          <Thumb
            key={photo.imageId}
            src={assetUrl(photo.imageUrl) ?? ""}
            cover={index === 0}
            label={`Remove photo ${index + 1}`}
            onRemove={() => onKeptChange?.(keptIds.filter((id) => id !== photo.imageId))}
          />
        ))}
        {files.map((file, index) => (
          <FileThumb
            key={`${file.name}-${file.lastModified}-${index}`}
            file={file}
            cover={kept.length === 0 && index === 0}
            onRemove={() => onFilesChange(files.filter((_, i) => i !== index))}
          />
        ))}
        {total < MAX_PHOTOS && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              className="grid aspect-square w-full place-items-center rounded-xl border border-dashed border-line-strong bg-white text-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-60"
            >
              <span className="flex flex-col items-center gap-1 text-xs font-medium">
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
                {busy ? "Preparing" : "Add"}
              </span>
            </button>
          </li>
        )}
      </ul>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(event) => {
          void pick(event.target.files);
          event.target.value = "";
        }}
      />
      <p className="text-xs text-muted">JPEG, PNG or WebP. Large photos are shrunk for you. The first photo is the cover.</p>
      {(problem || error) && (
        <p role="alert" className="text-xs font-medium text-danger">
          {problem || error}
        </p>
      )}
    </div>
  );
}

function FileThumb({ file, cover, onRemove }: { file: File; cover: boolean; onRemove: () => void }) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return <Thumb src={url} cover={cover} label={`Remove ${file.name}`} onRemove={onRemove} />;
}

function Thumb({ src, cover, label, onRemove }: { src: string; cover: boolean; label: string; onRemove: () => void }) {
  return (
    <li className="relative aspect-square overflow-hidden rounded-xl border border-line bg-wash">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover" />
      {cover && <span className="absolute bottom-1 left-1 rounded-md bg-ink/75 px-1.5 py-0.5 text-[10px] font-medium text-white">Cover</span>}
      <button
        type="button"
        onClick={onRemove}
        aria-label={label}
        className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </li>
  );
}
