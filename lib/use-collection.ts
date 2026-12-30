"use client";
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";
import { adminFetch } from "@/lib/api";

const OFFLINE = "Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.";

/** Envoie des données à l'API ; renvoie le message d'erreur, ou null si tout s'est bien passé. */
export async function sendAdmin(name: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: object): Promise<string | null> {
  try {
    const res = await adminFetch(`/api/admin/${name}`, {
      method,
      ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => null);
    return data?.error || "L'opération a échoué. Réessayez.";
  } catch {
    return OFFLINE;
  }
}

/** Contenu d'une rubrique : chargement, enregistrement et suppression, avec confirmation à l'écran. */
export function useCollection<T>(name: string, query = "") {
  const toast = useToast();
  /** null : en cours de chargement. */
  const [items, setItems] = useState<T[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    try {
      const res = await adminFetch(`/api/admin/${name}${query}`);
      const data = await res.json();
      if (!res.ok) throw new Error();
      // Les rubriques à élément unique renvoient un objet, ou null.
      setItems(Array.isArray(data) ? data : data ? [data] : []);
      setLoadError("");
    } catch {
      setItems([]);
      setLoadError(OFFLINE);
    }
  }, [name, query]);

  useEffect(() => {
    void (async () => { await reload(); })();
  }, [reload]);

  /** Renvoie l'erreur à afficher dans le formulaire, ou null. */
  async function save(method: "POST" | "PUT", body: object, success: string) {
    setBusy(true);
    const error = await sendAdmin(name, method, body);
    if (!error) {
      await reload();
      toast(success);
    }
    setBusy(false);
    return error;
  }

  async function remove(body: object | undefined, success: string) {
    setBusy(true);
    const error = await sendAdmin(name, "DELETE", body);
    if (!error) await reload();
    toast(error ?? success, error ? "error" : "success");
    setBusy(false);
  }

  return { items, loadError, busy, reload, save, remove };
}
