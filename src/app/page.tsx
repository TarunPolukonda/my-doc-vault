import { AppHeader } from "@/components/AppHeader";
import { HomeShell } from "@/components/HomeShell";

export default function HomePage() {
  return (
    <main className="min-h-[100dvh] px-4 pb-8 max-w-lg mx-auto">
      <header className="py-6 mb-2">
        <p className="text-vault-accent text-sm font-medium tracking-wide">
          MY DOC VAULT
        </p>
        <h1 className="text-2xl font-bold mt-1">Your documents, anywhere</h1>
        <p className="text-vault-muted text-sm mt-2 leading-relaxed">
          Sign in, upload from your phone, and share links on WhatsApp. Each user
          sees only their files; <strong className="text-vault-text">admin</strong>{" "}
          manages everything.
        </p>
      </header>

      <AppHeader />
      <HomeShell />

      <footer className="mt-12 text-xs text-vault-muted leading-relaxed">
        Tip: Add to home screen from the browser menu for quick access like an app.
      </footer>
    </main>
  );
}