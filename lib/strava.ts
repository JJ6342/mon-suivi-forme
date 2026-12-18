// Strava : OAuth une seule fois depuis l'appli, puis rafraîchissement automatique du jeton.
import { getSetting, setSetting } from "./supabase";

export type StravaTokens = {
  access_token: string;
  refresh_token: string;
  expires_at: number; // secondes epoch
  athlete?: string;
};

export const stravaConfigured = () => Boolean(process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET);

export function stravaAuthorizeUrl(redirectUri: string, state: string) {
  const p = new URLSearchParams({
    client_id: process.env.STRAVA_CLIENT_ID ?? "",
    response_type: "code",
    redirect_uri: redirectUri,
    approval_prompt: "auto",
    scope: "read,activity:read_all",
    state,
  });
  return `https://www.strava.com/oauth/authorize?${p}`;
}

async function tokenRequest(body: Record<string, string>): Promise<any> {
  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.STRAVA_CLIENT_ID ?? "",
      client_secret: process.env.STRAVA_CLIENT_SECRET ?? "",
      ...body,
    }),
    cache: "no-store",
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Strava a refusé le jeton (${res.status}) : ${j?.message ?? ""}`);
  return j;
}

export async function stravaExchangeCode(code: string) {
  const j = await tokenRequest({ code, grant_type: "authorization_code" });
  const t: StravaTokens = {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: j.expires_at,
    athlete: [j.athlete?.firstname, j.athlete?.lastname].filter(Boolean).join(" ") || undefined,
  };
  await setSetting("strava", t);
  return t;
}

async function accessToken(): Promise<string | null> {
  const t = await getSetting<StravaTokens>("strava");
  if (!t) return null;
  if (t.expires_at > Date.now() / 1000 + 120) return t.access_token;
  const j = await tokenRequest({ grant_type: "refresh_token", refresh_token: t.refresh_token });
  const next: StravaTokens = { ...t, access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at };
  await setSetting("strava", next);
  return next.access_token;
}

/** Activités depuis une date (epoch en secondes), 5 pages de 100 au maximum. */
export async function stravaActivitiesSince(after: number): Promise<any[] | null> {
  const tok = await accessToken();
  if (!tok) return null;
  const out: any[] = [];
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(
      `https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100&page=${page}`,
      { headers: { Authorization: `Bearer ${tok}` }, cache: "no-store" },
    );
    if (res.status === 401) throw new Error("Strava : accès refusé, reconnecte Strava dans Réglages.");
    if (res.status === 429) throw new Error("Strava : limite de requêtes atteinte, réessaie dans 15 minutes.");
    if (!res.ok) throw new Error(`Strava ${res.status} : ${(await res.text()).slice(0, 200)}`);
    const list = await res.json();
    out.push(...list);
    if (list.length < 100) break;
  }
  return out;
}
