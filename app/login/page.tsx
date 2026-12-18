"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";

export default function Login() {
  const [state, action, pending] = useActionState(login, {});
  return (
    <div className="login">
      <div className="card">
        <h1 style={{ fontSize: 30, marginBottom: 6 }}>Mon suivi forme</h1>
        <p className="muted" style={{ marginTop: 0 }}>Entre ton mot de passe pour ouvrir ton tableau de bord.</p>
        <form action={action} style={{ display: "grid", gap: 12 }}>
          <label>Mot de passe<input type="password" name="password" autoComplete="current-password" required autoFocus /></label>
          <button type="submit" disabled={pending}>{pending ? "Connexion…" : "Entrer"}</button>
          {state?.error ? <p className="ko small" style={{ margin: 0 }}>{state.error}</p> : null}
        </form>
      </div>
    </div>
  );
}
