import { requireSession } from "@/lib/api-auth";
import { listDocumentsForSession } from "@/lib/document-store";

export async function GET() {
  const { session, error } = await requireSession();
  if (error) return error;

  const documents = await listDocumentsForSession(session);
  return Response.json({ documents });
}