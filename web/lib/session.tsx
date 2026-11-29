"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "./api";
import type { Me, Role } from "./types";

interface SessionCtx {
  me: Me;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<SessionCtx | null>(null);

export function useSession(): SessionCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSession outside SessionProvider");
  return c;
}

const HOME: Record<Role, string> = { adolescent: "/beranda", counsellor: "/staff", pkpr: "/staff", admin: "/admin" };
export const homeFor = (role: Role) => HOME[role];

/** Loads /me; redirects to sign-in if missing, or to the role's home if the role does not match.
 *  This is UX only — the API enforces every permission server-side. */
export function SessionProvider({ roles, children }: { roles: Role[]; children: (me: Me) => ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const m = await api.me();
      if (!roles.includes(m.role)) {
        router.replace(HOME[m.role]);
        return;
      }
      setMe(m);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) router.replace("/masuk");
      else setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setMe(null); // clear app-managed sensitive state
      router.replace("/");
    }
  }, [router]);

  if (error)
    return (
      <div className="mx-auto max-w-md p-6 text-sm text-ink-700" role="alert">
        {error}
      </div>
    );
  if (!me)
    return (
      <div className="sapa-splash" role="status"><Image src="/brand/sapa-full.png" alt="SAPA Remaja" width={894} height={334} priority className="sapa-splash-logo h-auto w-[min(72vw,320px)]"/><span className="sr-only">Menyiapkan ruangmu…</span></div>
    );
  return <Ctx.Provider value={{ me, refresh, logout }}>{children(me)}</Ctx.Provider>;
}
