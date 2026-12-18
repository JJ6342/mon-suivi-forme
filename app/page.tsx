import Link from "next/link";
import Shell from "@/components/Shell";
import { activitiesBetween, dailiesBetween, goals, mealsBetween, minutes, sleepBetween } from "@/lib/data";
import { addDays, dayNum, lastDays, mondayOf, short, todayKey } from "@/lib/dates";
import { avg, hm, nf, sum, typeLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

function Gauge(p: { color: string; title: string; value: string; unit: string; note: string; pct: number }) {
  return (
    <div className="card gauge">
      <h3><i className="dot" style={{ background: p.color }} />{p.title}</h3>
      <div className="big">{p.value}<small> {p.unit}</small></div>
      <div className="muted small">{p.note}</div>
      <div className="track"><i style={{ width: `${Math.min(100, Math.max(0, p.pct))}%`, background: p.color }} /></div>
    </div>
  );
}

export default async function Today() {
  const today = todayKey();
  const from = addDays(today, -27);
  const [g, acts, sleeps, dailies, meals] = await Promise.all([
    goals(),
    activitiesBetween(from, today),
    sleepBetween(from, today),
    dailiesBetween(from, today),
    mealsBetween(today, today),
  ]);

  const mon = mondayOf(today);
  const weekMin = Math.round(sum(acts.filter((a) => a.day >= mon), minutes));
  const kcal = sum(meals, (m) => m.kcal);
  const lastNight = sleeps.find((s) => s.duration_min);
  const todayDaily = dailies.find((d) => d.day === today);
  const last7 = lastDays(7);
  const rhrNow = lastNight?.rhr ?? dailies.find((d) => d.rhr)?.rhr ?? null;
  const rhr7 = avg([...sleeps.filter((s) => last7.includes(s.day))], (s) => s.rhr) ?? avg(dailies.filter((d) => last7.includes(d.day)), (d) => d.rhr);
  const hrvNow = sleeps.find((s) => s.hrv)?.hrv ?? null;
  const hrv28 = avg(sleeps, (s) => s.hrv);

  const days = lastDays(14);
  const mins = days.map((d) => sum(acts.filter((a) => a.day === d), minutes));
  const hours = days.map((d) => (sleeps.find((s) => s.day === d)?.duration_min ?? 0) / 60);
  const mMax = Math.max(60, ...mins);
  const hMax = Math.max(10, ...hours);

  return (
    <Shell>
      <div className="grid g3">
        <Gauge color="var(--move)" title="Bouger" value={nf(weekMin)} unit="min cette semaine"
          note={`Objectif ${nf(g.minutes)} min · ${weekMin >= g.minutes ? "atteint" : `${nf(g.minutes - weekMin)} min restantes`}`}
          pct={(weekMin / g.minutes) * 100} />
        <Gauge color="var(--eat)" title="Manger" value={nf(kcal)} unit="kcal aujourd'hui"
          note={`Objectif ${nf(g.kcal)} kcal${todayDaily?.calories ? ` · ${nf(todayDaily.calories)} kcal dépensées (Garmin)` : ""}`}
          pct={(kcal / g.kcal) * 100} />
        <Gauge color="var(--sleep)" title="Dormir" value={lastNight ? hm(lastNight.duration_min) : "–"}
          unit={lastNight ? (lastNight.day === today ? "cette nuit" : `le ${short(lastNight.day)}`) : ""}
          note={`Objectif ${nf(g.sleepHours, 2)} h${lastNight?.score ? ` · score Garmin ${lastNight.score}` : ""}`}
          pct={lastNight ? ((lastNight.duration_min ?? 0) / 60 / g.sleepHours) * 100 : 0} />
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "baseline" }}>
            <h3 style={{ margin: 0 }}>Les 14 derniers jours</h3>
            <div className="legend">
              <span><i className="dot" style={{ background: "var(--move)" }} /> Sport (min)</span>
              <span><i className="dot" style={{ background: "var(--sleep)" }} /> Sommeil (h)</span>
            </div>
          </div>
          <div className="cols">
            {days.map((d, i) => (
              <div key={d} title={`${short(d)} : ${Math.round(mins[i])} min de sport, ${nf(hours[i], 1)} h de sommeil`}>
                <b style={{ height: `${(mins[i] / mMax) * 48}%`, background: "var(--move)" }} />
                <b style={{ height: `${(hours[i] / hMax) * 48}%`, background: "var(--sleep)" }} />
              </div>
            ))}
          </div>
          <div className="xl">{days.map((d, i) => <span key={d}>{i % 2 ? "" : dayNum(d)}</span>)}</div>
        </div>
        <div className="card">
          <h3>Récupération</h3>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 16 }}>
            <div><div className="muted small">FC au repos</div><div className="stat">{rhrNow ? `${rhrNow} bpm` : "–"}</div><div className="muted small">moy. 7 j : {nf(rhr7)}</div></div>
            <div><div className="muted small">VFC dernière nuit</div><div className="stat">{hrvNow ? `${hrvNow} ms` : "–"}</div><div className="muted small">moy. 4 sem. : {nf(hrv28)}</div></div>
            <div><div className="muted small">Pas aujourd'hui</div><div className="stat">{nf(todayDaily?.steps)}</div><div className="muted small">objectif {nf(g.steps)}</div></div>
            <div><div className="muted small">Stress moyen</div><div className="stat">{nf(todayDaily?.stress ?? dailies.find((d) => d.stress)?.stress)}</div><div className="muted small">échelle Garmin 0–100</div></div>
          </div>
          {hrvNow && hrv28 ? (
            <p className="small" style={{ marginBottom: 0 }}>
              {hrvNow >= hrv28 * 0.93
                ? "VFC dans ta norme : bonne récupération."
                : "VFC sous ta moyenne : journée plus légère conseillée."}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid g2 mt">
        <div className="card">
          <h3>Repas du jour</h3>
          {meals.length ? (
            <table><tbody>{meals.map((m) => (
              <tr key={m.id}><td><span className="tag">{m.slot}</span> {m.name}</td><td className="n">{nf(m.kcal)} kcal</td></tr>
            ))}</tbody></table>
          ) : <div className="empty">Aucun repas noté aujourd'hui. <Link href="/nutrition">Ajouter un repas</Link></div>}
        </div>
        <div className="card">
          <h3>Dernières séances</h3>
          {acts.length ? (
            <table><tbody>{acts.slice(0, 5).map((a) => (
              <tr key={a.id}>
                <td><span className="tag">{typeLabel(a.type)}</span> {a.name}</td>
                <td className="n">{short(a.day)}</td>
                <td className="n">{Math.round(minutes(a))} min</td>
              </tr>
            ))}</tbody></table>
          ) : <div className="empty">Pas encore de séance. <Link href="/reglages">Lance une synchro</Link>.</div>}
        </div>
      </div>
    </Shell>
  );
}
