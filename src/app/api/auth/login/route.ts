import { authenticateUser } from "@/lib/auth-db";
import { sessionCookieOptions, signSession } from "@/lib/session";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let body: { username?: string; password?: string };
  try {
    body = (await request.json()) as { username?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const username = body.username?.trim();
  const password = body.password ?? "";

  if (!username || !password) {
    return NextResponse.json(
      { error: "Username and password required" },
      { status: 400 },
    );
  }

  const user = await authenticateUser(username, password);
  if (!user) {
    return NextResponse.json({ error: "Invalid username or password" }, {
      status: 401,
    });
  }

  const token = await signSession(user);
  if (!token) {
    return NextResponse.json(
      { error: "Server auth not configured (AUTH_SECRET)" },
      { status: 503 },
    );
  }

  const res = NextResponse.json({ ok: true, user });
  res.cookies.set(sessionCookieOptions(token));
  return res;
}