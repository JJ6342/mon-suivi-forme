import Shell from "@/components/Shell";
import { DeleteButton, Submit } from "@/components/Buttons";
import { deleteSleep, saveSleep } from "@/app/actions";
import { goals, recentSleep } from "@/lib/data";
import { lastDays, short, todayKey } from "@/lib/dates";
import { avg, hm, nf } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Sommeil() {
  const today = todayKey();
  const [g, rows] = await Promise.all([goals(), recentSleep(60)]);
  const week = rows.filter((s) => lastDays(7).includes(s.day));
  const durAvg = avg(week, (s) => s.duration_min);
  const stats: [string, string][] = [
    ["Durée", hm(durAvg)],
    ["Score Garmin", nf(avg(week, (s) => s.score))],
    ["Qualité ressentie", week.some((s) => s.quality) ? `${nf(avg(week, (s) => s.quality), 1)} / 5` : "–"],
    ["FC repos", avg(week, (s) => s.rhr) ? `${nf(avg(week, (s) => s.rhr))} bpm` : "–"],
    ["VFC", avg(week, (s) => s.hrv) ? `${nf(avg(week, (s) => s.hrv))} ms` : "–"],
  ];

  return (
    <Shell>
      <h2>Sommeil</h2>
      <div className="grid g2">
        <div className="card">
          <h3>Moyennes sur 7 nuits</h3>
          {week.length ? (
            <>
              <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 16 }}>
                {stats.map(([l, v]) => <div key={l}><div className="muted small">{l}</div><div className="stat">{v}</div></div>)}
              </div>
              <div className="track"><i style={{ width: `${Math.min(100, ((durAvg ?? 0) / 60 / g.sleepHours) * 100)}%`, background: "var(--sleep)" }} /></div>
              <p className="small muted" style={{ marginBottom: 0 }}>{week.length} nuit(s) · objectif {nf(g.sleepHours, 2)} h</p>
            </>
          ) : <div className="empty">Aucune nuit sur les 7 derniers jours.</div>}
        </div>
        <div className="card">
          <h3>Noter une nuit</h3>
          <p className="small muted" style={{ marginTop: 0 }}>Avec Garmin, les horaires et phases arrivent tout seuls : ajoute juste ta note ressentie.</p>
          <form className="row" action={saveSleep}>
            <label>Jour du réveil<input type="date" name="day" defaultValue={today} required /></label>
            <label>Coucher<input type="time" name="bed" /></label>
            <label>Réveil<input type="time" name="wake" /></label>
            <label>Qualité ressentie
              <select name="quality" defaultValue="3">
                {["Très mauvaise", "Mauvaise", "Correcte", "Bonne", "Excellente"].map((l, i) => <option key={l} value={i + 1}>{i + 1} · {l}</option>)}
              </select>
            </label>
            <label>FC repos<input type="number" name="rhr" min={25} max={120} inputMode="numeric" /></label>
            <label>VFC (ms)<input type="number" name="hrv" min={5} max={250} inputMode="numeric" /></label>
            <Submit>Enregistrer</Submit>
          </form>
        </div>
      </div>

      <div className="card mt">
        <h3>Historique</h3>
        {rows.length ? (
          <div className="scroll">
            <table className="stack">
              <thead><tr><th>Réveil le</th><th>Horaires</th><th className="n">Durée</th><th>Phases</th><th className="n">Score</th><th className="n">Ressenti</th><th className="n">FC repos</th><th className="n">VFC</th><th></th></tr></thead>
              <tbody>
                {rows.map((s) => {
                  const total = (s.deep_min ?? 0) + (s.light_min ?? 0) + (s.rem_min ?? 0) + (s.awake_min ?? 0);
                  return (
                    <tr key={s.day}>
                      <td data-l="Réveil le">{short(s.day)}</td>
                      <td data-l="Horaires">{s.bed && s.wake ? `${s.bed} → ${s.wake}` : ""}</td>
                      <td data-l="Durée" className="n">{hm(s.duration_min)}</td>
                      <td data-l="Phases" style={{ minWidth: 140 }}>
                        {total ? (
                          <div className="bar" style={{ display: "flex", height: 14, borderRadius: 6, overflow: "hidden", background: "var(--sky)" }}
                            title={`Profond ${s.deep_min ?? 0} min · Léger ${s.light_min ?? 0} min · Paradoxal ${s.rem_min ?? 0} min · Éveillé ${s.awake_min ?? 0} min`}>
                            <i style={{ width: `${((s.deep_min ?? 0) / total) * 100}%`, background: "#2c3f9e" }} />
                            <i style={{ width: `${((s.light_min ?? 0) / total) * 100}%`, background: "var(--sleep)" }} />
                            <i style={{ width: `${((s.rem_min ?? 0) / total) * 100}%`, background: "#b48cf2" }} />
                            <i style={{ width: `${((s.awake_min ?? 0) / total) * 100}%`, background: "var(--eat)" }} />
                          </div>
                        ) : ""}
                      </td>
                      <td data-l="Score" className="n">{s.score ?? ""}</td>
                      <td data-l="Ressenti" className="n">{s.quality ? `${s.quality}/5` : ""}</td>
                      <td data-l="FC repos" className="n">{s.rhr ?? ""}</td>
                      <td data-l="VFC" className="n">{s.hrv ?? ""}</td>
                      <td><DeleteButton action={deleteSleep.bind(null, s.day)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="legend small" style={{ marginTop: 10 }}>
              <span><i className="dot" style={{ background: "#2c3f9e" }} /> Profond</span>
              <span><i className="dot" style={{ background: "var(--sleep)" }} /> Léger</span>
              <span><i className="dot" style={{ background: "#b48cf2" }} /> Paradoxal</span>
              <span><i className="dot" style={{ background: "var(--eat)" }} /> Éveillé</span>
            </div>
          </div>
        ) : <div className="empty">Aucune nuit enregistrée.</div>}
      </div>
    </Shell>
  );
}
