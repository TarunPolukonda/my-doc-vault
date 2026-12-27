import { DocumentViewer } from "@/components/DocumentViewer";
import type { Metadata } from "next";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Protected document",
    description: "Sign in to My Doc Vault to view this file.",
    robots: { index: false, follow: false },
    openGraph: {
      title: "Protected document",
      description: "Sign in required — open the link and log in.",
      type: "website",
    },
  };
}

export default async function DocumentPage({ params }: Props) {
  const { id } = await params;
  return (
    <main className="min-h-[100dvh] px-4 py-6">
      <DocumentViewer id={id} />
    </main>
  );
}