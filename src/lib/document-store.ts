import type { SessionUser } from "@/lib/auth-types";
import { canAccessDocument } from "@/lib/auth-db";
import { DOCUMENTS_BUCKET, type DocumentRecord } from "@/lib/documents";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export async function fetchDocumentById(
  id: string,
): Promise<{ doc: DocumentRecord; fileUrl: string } | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data: doc, error } = await supabase
    .from("documents")
    .select("*")
    .eq("id", id)
    .maybeSingle<DocumentRecord>();

  if (error || !doc) return null;

  const {
    data: { publicUrl },
  } = supabase.storage.from(DOCUMENTS_BUCKET).getPublicUrl(doc.storage_path);

  return { doc, fileUrl: publicUrl };
}

export async function listDocumentsForSession(
  session: SessionUser,
): Promise<DocumentRecord[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  let query = supabase
    .from("documents")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (session.role !== "admin") {
    query = query.eq("owner_username", session.username);
  }

  const { data, error } = await query;
  if (error || !data) return [];
  return data as DocumentRecord[];
}

export async function deleteDocumentById(id: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return "Server not configured";

  const { data: doc, error } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle<Pick<DocumentRecord, "storage_path">>();

  if (error) return error.message;
  if (!doc) return "Not found";

  const { error: storageError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .remove([doc.storage_path]);

  if (storageError) return storageError.message;

  const { error: dbError } = await supabase.from("documents").delete().eq("id", id);

  if (dbError) return dbError.message;

  return null;
}

export async function updateDocumentTitle(
  id: string,
  title: string,
): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return "Server not configured";

  const { error } = await supabase
    .from("documents")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return error.message;
  return null;
}

export function assertDocumentAccess(
  session: SessionUser,
  doc: DocumentRecord,
): boolean {
  return canAccessDocument(session, doc.owner_username);
}