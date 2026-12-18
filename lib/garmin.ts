// Client minimal pour l'API personnelle officielle de Garmin Connect.
// 1) POST de la clé sur le point "token" -> jeton valable 24 h (pas de refresh token)
// 2) GET sur personal.connectapi.garmin.com avec "Authorization: Bearer <jeton>"
import { getSetting, setSetting } from "./supabase";

const BASE = (process.env.GARMIN_BASE_URL || "https://personal.connectapi.garmin.com").replace(/\/$/, "");
const TOKEN_PATH = "/personalapitoken-service/personal-api/personal-api-key/token";

export const garminConfigured = () => Boolean(process.env.GARMIN_API_KEY);

type Cached = { token: string; exp: number; keyHint: string };

function jwtExp(token: string): number | null {
  try {
    const part = token.split(".")[1];
    const json = JSON.parse(Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return typeof json.exp === "number" ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

async function newToken(): Promise<string> {
  const key = process.env.GARMIN_API_KEY;
  if (!key) throw new Error("GARMIN_API_KEY n'est pas défini.");
  const res = await fetch(BASE + TOKEN_PATH, {
    method: "POST",
    headers: { Authorization: `ApiKey ${key}`, Accept: "application/json, text/plain" },
    cache: "no-store",
  });
  const text = (await res.text()).trim();
  if (!res.ok) {
    if (res.status === 401 || res.status === 403)
      throw new Error("Garmin refuse la clé API : vérifie GARMIN_API_KEY (elle a peut-être expiré).");
    throw new Error(`Garmin a répondu ${res.status} à la demande de jeton : ${text.slice(0, 200)}`);
  }
  // La réponse est le jeton brut ; on accepte aussi un JSON au cas où.
  let token = text.replace(/^"|"$/g, "");
  if (text.startsWith("{")) {
    const j = JSON.parse(text);
    token = j.access_token ?? j.accessToken ?? j.token ?? "";
  }
  if (!token) throw new Error("Réponse de jeton Garmin vide.");
  const exp = jwtExp(token) ?? Date.now() + 23 * 3600 * 1000;
  await setSetting("garmin_token", { token, exp, keyHint: key.slice(-6) } satisfies Cached);
  return token;
}

async function token(force = false): Promise<string> {
  if (!force) {
    const c = await getSetting<Cached>("garmin_token");
    const key = process.env.GARMIN_API_KEY ?? "";
    if (c && c.keyHint === key.slice(-6) && c.exp > Date.now() + 10 * 60 * 1000) return c.token;
  }
  return newToken();
}

export async function garminGet(path: string, params: Record<string, string | number> = {}): Promise<any> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  const url = `${BASE}${path}${qs ? "?" + qs : ""}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = await token(attempt > 0);
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${t}`, Accept: "application/json" },
      cache: "no-store",
    });
    if (res.status === 401 && attempt === 0) continue; // jeton expiré : on en redemande un
    if (res.status === 429) {
      const wait = Number(res.headers.get("retry-after")) || 5;
      await new Promise((r) => setTimeout(r, Math.min(wait, 20) * 1000));
      continue;
    }
    if (res.status === 204) return null;
    const text = await res.text();
    if (!res.ok) throw new Error(`Garmin ${res.status} sur ${path} : ${text.slice(0, 200)}`);
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  throw new Error(`Garmin : trop de tentatives sur ${path}`);
}

// --- Points d'accès utilisés ---

export const garminActivities = (startDate: string, endDate: string) =>
  garminGet("/activitylist-service/activities/search/activities", { start: 0, limit: 100, startDate, endDate });

export const garminSleep = (date: string) => garminGet("/sleep-service/sleep/dailySleep", { date });

export const garminHrv = (date: string) => garminGet(`/hrv-service/hrv/${date}`);

export const garminDailies = (startDate: string, endDate: string) =>
  garminGet("/usersummary-service/v2/dailysummaries", { startDate, endDate });

export const garminHeartRate = (date: string) => garminGet("/wellness-service/wellness/dailyHeartRate", { date });

// --- Aides de lecture tolérantes (les formats exacts peuvent varier) ---

/** Premier tableau d'objets trouvé dans une réponse. */
export function findArray(p: any): any[] | null {
  if (Array.isArray(p)) return p;
  if (p && typeof p === "object") {
    for (const v of Object.values(p)) if (Array.isArray(v) && v.length && typeof v[0] === "object") return v as any[];
    for (const v of Object.values(p)) {
      const a = findArray(v);
      if (a) return a;
    }
  }
  return null;
}

/** Cherche une clé à n'importe quelle profondeur. */
export function deepFind(obj: any, key: string, depth = 0): any {
  if (!obj || typeof obj !== "object" || depth > 6) return undefined;
  if (key in obj && obj[key] != null) return obj[key];
  for (const v of Object.values(obj)) {
    const r = deepFind(v, key, depth + 1);
    if (r !== undefined) return r;
  }
  return undefined;
}
