"use client";

import type { UserRole } from "@/lib/auth-types";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

type LoginUser = { username: string; role: UserRole };

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";

  const [users, setUsers] = useState<LoginUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [configHint, setConfigHint] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/usernames");
        const json = (await res.json()) as {
          users?: LoginUser[];
          error?: string;
        };
        if (json.users?.length) {
          setUsers(json.users);
          setUsername(json.users[0].username);
        } else if (json.error) {
          setConfigHint(json.error);
        }
      } catch {
        setConfigHint("Could not load users from database.");
      } finally {
        setUsersLoading(false);
      }
    })();
  }, []);

  const onSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username.trim(), password }),
        });
        const json = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(json.error || "Login failed");
          return;
        }
        router.replace(next);
        router.refresh();
      } catch {
        setError("Network error");
      } finally {
        setBusy(false);
      }
    },
    [next, password, router, username],
  );

  const useDropdown = users.length > 0 && users.length <= 25;

  return (
    <main className="min-h-[100dvh] px-4 flex flex-col justify-center max-w-sm mx-auto">
      <header className="mb-8 text-center">
        <p className="text-vault-accent text-sm font-medium tracking-wide">
          MY DOC VAULT
        </p>
        <h1 className="text-2xl font-bold mt-2">Sign in</h1>
        <p className="text-vault-muted text-sm mt-2">
          Usernames come from your Supabase{" "}
          <code className="text-vault-text">app_users</code> table. If you
          changed names in SQL, they appear here automatically.
        </p>
      </header>

      {configHint && (
        <p className="text-sm text-amber-400/90 mb-4 text-center">{configHint}</p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="text-sm text-vault-muted">Username</span>
          {usersLoading ? (
            <div className="rounded-xl bg-vault-surface border border-vault-muted/30 px-4 py-3 text-sm text-vault-muted">
              Loading users…
            </div>
          ) : useDropdown ? (
            <select
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="rounded-xl bg-vault-surface border border-vault-muted/30 px-4 py-3 text-base outline-none focus:border-vault-accent"
              disabled={busy}
            >
              {users.map((u) => (
                <option key={u.username} value={u.username}>
                  {u.role === "admin" ? `${u.username} (admin)` : u.username}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder="Your username from app_users"
              className="rounded-xl bg-vault-surface border border-vault-muted/30 px-4 py-3 text-base outline-none focus:border-vault-accent"
              disabled={busy}
              required
            />
          )}
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm text-vault-muted">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter password"
            className="rounded-xl bg-vault-surface border border-vault-muted/30 px-4 py-3 text-base outline-none focus:border-vault-accent"
            disabled={busy}
            required
          />
        </label>

        {error && (
          <div className="text-sm text-red-400 space-y-1" role="alert">
            <p>{error}</p>
            <p className="text-vault-muted text-xs">
              After changing users in SQL, run{" "}
              <strong className="text-vault-text">verify-login-function.sql</strong>{" "}
              and reset hashes with{" "}
              <strong className="text-vault-text">reset-passwords-1234.sql</strong>{" "}
              (see README).
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={busy || !username.trim()}
          className="rounded-2xl bg-vault-accent text-vault-bg font-semibold py-3.5 disabled:opacity-50"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="text-center py-20 text-vault-muted">Loading…</p>}>
      <LoginForm />
    </Suspense>
  );
}