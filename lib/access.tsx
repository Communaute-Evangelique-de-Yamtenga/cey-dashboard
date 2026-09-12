"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { adminFetch } from "@/lib/api";
import {
  normalizeRole,
  permissionsFor,
  setCurrentRole,
  type AdminRole,
} from "@/lib/roles";

type AccessValue = ReturnType<typeof permissionsFor> & {
  ready: boolean;
  email: string;
};

const AccessContext = createContext<AccessValue>({
  ...permissionsFor("lecteur"),
  ready: false,
  email: "",
});

export function AccessProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<AdminRole>("lecteur");
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        const userEmail = user?.email ?? "";
        setEmail(userEmail);

        if (!userEmail) {
          setCurrentRole("lecteur");
          setReady(true);
          return;
        }

        const res = await adminFetch("/api/admin/utilisateurs");
        const data = await res.json();
        const users = Array.isArray(data) ? data : [];
        const me = users.find((u: { email?: string }) => u.email === userEmail);
        const resolved = me?.role ? normalizeRole(me.role) : "lecteur";
        setRole(resolved);
        setCurrentRole(resolved);
      } catch {
        setRole("lecteur");
        setCurrentRole("lecteur");
      } finally {
        setReady(true);
      }
    }
    load();
  }, []);

  const value = useMemo(
    () => ({ ...permissionsFor(role), ready, email }),
    [role, ready, email]
  );

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export function useAccess() {
  return useContext(AccessContext);
}
