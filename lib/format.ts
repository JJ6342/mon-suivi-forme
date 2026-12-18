export const nf = (n: number | null | undefined, d = 0) =>
  n == null || Number.isNaN(n)
    ? "–"
    : Number(n).toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: 0 });

export const hm = (min: number | null | undefined) => {
  if (!min) return "–";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return `${h} h ${String(m).padStart(2, "0")}`;
};

export const sum = <T,>(arr: T[], f: (x: T) => number | null | undefined) =>
  arr.reduce((t, x) => t + (Number(f(x)) || 0), 0);

export const avg = <T,>(arr: T[], f: (x: T) => number | null | undefined) => {
  const v = arr.map(f).filter((x): x is number => typeof x === "number" && x > 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

const TYPE_FR: Record<string, string> = {
  running: "Course", run: "Course", trail_running: "Trail", trailrun: "Trail", treadmill_running: "Course tapis",
  cycling: "Vélo", ride: "Vélo", road_biking: "Vélo route", mountain_biking: "VTT", mountainbikeride: "VTT",
  virtualride: "Home trainer", indoor_cycling: "Home trainer", gravel_cycling: "Gravel", gravelride: "Gravel",
  swimming: "Natation", swim: "Natation", lap_swimming: "Natation", open_water_swimming: "Eau libre",
  walking: "Marche", walk: "Marche", hiking: "Randonnée", hike: "Randonnée",
  strength_training: "Renforcement", weighttraining: "Renforcement", yoga: "Yoga",
  workout: "Séance", cardio: "Cardio", indoor_cardio: "Cardio", elliptical: "Elliptique", rowing: "Aviron",
};

export function typeLabel(t: string | null | undefined): string {
  if (!t) return "Activité";
  const k = t.toLowerCase().replace(/\s+/g, "");
  return TYPE_FR[k] ?? t.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}
