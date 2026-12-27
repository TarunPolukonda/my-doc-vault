"use client";

import { ShareButtons } from "@/components/ShareButtons";
import type { SessionUser } from "@/lib/auth-types";
import {
  DOC_VAULT_UPDATED_EVENT,
  formatBytes,
  isImageMime,
  isPdfMime,
  type DocumentRecord,
} from "@/lib/documents";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type Props = { id: string };

type Payload = {
  document: DocumentRecord;
  fileUrl: string;
  viewUrl: string;
};

export function DocumentViewer({ id }: Props) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [renaming, setRenaming] = useState(false);

  const loadDoc = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${id}`);
      const json = (await res.json()) as Payload & { error?: string };
      if (res.status === 403) {
        setError("You do not have access to this file.");
        return;
      }
      if (!res.ok) {
        setError(json.error || "Not found");
        return;
      }
      setData(json);
    } catch {
      setError("Could not load document");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    (async () => {
      const me = await fetch("/api/auth/me");
      if (me.ok) {
        const j = (await me.json()) as { user: SessionUser };
        setUser(j.user);
      }
    })();
    void loadDoc();
  }, [loadDoc]);

  const canManage =
    user &&
    data &&
    (user.role === "admin" || user.username === data.document.owner_username);

  const onDelete = useCallback(async () => {
    if (!confirm("Delete this file? This cannot be undone.")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        alert(json.error || "Could not delete");
        return;
      }
      window.dispatchEvent(new Event(DOC_VAULT_UPDATED_EVENT));
      router.push("/");
      router.refresh();
    } catch {
      alert("Network error");
    } finally {
      setDeleting(false);
    }
  }, [id, router]);

  const onRename = useCallback(async () => {
    if (!data) return;
    const next = prompt("New title", data.document.title);
    if (!next || !next.trim()) return;
    setRenaming(true);
    try {
      const res = await fetch(`/api/documents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: next.trim() }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        alert(json.error || "Could not rename");
        return;
      }
      await loadDoc();
      window.dispatchEvent(new Event(DOC_VAULT_UPDATED_EVENT));
    } finally {
      setRenaming(false);
    }
  }, [data, id, loadDoc]);

  if (loading) {
    return <p className="text-vault-muted">Loading…</p>;
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-red-400">{error ?? "Not found"}</p>
        <Link href="/" className="text-vault-accent text-sm">
          ← Home
        </Link>
      </div>
    );
  }

  const { document, fileUrl, viewUrl } = data;

  return (
    <div className="flex flex-col gap-4 w-full max-w-lg mx-auto">
      <Link href="/" className="text-sm text-vault-muted">
        ← All documents
      </Link>
      <header>
        <h1 className="text-xl font-bold">{document.title}</h1>
        <p className="text-sm text-vault-muted mt-1">
          {document.file_name} · {formatBytes(document.size_bytes)}
        </p>
        {user?.role === "admin" && (
          <p className="text-xs text-vault-muted mt-1">
            Owner: {document.owner_username}
          </p>
        )}
      </header>

      <div className="rounded-2xl overflow-hidden border border-vault-muted/20 bg-vault-surface min-h-[200px]">
        {isImageMime(document.mime_type) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fileUrl}
            alt={document.title}
            className="w-full h-auto max-h-[60dvh] object-contain bg-black/20"
          />
        )}
        {isPdfMime(document.mime_type) && (
          <iframe
            title={document.title}
            src={fileUrl}
            className="w-full h-[60dvh] bg-white"
          />
        )}
        {!isImageMime(document.mime_type) && !isPdfMime(document.mime_type) && (
          <div className="p-6 text-center text-sm text-vault-muted">
            <p>Preview not available for this file type.</p>
            <p className="mt-2">Use the download button below to save it.</p>
          </div>
        )}
      </div>

      <a
        href={`/api/documents/${document.id}/download`}
        className="w-full rounded-2xl bg-vault-surface border border-vault-muted/30 py-3.5 text-center font-semibold block"
      >
        Download file
      </a>

      <ShareButtons viewUrl={viewUrl} title={document.title} />

      {canManage && (
        <div className="flex flex-col gap-2 border-t border-vault-muted/20 pt-4">
          <button
            type="button"
            onClick={onRename}
            disabled={renaming}
            className="text-sm text-vault-accent text-left disabled:opacity-50"
          >
            {renaming ? "Saving…" : "Rename / edit title"}
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            className="text-sm text-red-400/90 text-left disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Delete file"}
          </button>
        </div>
      )}
    </div>
  );
}