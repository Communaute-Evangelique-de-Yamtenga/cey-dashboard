"use client";
import { createClient } from "@/lib/supabase/client";
import { getCurrentRole, permissionsFor } from "@/lib/roles";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

function forbidden(message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}

export async function adminFetch(endpoint: string, options: RequestInit = {}) {
  const method = (options.method || "GET").toUpperCase();
  const url = endpoint.startsWith("http") ? endpoint : `${API}${endpoint}`;
  const isUsers = url.includes("/api/admin/utilisateurs");
  const role = getCurrentRole();

  if (role && method !== "GET" && method !== "HEAD") {
    const access = permissionsFor(role);
    if (!access.canWrite) {
      return forbidden("Accès lecture seule : modification interdite.");
    }
    if (isUsers && !access.canManageUsers) {
      return forbidden("Vous n'avez pas le droit de gérer les administrateurs.");
    }
    if (isUsers && method === "DELETE" && !access.canDeleteUsers) {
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
