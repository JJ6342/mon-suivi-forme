"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="login">
      <div className="card">
        <h1 style={{ fontSize: 26, marginBottom: 8 }}>Quelque chose coince</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          L'appli n'a pas pu lire tes données. Le plus souvent : les variables SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY
          sont fausses, ou le fichier schema.sql n'a pas été exécuté dans Supabase.
        </p>
        {error.digest ? <p className="small muted">Code : {error.digest} (visible dans les logs Vercel)</p> : null}
        <button onClick={() => reset()}>Réessayer</button>
      </div>
    </div>
  );
}
