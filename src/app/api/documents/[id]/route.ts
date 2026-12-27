import { requireSession } from "@/lib/api-auth";
import {
  assertDocumentAccess,
  deleteDocumentById,
  fetchDocumentById,
  updateDocumentTitle,
} from "@/lib/document-store";
import { getPublicSiteUrl } from "@/lib/supabase-admin";
import { NextResponse } from "next/server";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const { session, error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const result = await fetchDocumentById(id);

  if (!result) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (!assertDocumentAccess(session, result.doc)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const siteUrl = getPublicSiteUrl(request);
  const viewUrl = `${siteUrl}/d/${result.doc.id}`;

  return NextResponse.json({
    document: result.doc,
    fileUrl: result.fileUrl,
    viewUrl,
  });
}

export async function PATCH(request: Request, { params }: Params) {
  const { session, error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const result = await fetchDocumentById(id);
  if (!result) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!assertDocumentAccess(session, result.doc)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { title?: string };
  try {
    body = (await request.json()) as { title?: string };
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const title = body.title?.trim();
  if (!title || title.length > 200) {
    return NextResponse.json({ error: "Invalid title" }, { status: 400 });
  }

  const err = await updateDocumentTitle(id, title);
  if (err) {
    return NextResponse.json({ error: err }, { status: 500 });
  }

  return NextResponse.json({ ok: true, title });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { session, error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const result = await fetchDocumentById(id);
  if (!result) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!assertDocumentAccess(session, result.doc)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const err = await deleteDocumentById(id);
  if (err === "Not found") {
    return NextResponse.json({ error: err }, { status: 404 });
  }
  if (err === "Server not configured") {
    return NextResponse.json({ error: err }, { status: 503 });
  }
  if (err) {
    return NextResponse.json({ error: err }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}