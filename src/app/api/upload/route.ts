import { requireSession } from "@/lib/api-auth";
import {
  DOCUMENTS_BUCKET,
  MAX_UPLOAD_BYTES,
  type DocumentRecord,
} from "@/lib/documents";
import { getPublicSiteUrl, getSupabaseAdmin } from "@/lib/supabase-admin";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { session, error } = await requireSession();
  if (error) return error;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Server not configured. Set Supabase env variables (see README)." },
      { status: 503 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  const titleRaw = formData.get("title");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `File too large (max ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB)` },
      { status: 400 },
    );
  }

  const title =
    typeof titleRaw === "string" && titleRaw.trim().length > 0
      ? titleRaw.trim().slice(0, 200)
      : file.name;

  const id = crypto.randomUUID();
  const safeName = file.name.replace(/[^\w.\-() ]+/g, "_").slice(0, 180);
  const storagePath = `${id}/${safeName}`;

  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: uploadError.message || "Upload failed" },
      { status: 500 },
    );
  }

  const { data: row, error: dbError } = await supabase
    .from("documents")
    .insert({
      id,
      title,
      file_name: safeName,
      mime_type: file.type || "application/octet-stream",
      size_bytes: file.size,
      storage_path: storagePath,
      owner_username: session.username,
    })
    .select()
    .single<DocumentRecord>();

  if (dbError || !row) {
    await supabase.storage.from(DOCUMENTS_BUCKET).remove([storagePath]);
    return NextResponse.json(
      { error: dbError?.message || "Could not save document record" },
      { status: 500 },
    );
  }

  const siteUrl = getPublicSiteUrl(request);
  const viewUrl = `${siteUrl}/d/${row.id}`;

  return NextResponse.json({
    document: row,
    viewUrl,
    whatsAppUrl: `https://wa.me/?text=${encodeURIComponent(`Document: ${title}\n${viewUrl}`)}`,
  });
}