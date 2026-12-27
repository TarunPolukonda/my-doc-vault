"use client";

import { DocumentList } from "@/components/DocumentList";
import { UploadForm } from "@/components/UploadForm";
import type { SessionUser } from "@/lib/auth-types";
import { useEffect, useState } from "react";

export function HomeShell() {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const json = (await res.json()) as { user: SessionUser };
        setUser(json.user);
      }
    })();
  }, []);

  const isAdmin = user?.role === "admin";

  return (
    <>
      <section className="mb-10">
        <UploadForm />
      </section>

      <section>
        <h2 className="text-sm font-semibold text-vault-muted uppercase tracking-wider mb-3">
          {isAdmin ? "All files" : "My files"}
        </h2>
        <DocumentList isAdmin={isAdmin} />
      </section>
    </>
  );
}