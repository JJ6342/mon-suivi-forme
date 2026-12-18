import Shell from "@/components/Shell";
import { Submit } from "@/components/Buttons";
import { disconnectStrava, logout, saveGoals, syncNow } from "@/app/actions";
import { goals } from "@/lib/data";
import { getSetting } from "@/lib/supabase";
import { garminConfigured } from "@/lib/garmin";
import { stravaConfigured, type StravaTokens } from "@/lib/strava";
import type { PartLog, SyncLog } from "@/lib/sync";
import { addDays, todayKey } from "@/lib/dates";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const STRAVA_MSG: Record<string, [string, boolean]> = {
  ok: ["Strava est connecté, et les 30 derniers jours ont été importés.", false],
  refuse: ["Tu as refusé l'accès sur Strava. Rien n'a été connecté.", true],
  scope: ["Coche l'accès aux activités sur la page Strava, sinon l'appli ne peut rien lire.", true],
  erreur: ["La connexion à Strava a échoué. Vérifie STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET et le domaine de rappel.", true],
  config: ["Ajoute STRAVA_CLIENT_ID et STRAVA_CLIENT_SECRET dans Vercel, puis redéploie.", true],
};

const PART: Record<string, string> = { activites: "Activités", quotidien: "Résumés quotidiens", sommeil: "Sommeil et VFC" };

function Part({ label, p }: { label: string; p: PartLog }) {
  return (
    <li>
      {label} : {p.ok ? <span className="ok">OK</span> : <span className="ko">erreur</span>}
      {p.count != null ? ` · ${p.count} élément(s)` : ""}
      {p.skipped ? ` · ${p.skipped} doublon(s) Garmin ignoré(s)` : ""}
      {p.error ? <div className="small muted">{p.error}</div> : null}
    </li>
  );
}

export default async function Reglages({ searchParams }: { searchParams: Promise<{ strava?: string }> }) {
  const sp = await searchParams;
  const [g, strava, last] = await Promise.all([goals(), getSetting<StravaTokens>("strava"), getSetting<SyncLog>("last_sync")]);
  const msg = sp.strava ? STRAVA_MSG[sp.strava] : null;
  const yesterday = addDays(todayKey(), -1);

  return (
    <Shell>
      <h2>Réglages</h2>
      <div className="grid g2">
        <div className="card">
          <div className="conn">
            <div>
              <h3 style={{ marginBottom: 4 }}>Garmin</h3>
              <div className="small">{garminConfigured() ? <span className="ok">Clé API configurée</span> : <span className="ko">Pas de clé API</span>}</div>
            </div>
          </div>
          <p className="small muted">
            Activités, sommeil (phases et score), VFC, FC au repos, pas et calories dépensées, via l'API personnelle officielle de Garmin.
            {garminConfigured() ? "" : " Ajoute GARMIN_API_KEY dans les variables d'environnement Vercel, puis redéploie."}
          </p>
          {garminConfigured() ? (
            <p className="small muted" style={{ marginBottom: 0 }}>
              Réponse brute de Garmin, pour le dépannage :{" "}
              <a href={`/api/diagnostic?type=sleep&date=${yesterday}`} target="_blank">sommeil</a> ·{" "}
              <a href={`/api/diagnostic?type=hrv&date=${yesterday}`} target="_blank">VFC</a> ·{" "}
              <a href={`/api/diagnostic?type=dailies&date=${yesterday}`} target="_blank">quotidien</a> ·{" "}
              <a href={`/api/diagnostic?type=activities&date=${yesterday}`} target="_blank">activités</a>
            </p>
          ) : null}
        </div>

        <div className="card">
          <div className="conn">
            <div>
              <h3 style={{ marginBottom: 4 }}>Strava</h3>
              <div className="small">{strava ? <span className="ok">Connecté{strava.athlete ? ` : ${strava.athlete}` : ""}</span> : <span className="ko">Non connecté</span>}</div>
            </div>
            {strava ? (
              <form action={disconnectStrava}><Submit className="ghost" pending="…">Déconnecter</Submit></form>
            ) : (
              <a className="btn" href="/api/strava/connect">Connecter Strava</a>
            )}
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>
            {stravaConfigured() ? "" : "Ajoute STRAVA_CLIENT_ID et STRAVA_CLIENT_SECRET dans Vercel. "}
            Les séances déjà venues de Garmin sont ignorées pour éviter les doublons.
          </p>
          {msg ? <div className={`note${msg[1] ? " bad" : ""}`}>{msg[0]}</div> : null}
        </div>

        <div className="card">
          <h3>Synchronisation</h3>
          <p className="small muted" style={{ marginTop: 0 }}>Automatique chaque matin vers 6 h 30. Tu peux aussi la lancer maintenant.</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <form action={syncNow}><input type="hidden" name="days" value="3" /><Submit pending="Synchro en cours…">Synchroniser (3 jours)</Submit></form>
            <form action={syncNow}><input type="hidden" name="days" value="30" /><Submit className="ghost" pending="Import en cours (jusqu'à 1 min)…">Importer 30 jours</Submit></form>
          </div>
          {last ? (
            <div className="note">
              Dernière synchro : {new Date(last.at).toLocaleString("fr-FR", { timeZone: process.env.APP_TIMEZONE || "Europe/Paris" })} ({last.days} j)
              <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
                {last.garmin ? Object.entries(last.garmin).map(([k, p]) => <Part key={k} label={`Garmin · ${PART[k] ?? k}`} p={p} />) : <li>Garmin : non configuré</li>}
                {last.strava ? <Part label="Strava" p={last.strava} /> : <li>Strava : non connecté</li>}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="card">
          <h3>Mes objectifs</h3>
          <form className="row" action={saveGoals}>
            <label>Sport / semaine (min)<input type="number" name="minutes" min={0} defaultValue={g.minutes} inputMode="numeric" /></label>
            <label>Calories / jour<input type="number" name="kcal" min={0} defaultValue={g.kcal} inputMode="numeric" /></label>
            <label>Protéines / jour (g)<input type="number" name="protein" min={0} defaultValue={g.protein} inputMode="numeric" /></label>
            <label>Sommeil / nuit (h)<input type="number" name="sleepHours" min={0} max={14} step="0.25" defaultValue={g.sleepHours} inputMode="decimal" /></label>
            <label>Pas / jour<input type="number" name="steps" min={0} step={500} defaultValue={g.steps} inputMode="numeric" /></label>
            <Submit>Enregistrer</Submit>
          </form>
        </div>
      </div>
      <form action={logout} className="mt"><Submit className="ghost" pending="…">Se déconnecter</Submit></form>
    </Shell>
  );
}
