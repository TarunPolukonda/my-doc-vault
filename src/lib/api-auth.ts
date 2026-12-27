import { getSession } from "@/lib/session";
import { NextResponse } from "next/server";

export async function requireSession() {
  const session = await getSession();
  if (!session) {
    return {
      session: null as never,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, error: null };
}