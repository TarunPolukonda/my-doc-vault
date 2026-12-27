"use client";

import type { SessionUser } from "@/lib/auth-types";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export function AppHeader() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const json = (await res.json()) as { user: SessionUser };
          setUser(json.user);
        }
      } catch {
        /* ignore */
      }
    })();
  }, []);

  const onLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }, [router]);

  if (!user) return null;

  return (
    <div className="flex items-center justify-between gap-3 py-2 mb-4 text-sm">
      <div>
        <span className="text-vault-muted">Signed in as </span>
        <span className="font-semibold">{user.username}</span>
        {user.role === "admin" && (
          <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-vault-accent/20 text-vault-accent">
            admin
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onLogout}
        className="text-vault-muted underline text-xs"
      >
        Sign out
      </button>
    </div>
  );
}