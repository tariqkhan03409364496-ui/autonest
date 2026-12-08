"use client";

import { useRef, useState } from "react";
import { CameraIcon, CloseIcon, UploadIcon } from "@/components/ui/icons";
import { MAX_PHOTOS } from "@/config/car-options";
import { storageUrl } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "./compress";

type Photo = {
  key: string;
  preview: string;
  status: "uploading" | "done" | "error";
  path?: string;
  error?: string;
  /** Already saved with the ad: the file is only deleted after the changes are saved. */
  saved?: boolean;
};

const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/**
 * Uploads photos straight to Supabase Storage into  <user id>/<ad id>/ .
 * The storage rules only allow sellers to write inside their own folder.
 */
export function PhotoUploader({
  userId,
  carId,
  error,
  initialPaths = [],
}: {
  userId: string;
  carId: string;
  error?: string;
  /** Photos already saved with the ad (when editing). */
  initialPaths?: string[];
}) {
  const [photos, setPhotos] = useState<Photo[]>(() =>
    initialPaths.map((path) => ({ key: path, preview: storageUrl("car-images", path), status: "done" as const, path, saved: true })),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const supabase = useRef(createClient()).current;

  const update = (key: string, patch: Partial<Photo>) =>
    setPhotos((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  async function upload(file: File, key: string) {
    if (!file.type.startsWith("image/")) {
      update(key, { status: "error", error: "Not a photo" });
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      update(key, { status: "error", error: "Too large" });
      return;
    }
    try {
      const { blob, ext } = await compressImage(file);
      const path = `${userId}/${carId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("car-images")
        .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (uploadError) throw uploadError;
      update(key, { status: "done", path });
    } catch (e) {
      console.error("photo upload failed", e);
      update(key, { status: "error", error: "Upload failed" });
    }
  }

  function addFiles(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    const picked = Array.from(files).slice(0, Math.max(0, room));
    const added = picked.map((file) => ({
      key: crypto.randomUUID(),
      preview: URL.createObjectURL(file),
      status: "uploading" as const,
      file,
    }));
    setPhotos((list) => [
      ...list,
      ...added.map((p) => ({ key: p.key, preview: p.preview, status: p.status })),
    ]);
    added.forEach((p) => void upload(p.file, p.key));
    if (inputRef.current) inputRef.current.value = "";
  }

  function remove(photo: Photo) {
    setPhotos((list) => list.filter((p) => p.key !== photo.key));
    if (photo.saved) return;
    URL.revokeObjectURL(photo.preview);
    if (photo.path) void supabase.storage.from("car-images").remove([photo.path]);
  }

  function makeCover(photo: Photo) {
    setPhotos((list) => [photo, ...list.filter((p) => p.key !== photo.key)]);
  }

  const uploading = photos.some((p) => p.status === "uploading");
  const full = photos.length >= MAX_PHOTOS;

  return (
    <div>
      {/* The form sends the uploaded paths in this order; the first one is the cover photo. */}
      {photos
        .filter((p) => p.status === "done" && p.path)
        .map((p) => (
          <input key={p.key} type="hidden" name="photos" value={p.path} />
        ))}
      {uploading && <input type="hidden" name="photosUploading" value="1" />}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li key={p.key} className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file not yet uploaded */}
            <img src={p.preview} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            {i === 0 && p.status !== "error" && (
              <span className="absolute left-2 top-2 rounded-md bg-accent-500 px-2 py-0.5 text-xs font-semibold text-navy-950">
                Cover photo
              </span>
            )}
            {p.status === "uploading" && (
              <span className="absolute inset-0 flex items-center justify-center bg-navy-950/50 text-sm font-semibold text-white">
                Uploading…
              </span>
            )}
            {p.status === "error" && (
              <span className="absolute inset-0 flex items-center justify-center bg-red-900/70 px-2 text-center text-sm font-semibold text-white">
                {p.error}. Remove and try again.
              </span>
            )}
            <button
              type="button"
              onClick={() => remove(p)}
              aria-label={`Remove photo ${i + 1}`}
              className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-white/90 text-ink shadow hover:bg-white"
            >
              <CloseIcon width={16} height={16} />
            </button>
            {i > 0 && p.status === "done" && (
              <button
                type="button"
                onClick={() => makeCover(p)}
                className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-1 text-xs font-semibold text-ink shadow hover:bg-white"
              >
                Make cover
              </button>
            )}
          </li>
        ))}

        {!full && (
          <li>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-white text-sm font-semibold text-muted transition-colors hover:border-accent-500 hover:text-ink ${error ? "border-red-400" : "border-slate-300"}`}
              aria-describedby={error ? "photos-error" : "photos-hint"}
            >
              {photos.length ? <UploadIcon width={28} height={28} /> : <CameraIcon width={28} height={28} />}
              {photos.length ? "Add more" : "Add photos"}
            </button>
          </li>
        )}
      </ul>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => addFiles(e.target.files)}
      />

      {error ? (
        <p id="photos-error" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      ) : (
        <p id="photos-hint" className="mt-2 text-xs text-muted">
          Up to {MAX_PHOTOS} photos. Clear photos of the front, back, sides, interior and engine get more buyers.
          {photos.length > 0 && ` ${photos.length} of ${MAX_PHOTOS} added.`}
        </p>
      )}
    </div>
  );
}
