import { listLoginUsers } from "@/lib/auth-db";
import { NextResponse } from "next/server";

/** Public list of usernames for the login screen (from database, not hardcoded). */
export async function GET() {
  const users = await listLoginUsers();
  if (users.length === 0) {
    return NextResponse.json(
      {
        error:
          "No users in app_users table. Run seed-users.sql in Supabase.",
        users: [],
      },
      { status: 503 },
    );
  }
  return NextResponse.json({ users });
}