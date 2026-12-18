// Les jours sont manipulés comme des chaînes "AAAA-MM-JJ" dans le fuseau de l'utilisateur.

export const TZ = process.env.APP_TIMEZONE || "Europe/Paris";

export function todayKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const asUTC = (key: string) => new Date(`${key}T12:00:00Z`);
const toKey = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(key: string, n: number): string {
  const d = asUTC(key);
  d.setUTCDate(d.getUTCDate() + n);
  return toKey(d);
}

/** Lundi de la semaine du jour donné. */
export function mondayOf(key: string): string {
  const d = asUTC(key);
  const w = (d.getUTCDay() + 6) % 7;
  return addDays(key, -w);
}

export function lastDays(n: number, end = todayKey()): string[] {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

export function dayFrom(v: unknown): string | null {
  const m = String(v ?? "").match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}

const fmtShort = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtLong = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const fmtDow = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" });

export const short = (key: string) => fmtShort.format(asUTC(key));
export const long = (key: string) => fmtLong.format(asUTC(key));
export const dow = (key: string) => fmtDow.format(asUTC(key));
export const dayNum = (key: string) => asUTC(key).getUTCDate();

export function epochSeconds(key: string): number {
  return Math.floor(new Date(`${key}T00:00:00Z`).getTime() / 1000) - 86400;
}
