export const DOCUMENTS_BUCKET = "documents";

/** Keep in sync with upload API */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const DOC_VAULT_UPDATED_EVENT = "doc-vault-updated";

export type DocumentRecord = {
  id: string;
  title: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  owner_username: string;
  created_at: string;
  updated_at: string;
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isImageMime(mime: string): boolean {
  return mime.startsWith("image/");
}

export function isPdfMime(mime: string): boolean {
  return mime === "application/pdf";
}

export function whatsAppShareUrl(link: string, title: string): string {
  const text = `Document: ${title}\n${link}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}