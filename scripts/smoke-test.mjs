/**
 * End-to-end checks against your Supabase + auth (run after npm install).
 *
 *   1. copy .env.example → .env.local and fill values
 *   2. npm install
 *   3. node scripts/smoke-test.mjs
 *
 * Optional: BASE_URL=http://localhost:3000 node scripts/smoke-test.mjs
 *   (also hits the running Next app HTTP APIs)
 */

import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { readFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnvLocal() {
  const path = resolve(root, ".env.local");
  if (!existsSync(path)) {
    console.error("Missing .env.local — copy from .env.example");
    process.exit(1);
  }
  const text = readFileSync(path, "utf8");
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const authSecret = process.env.AUTH_SECRET;
const baseUrl = process.env.BASE_URL?.replace(/\/$/, "");

const results = [];

function pass(name, detail = "") {
  results.push({ ok: true, name, detail });
  console.log(`  OK  ${name}${detail ? ` — ${detail}` : ""}`);
}

function fail(name, detail = "") {
  results.push({ ok: false, name, detail });
  console.log(` FAIL ${name}${detail ? ` — ${detail}` : ""}`);
}

console.log("\n=== My Doc Vault smoke test ===\n");

if (!url || !serviceKey) {
  fail("Env", "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required");
} else {
  pass("Env", "Supabase URL + service key present");
}

if (!authSecret || authSecret.length < 16) {
  fail("Env", "AUTH_SECRET must be at least 16 characters");
} else {
  pass("Env", "AUTH_SECRET present");
}

if (!url || !serviceKey) {
  printSummary();
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false },
});

const { data: users, error: usersErr } = await supabase
  .from("app_users")
  .select("username, role, password_hash")
  .order("username");

if (usersErr) {
  fail("app_users table", usersErr.message);
} else if (!users?.length) {
  fail("app_users table", "no rows — run seed-users.sql");
} else {
  pass("app_users table", `${users.length} user(s)`);
  for (const u of users) {
    if (!u.password_hash?.startsWith("$2")) {
      fail(`password_hash:${u.username}`, "not a bcrypt hash — use crypt() or reset-passwords-1234.sql");
    }
  }
}

const testUser = users?.find((u) => u.role === "admin") ?? users?.[0];
const testPassword = process.env.SMOKE_TEST_PASSWORD || "1234";

if (testUser) {
  const { data: rpcData, error: rpcErr } = await supabase.rpc("verify_app_user", {
    p_username: testUser.username,
    p_password: testPassword,
  });

  if (rpcErr) {
    fail(
      "verify_app_user RPC",
      `${rpcErr.message} — run supabase/verify-login-function.sql`,
    );
    const bcryptOk = await bcrypt.compare(testPassword, testUser.password_hash);
    if (bcryptOk) {
      pass("bcryptjs fallback", `works for ${testUser.username} (RPC still needed for crypt-only hashes)`);
    }
  } else if (rpcData?.username === testUser.username) {
    pass("verify_app_user RPC", `login OK for ${testUser.username} with password ${testPassword}`);
  } else {
    fail(
      "verify_app_user RPC",
      `wrong password for ${testUser.username} — run reset-passwords-1234.sql`,
    );
  }
}

const { data: docs, error: docsErr } = await supabase
  .from("documents")
  .select("id, owner_username")
  .limit(1);

if (docsErr) {
  fail("documents table", docsErr.message);
} else {
  pass("documents table", docs?.length ? "readable" : "empty (OK)");
}

if (baseUrl) {
  console.log("\n--- HTTP checks (" + baseUrl + ") ---\n");
  try {
    const namesRes = await fetch(`${baseUrl}/api/auth/usernames`);
    if (namesRes.ok) {
      const j = await namesRes.json();
      pass("/api/auth/usernames", `${j.users?.length ?? 0} users`);
    } else {
      fail("/api/auth/usernames", `status ${namesRes.status}`);
    }

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: testUser?.username ?? "admin", password: "wrong" }),
    });
    if (badLogin.status === 401) {
      pass("/api/auth/login", "rejects wrong password");
    } else {
      fail("/api/auth/login", `expected 401, got ${badLogin.status}`);
    }

    if (testUser) {
      const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: testUser.username, password: testPassword }),
      });
      const setCookie = goodLogin.headers.get("set-cookie");
      if (goodLogin.ok && setCookie?.includes("doc-vault-session")) {
        pass("/api/auth/login", `session cookie for ${testUser.username}`);
      } else {
        fail("/api/auth/login", `good password failed: ${goodLogin.status}`);
      }
    }
  } catch (e) {
    fail("HTTP", `Is 'npm run dev' running? ${e.message}`);
  }
} else {
  console.log("\n(Skipping HTTP checks — set BASE_URL=http://localhost:3000 to test login API)\n");
}

printSummary();

function printSummary() {
  const failed = results.filter((r) => !r.ok);
  console.log("\n=== Summary ===");
  console.log(`${results.length - failed.length} passed, ${failed.length} failed\n`);
  process.exit(failed.length ? 1 : 0);
}