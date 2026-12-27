import { requireSession } from "@/lib/api-auth";
import {
  assertDocumentAccess,
  fetchDocumentById,
} from "@/lib/document-store";
import { DOCUMENTS_BUCKET } from "@/lib/documents";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type Params = { params: Promise<{ id: string }> };

function contentDisposition(fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7E]/g, "_");
  const encoded = encodeURIComponent(fileName);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

export async function GET(_request: Request, { params }: Params) {
  const { session, error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const result = await fetchDocumentById(id);
  if (!result) {
    return new Response("Not found", { status: 404 });
  }
  if (!assertDocumentAccess(session, result.doc)) {
    return new Response("Forbidden", { status: 403 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return new Response("Server not configured", { status: 503 });
  }

  const doc = result.doc;
  const { data: blob, error: downloadError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .download(doc.storage_path);

  if (downloadError || !blob) {
    return new Response(downloadError?.message ?? "Download failed", {
      status: 500,
    });
  }

  return new Response(blob, {
    headers: {
      "Content-Type": doc.mime_type || "application/octet-stream",
      "Content-Disposition": contentDisposition(doc.file_name),
      "Cache-Control": "private, max-age=3600",
    },
  });
}