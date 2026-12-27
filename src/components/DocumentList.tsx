"use client";

import {
  DOC_VAULT_UPDATED_EVENT,
  formatBytes,
  type DocumentRecord,
} from "@/lib/documents";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export function DocumentList({ isAdmin }: { isAdmin?: boolean }) {
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/documents");
      const json = (await res.json()) as {
        documents?: DocumentRecord[];
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Could not load files");
        setDocs([]);
        return;
      }
      setDocs(json.documents ?? []);
    } catch {
      setError("Could not load files");
      setDocs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onUpdate = () => void refresh();
    window.addEventListener(DOC_VAULT_UPDATED_EVENT, onUpdate);
    return () => window.removeEventListener(DOC_VAULT_UPDATED_EVENT, onUpdate);
  }, [refresh]);

  if (loading) {
    return <p className="text-sm text-vault-muted">Loading your files…</p>;
  }

  if (error) {
    return <p className="text-sm text-vault-muted">{error}</p>;
  }

  if (docs.length === 0) {
    return (
      <p className="text-sm text-vault-muted">
        {isAdmin
          ? "No files from any user yet."
          : "You have not uploaded any files yet."}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2 w-full">
      {docs.map((doc) => (
        <li key={doc.id}>
          <Link
            href={`/d/${doc.id}`}
            className="flex flex-col gap-0.5 rounded-xl bg-vault-surface border border-vault-muted/20 px-4 py-3 active:bg-vault-surface/80"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium truncate">{doc.title}</span>
              <span className="text-xs text-vault-muted shrink-0">
                {formatBytes(doc.size_bytes)}
              </span>
            </div>
            {isAdmin && (
              <span className="text-xs text-vault-muted">Owner: {doc.owner_username}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}