import Shell from "@/components/Shell";
import { DeleteButton, Submit } from "@/components/Buttons";
import { addMeal, deleteMeal } from "@/app/actions";
import { dailiesBetween, goals, mealsBetween, recentMeals } from "@/lib/data";
import { addDays, lastDays, short, todayKey } from "@/lib/dates";
import { nf, sum } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Nutrition() {
  const today = todayKey();
  const from = addDays(today, -6);
  const [g, week, journal, dailies] = await Promise.all([goals(), mealsBetween(from, today), recentMeals(80), dailiesBetween(from, today)]);

  const tm = week.filter((m) => m.day === today);
  const P = sum(tm, (m) => m.protein), C = sum(tm, (m) => m.carbs), F = sum(tm, (m) => m.fat), K = sum(tm, (m) => m.kcal);
  const tot = P * 4 + C * 4 + F * 9 || 1;
  const days = lastDays(7);
  const eaten = days.map((d) => sum(week.filter((m) => m.day === d), (m) => m.kcal));
  const burnt = days.map((d) => dailies.find((x) => x.day === d)?.calories ?? 0);
  const mx = Math.max(g.kcal * 1.2, ...eaten, ...burnt);

  return (
    <Shell>
      <h2>Nutrition</h2>
      <div className="grid g2">
        <div className="card">
          <h3>Ajouter un repas</h3>
          <form className="row" action={addMeal}>
            <label className="full">Repas<input name="name" placeholder="Ex. omelette, pain complet, salade" required maxLength={200} /></label>
            <label>Date<input type="date" name="day" defaultValue={today} required /></label>
            <label>Moment
              <select name="slot" defaultValue="Déjeuner">
                {["Petit-déj", "Déjeuner", "Dîner", "Collation"].map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label>Calories<input type="number" name="kcal" min={0} required inputMode="numeric" /></label>
            <label>Protéines (g)<input type="number" name="protein" min={0} step="0.1" inputMode="decimal" /></label>
            <label>Glucides (g)<input type="number" name="carbs" min={0} step="0.1" inputMode="decimal" /></label>
            <label>Lipides (g)<input type="number" name="fat" min={0} step="0.1" inputMode="decimal" /></label>
            <Submit>Ajouter</Submit>
          </form>
        </div>
        <div className="card gauge">
          <h3>Aujourd'hui</h3>
          <div className="big">{nf(K)}<small> / {nf(g.kcal)} kcal</small></div>
          <div className="track"><i style={{ width: `${Math.min(100, (K / g.kcal) * 100)}%`, background: "var(--eat)" }} /></div>
          <div style={{ marginTop: 16 }}>
            {([["Protéines", P, "var(--move)", P * 4], ["Glucides", C, "var(--eat)", C * 4], ["Lipides", F, "var(--sleep)", F * 9]] as const).map(([n, v, c, k]) => (
              <div className="hrow" key={n}>
                <span>{n}</span>
                <div className="bar"><i style={{ width: `${(k / tot) * 100}%`, background: c }} /></div>
                <span className="v">{nf(v)} g</span>
              </div>
            ))}
          </div>
          <p className="small muted" style={{ marginBottom: 0 }}>Protéines : {nf(P)} / {nf(g.protein)} g visés.</p>
        </div>
      </div>

      <div className="card mt">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "baseline" }}>
          <h3>Mangé et dépensé sur 7 jours</h3>
          <div className="legend">
            <span><i className="dot" style={{ background: "var(--eat)" }} /> Mangé</span>
            <span><i className="dot" style={{ background: "var(--rec)" }} /> Dépensé (Garmin)</span>
          </div>
        </div>
        {days.map((d, i) => (
          <div key={d} style={{ margin: "8px 0" }}>
            <div className="hrow" style={{ margin: 0 }}>
              <span className="muted">{short(d)}</span>
              <div className="bar" style={{ height: 14 }}><i style={{ width: `${(eaten[i] / mx) * 100}%`, background: "var(--eat)" }} /></div>
              <span className="v">{nf(eaten[i])}</span>
            </div>
            {burnt[i] ? (
              <div className="hrow" style={{ margin: "2px 0 0" }}>
                <span />
                <div className="bar" style={{ height: 8 }}><i style={{ width: `${(burnt[i] / mx) * 100}%`, background: "var(--rec)" }} /></div>
                <span className="v muted">{nf(burnt[i])}</span>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="card mt">
        <h3>Journal des repas</h3>
        {journal.length ? (
          <div className="scroll">
            <table className="stack">
              <thead><tr><th>Date</th><th>Moment</th><th>Repas</th><th className="n">kcal</th><th className="n">Prot.</th><th className="n">Gluc.</th><th className="n">Lip.</th><th></th></tr></thead>
              <tbody>
                {journal.map((m) => (
                  <tr key={m.id}>
                    <td data-l="Date">{short(m.day)}</td>
                    <td data-l="Moment">{m.slot}</td>
                    <td data-l="Repas">{m.name}</td>
                    <td data-l="kcal" className="n">{nf(m.kcal)}</td>
                    <td data-l="Prot." className="n">{m.protein != null ? nf(m.protein) : ""}</td>
                    <td data-l="Gluc." className="n">{m.carbs != null ? nf(m.carbs) : ""}</td>
                    <td data-l="Lip." className="n">{m.fat != null ? nf(m.fat) : ""}</td>
                    <td><DeleteButton action={deleteMeal.bind(null, m.id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty">Ton journal est vide : ajoute ton premier repas ci-dessus.</div>}
      </div>
    </Shell>
  );
}
