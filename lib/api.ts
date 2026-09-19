"use client";
import { createClient } from "@/lib/supabase/client";
import { getCurrentRole, permissionsFor } from "@/lib/roles";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

function resolveApiUrl(endpoint: string) {
  const url = new URL(endpoint.startsWith("http") ? endpoint : `${API}${endpoint}`);
  const isLocalHttp = url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]");

  if (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && isLocalHttp)) {
    throw new Error("L'API d'administration doit utiliser HTTPS hors développement local.");
  }

  return url.toString();
}

function forbidden(message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}

export async function adminFetch(endpoint: string, options: RequestInit = {}) {
  const method = (options.method || "GET").toUpperCase();
  const url = resolveApiUrl(endpoint);
  const isUsers = url.includes("/api/admin/utilisateurs");
  const isExpiredInvitationRemoval = isUsers &&
    method === "DELETE" &&
    typeof options.body === "string" &&
    options.body.includes('"expiredInvitation":true');
  const role = getCurrentRole();

  if (role && method !== "GET" && method !== "HEAD") {
    const access = permissionsFor(role);
    if (!access.canWrite) {
      return forbidden("Accès lecture seule : modification interdite.");
    }
    if (isUsers && !access.canManageUsers) {
      return forbidden("Vous n'avez pas le droit de gérer les administrateurs.");
    }
    if (isUsers && method === "DELETE" && !access.canDeleteUsers && !isExpiredInvitationRemoval) {
      return forbidden("Seul un Super Admin peut supprimer un administrateur.");
    }
    if (!isUsers && method === "DELETE" && !access.canDeleteContent) {
      return forbidden("Votre rôle ne permet pas de supprimer du contenu.");
    }
  }

  const supabase = createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  const headers = new Headers(options.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(url, {
    ...options,
    headers,
  });
}
