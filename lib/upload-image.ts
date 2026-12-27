import { adminFetch } from "@/lib/api";
import { validateImageFile } from "@/lib/upload-validation";

export async function uploadImage(file: File, folder: string): Promise<{ url: string; error?: undefined } | { url?: undefined; error: string }> {
  const invalid = validateImageFile(file);
  if (invalid) return { error: invalid };
  const body = new FormData();
  body.append("file", file);
  body.append("folder", folder);
  try {
    const res = await adminFetch("/api/admin/upload", { method: "POST", body });
    const data = await res.json().catch(() => null);
    return res.ok && data?.url ? { url: data.url } : { error: data?.error || "L'envoi de l'image a échoué. Réessayez." };
  } catch {
    return { error: "Le serveur ne répond pas. Réessayez dans un instant." };
  }
}
