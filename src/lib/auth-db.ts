import type { SessionUser, UserRole } from "@/lib/auth-types";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import bcrypt from "bcryptjs";

type DbUser = {
  username: string;
  password_hash: string;
  role: UserRole;
};

function parseRpcUser(data: unknown): SessionUser | null {
  if (!data || typeof data !== "object") return null;
  const o = data as { username?: string; role?: string };
  if (typeof o.username !== "string") return null;
  if (o.role !== "user" && o.role !== "admin") return null;
  return { username: o.username, role: o.role };
}

/** Verify with PostgreSQL crypt() — matches hashes from crypt('...', gen_salt('bf')). */
async function verifyWithPgCrypt(
  username: string,
  password: string,
): Promise<SessionUser | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase.rpc("verify_app_user", {
    p_username: username,
    p_password: password,
  });

  if (error) {
    // Function missing — fall through to bcrypt
    if (!error.message?.includes("verify_app_user")) {
      console.error("verify_app_user:", error.message);
    }
    return null;
  }

  return parseRpcUser(data);
}

/** Fallback for password_hash values created with scripts/hash-password.mjs (bcryptjs). */
async function verifyWithBcrypt(
  username: string,
  password: string,
): Promise<SessionUser | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("app_users")
    .select("username, password_hash, role")
    .eq("username", username)
    .maybeSingle<DbUser>();

  if (error || !data) return null;
  if (!data.password_hash.startsWith("$2")) return null;

  const ok = await bcrypt.compare(password, data.password_hash);
  if (!ok) return null;

  return { username: data.username, role: data.role };
}

export async function authenticateUser(
  username: string,
  password: string,
): Promise<SessionUser | null> {
  const trimmed = username.trim();
  if (!trimmed || !password) return null;

  const pg = await verifyWithPgCrypt(trimmed, password);
  if (pg) return pg;

  return verifyWithBcrypt(trimmed, password);
}

export function canAccessDocument(
  session: SessionUser,
  ownerUsername: string,
): boolean {
  return session.role === "admin" || session.username === ownerUsername;
}

export async function listLoginUsers(): Promise<
  { username: string; role: UserRole }[]
> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("app_users")
    .select("username, role")
    .order("username", { ascending: true });

  if (error || !data) return [];
  return data as { username: string; role: UserRole }[];
}