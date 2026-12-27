"use client";

import { ShareButtons } from "@/components/ShareButtons";
import {
  DOC_VAULT_UPDATED_EVENT,
  formatBytes,
  MAX_UPLOAD_BYTES,
  type DocumentRecord,
} from "@/lib/documents";
import { uploadWithProgress } from "@/lib/upload-xhr";
import { useCallback, useRef, useState } from "react";

type UploadResult = {
  document: DocumentRecord;
  viewUrl: string;
  whatsAppUrl: string;
};

export function UploadForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const file = inputRef.current?.files?.[0];
      if (!file) {
        setError("Choose a file first");
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setError(`File is too large (max ${formatBytes(MAX_UPLOAD_BYTES)})`);
        return;
      }
      setBusy(true);
      setProgress(0);
      setError(null);
      setResult(null);

      const body = new FormData();
      body.append("file", file);
      if (title.trim()) body.append("title", title.trim());

      try {
        const { ok, json } = await uploadWithProgress(body, setProgress);
        if (!ok) {
          setError((json as { error?: string }).error || "Upload failed");
          return;
        }
        window.dispatchEvent(new Event(DOC_VAULT_UPDATED_EVENT));
        setResult(json as UploadResult);
        setTitle("");
        if (inputRef.current) inputRef.current.value = "";
      } catch {
        setError("Network error. Check your connection.");
      } finally {
        setBusy(false);
        setProgress(0);
      }
    },
    [title],
  );

  if (result) {
    return (
      <div className="w-full flex flex-col gap-4">
        <div className="rounded-2xl bg-vault-surface border border-vault-accent/30 p-4">
          <p className="text-sm text-vault-muted">Uploaded</p>
          <p className="font-semibold text-lg mt-1">{result.document.title}</p>
        </div>
        <ShareButtons viewUrl={result.viewUrl} title={result.document.title} />
        <a
          href={`/d/${result.document.id}`}
          className="text-center text-sm text-vault-accent font-medium"
        >
          Open document page →
        </a>
        <button
          type="button"
          className="text-sm text-vault-muted underline"
          onClick={() => setResult(null)}
        >
          Upload another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="w-full flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-sm text-vault-muted">Title (optional)</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Passport scan"
          className="rounded-xl bg-vault-surface border border-vault-muted/30 px-4 py-3 text-base outline-none focus:border-vault-accent"
          maxLength={200}
          disabled={busy}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-sm text-vault-muted">File</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
          className="text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-vault-accent file:px-4 file:py-2 file:font-semibold file:text-vault-bg disabled:opacity-50"
          disabled={busy}
        />
        <span className="text-xs text-vault-muted">
          PDF, photos, Office docs — max {formatBytes(MAX_UPLOAD_BYTES)}
        </span>
      </label>

      {busy && progress > 0 && (
        <div className="w-full">
          <div className="h-2 rounded-full bg-vault-surface overflow-hidden">
            <div
              className="h-full bg-vault-accent transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-vault-muted mt-1 text-center">{progress}%</p>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-2xl bg-vault-accent text-vault-bg font-semibold py-3.5 disabled:opacity-50"
      >
        {busy ? (progress > 0 ? `Uploading… ${progress}%` : "Starting…") : "Upload document"}
      </button>
    </form>
  );
}