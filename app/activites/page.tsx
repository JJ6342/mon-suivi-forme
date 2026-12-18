import Shell from "@/components/Shell";
import { DeleteButton, Submit } from "@/components/Buttons";
import { addActivity, deleteActivity } from "@/app/actions";
import { activitiesBetween, goals, minutes, recentActivities } from "@/lib/data";
import { addDays, mondayOf, short, todayKey } from "@/lib/dates";
import { nf, sum, typeLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

const SOURCE: Record<string, string> = { garmin: "Garmin", strava: "Strava", manuel: "Manuel" };

export default async function Activites() {
  const today = todayKey();
  const firstMonday = addDays(mondayOf(today), -7 * 11);
  const [g, inRange, rows] = await Promise.all([goals(), activitiesBetween(firstMonday, today), recentActivities(100)]);

  const weeks = Array.from({ length: 12 }, (_, i) => {
    const s = addDays(firstMonday, i * 7);
    const e = addDays(s, 6);
    const list = inRange.filter((a) => a.day >= s && a.day <= e);
    return { s, min: sum(list, minutes), km: sum(list, (a) => (a.distance_m ?? 0) / 1000), n: list.length };
  });
  const mx = Math.max(g.minutes, ...weeks.map((w) => w.min), 1);

  return (
    <Shell>
      <h2>Activités</h2>
      <p className="muted" style={{ marginTop: 0 }}>Garmin et Strava, sans doublons, plus tes séances ajoutées à la main.</p>
      <div className="grid g2">
        <div className="card">
          <h3>Minutes par semaine</h3>
          {weeks.map((w) => (
            <div className="hrow" key={w.s}>
              <span className="muted">Sem. {short(w.s)}</span>
              <div className="bar"><i style={{ width: `${(w.min / mx) * 100}%`, background: "var(--move)", opacity: w.min >= g.minutes ? 1 : 0.55 }} /></div>
              <span className="v">{Math.round(w.min)} min</span>
            </div>
          ))}
          <p className="small muted">Barres pleines : objectif de {nf(g.minutes)} min atteint.</p>
        </div>
        <div className="card">
          <h3>Ajouter une séance</h3>
          <form className="row" action={addActivity}>
            <label>Type
              <select name="type" defaultValue="Course">
                {["Course", "Vélo", "Natation", "Marche", "Renforcement", "Yoga", "Autre"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label>Date<input type="date" name="day" defaultValue={today} required /></label>
            <label>Durée (min)<input type="number" name="minutes" min={1} required inputMode="numeric" /></label>
            <label>Distance (km)<input type="number" name="km" min={0} step="0.01" inputMode="decimal" /></label>
            <label>FC moy.<input type="number" name="hr" min={30} max={230} inputMode="numeric" /></label>
            <label className="full">Nom (facultatif)<input name="name" maxLength={120} /></label>
            <Submit>Ajouter</Submit>
          </form>
        </div>
      </div>

      <div className="card mt">
        <h3>Historique</h3>
        {rows.length ? (
          <div className="scroll">
            <table className="stack">
              <thead><tr><th>Date</th><th>Type</th><th>Nom</th><th className="n">Durée</th><th className="n">Distance</th><th className="n">FC moy.</th><th className="n">D+</th><th>Source</th><th></th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td data-l="Date">{short(a.day)}</td>
                    <td data-l="Type"><span className="tag">{typeLabel(a.type)}</span></td>
                    <td data-l="Nom">{a.name}</td>
                    <td data-l="Durée" className="n">{Math.round(minutes(a))} min</td>
                    <td data-l="Distance" className="n">{a.distance_m ? `${nf(a.distance_m / 1000, 2)} km` : ""}</td>
                    <td data-l="FC moy." className="n">{a.avg_hr ? Math.round(a.avg_hr) : ""}</td>
                    <td data-l="D+" className="n">{a.elevation_m ? `${Math.round(a.elevation_m)} m` : ""}</td>
                    <td data-l="Source">{SOURCE[a.source] ?? a.source}</td>
                    <td><DeleteButton action={deleteActivity.bind(null, a.id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty">Aucune activité pour l'instant. Lance une synchro dans Réglages.</div>}
      </div>
    </Shell>
  );
}
