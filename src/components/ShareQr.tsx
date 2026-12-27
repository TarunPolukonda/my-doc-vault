"use client";

import { useState } from "react";

type Props = { viewUrl: string };

/** QR via public API — encodes only your view URL */
export function ShareQr({ viewUrl }: Props) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl border border-dashed border-vault-muted/40 py-2.5 text-sm text-vault-muted"
      >
        Show QR code (scan to open link)
      </button>
    );
  }

  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(viewUrl)}`;

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-vault-surface border border-vault-muted/20 p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrSrc}
        alt="QR code for document link"
        width={220}
        height={220}
        className="rounded-lg bg-white p-2"
      />
      <p className="text-xs text-vault-muted text-center max-w-[240px]">
        Scan with another phone camera to open this document.
      </p>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-xs text-vault-muted underline"
      >
        Hide QR
      </button>
    </div>
  );
}