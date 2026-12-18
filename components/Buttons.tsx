"use client";

import { useState, useTransition } from "react";
import { useFormStatus } from "react-dom";

export function Submit({ children, pending, className }: { children: React.ReactNode; pending?: string; className?: string }) {
  const { pending: busy } = useFormStatus();
  return (
    <button type="submit" disabled={busy} className={className}>
      {busy ? pending ?? "Enregistrement…" : children}
    </button>
  );
}

/** Bouton de suppression en deux clics. */
export function DeleteButton({ action }: { action: () => Promise<void> }) {
  const [armed, setArmed] = useState(false);
  const [busy, start] = useTransition();
  return (
    <button
      type="button"
      className={`del${armed ? " armed" : ""}`}
      disabled={busy}
      onClick={() => {
        if (!armed) {
          setArmed(true);
          setTimeout(() => setArmed(false), 3000);
          return;
        }
        start(() => action());
      }}
    >
      {busy ? "…" : armed ? "Confirmer" : "Suppr."}
    </button>
  );
}
