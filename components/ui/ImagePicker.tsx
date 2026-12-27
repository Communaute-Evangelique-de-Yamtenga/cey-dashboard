"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { uploadImage } from "@/lib/upload-image";
import { Button } from "./Button";
import { FormError } from "./Field";
import { Icon } from "./Icon";

/** Bouton d'envoi d'une ou plusieurs images. `onUploaded` est appelé pour chaque image reçue. */
export function UploadButton({ folder, label, multiple, variant = "primary", onUploaded, onError, onBusy }: {
  folder: string; label: string; multiple?: boolean; variant?: "primary" | "secondary";
  onUploaded: (url: string, index: number) => Promise<void> | void; onError: (message: string) => void; onBusy?: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState("");

  async function handleFiles(files: File[]) {
    if (!files.length) return;
    onError("");
    onBusy?.(true);
    const failed: string[] = [];
    let index = 0;
    for (const [i, file] of files.entries()) {
      setProgress(files.length > 1 ? `Envoi ${i + 1} sur ${files.length}…` : "Envoi…");
      const result = await uploadImage(file, folder);
      if (result.url) await onUploaded(result.url, index++);
      else failed.push(files.length > 1 ? `${file.name} : ${result.error}` : result.error ?? "");
    }
    setProgress("");
    onBusy?.(false);
    if (failed.length) onError(failed.join(" "));
    if (input.current) input.current.value = "";
  }

  return (
    <>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple={multiple} tabIndex={-1} aria-label={label} className="hidden" onChange={(e) => void handleFiles(Array.from(e.target.files ?? []))} />
      <Button variant={variant} icon="image" busy={Boolean(progress)} onClick={() => input.current?.click()}>{progress || label}</Button>
    </>
  );
}

/** Champ photo d'un formulaire, avec aperçu. */
export function ImageField({ label, value, folder, round, onChange, onBusy }: {
  label: string; value: string | null; folder: string; round?: boolean; onChange: (url: string) => void; onBusy?: (busy: boolean) => void;
}) {
  const [error, setError] = useState("");
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex items-center gap-4">
        <div className={`flex h-20 flex-none items-center justify-center overflow-hidden bg-[var(--bg-surface-hover)] text-[var(--text-muted)] ${round ? "w-20 rounded-full" : "w-28 rounded-2xl"}`}>
          {value ? <Image src={value} alt="" width={224} height={160} className="h-full w-full object-cover" /> : <Icon name={round ? "user" : "image"} size={28} />}
        </div>
        <UploadButton variant="secondary" folder={folder} label={value ? "Changer la photo" : "Choisir une photo"} onUploaded={onChange} onError={setError} onBusy={onBusy} />
      </div>
      <p className="mt-2 text-sm text-[var(--text-muted)]">JPEG, PNG, WebP ou GIF, 5 Mo au maximum.</p>
      {error ? <div className="mt-3"><FormError>{error}</FormError></div> : null}
    </div>
  );
}
