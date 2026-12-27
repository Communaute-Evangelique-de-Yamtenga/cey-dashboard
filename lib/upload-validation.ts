// Même limite que l'API du site.
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return "Format d'image non autorisé. Utilisez JPEG, PNG, WebP ou GIF.";
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return "L'image ne doit pas dépasser 5 Mo.";
  }

  return null;
}
