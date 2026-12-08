"use client";

import { useRef, useState } from "react";
import { compressImage } from "@/components/sell/compress";
import { createClient } from "@/lib/supabase/client";

/** Profile photo picker: shrinks the photo and uploads it to the user's own avatar folder. */
export function AvatarInput({ userId, currentUrl, initial, error }: { userId: string; currentUrl: string | null; initial: string; error?: string }) {
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [path, setPath] = useState("");
  const [removed, setRemoved] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");
  const inputRef = useRef<HTMLInputElement>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setStatus("uploading");
    try {
      const { blob, ext } = await compressImage(file, 400);
      const newPath = `${userId}/avatar-${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await createClient().storage.from("avatars").upload(newPath, blob, { contentType: blob.type, upsert: false });
      if (upErr) throw upErr;
      setPreview(URL.createObjectURL(blob));
      setPath(newPath);
      setRemoved(false);
      setStatus("idle");
    } catch (e) {
      console.error("avatar upload failed", e);
      setStatus("error");
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="flex items-center gap-5">
      <input type="hidden" name="avatarPath" value={path} />
      <input type="hidden" name="removeAvatar" value={removed ? "1" : ""} />
      <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy-900 text-2xl font-bold text-accent-400">
        {/* eslint-disable-next-line @next/next/no-img-element -- small preview of the user's own photo */}
        {preview && !removed ? <img src={preview} alt="Your profile photo" className="size-full object-cover" /> : initial}
        {status === "uploading" && <span className="absolute inset-0 flex items-center justify-center bg-navy-950/60 text-xs text-white">…</span>}
      </span>
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={status === "uploading"}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-ink hover:border-navy-800 disabled:opacity-60"
          >
            {status === "uploading" ? "Uploading…" : "Change photo"}
          </button>
          {preview && !removed && (
            <button type="button" onClick={() => { setRemoved(true); setPath(""); }} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-red-600">
              Remove
            </button>
          )}
        </div>
        <p className={`text-xs ${status === "error" || error ? "text-red-600" : "text-muted"}`}>
          {status === "error" ? "Upload failed. Please try a JPG or PNG photo." : (error ?? "JPG, PNG or WEBP. A clear photo of your face builds trust.")}
        </p>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void pick(e.target.files?.[0])} />
    </div>
  );
}
