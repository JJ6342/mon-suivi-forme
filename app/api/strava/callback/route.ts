import { NextResponse, type NextRequest } from "next/server";
import { stravaExchangeCode } from "@/lib/strava";
import { runSync } from "@/lib/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const back = (q: string) => NextResponse.redirect(`${url.origin}/reglages?strava=${q}`);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = req.cookies.get("strava_state")?.value;

  if (url.searchParams.get("error")) return back("refuse");
  if (!code || !state || state !== expected) return back("erreur");
  const scope = url.searchParams.get("scope") ?? "";
  if (!scope.includes("activity:read")) return back("scope");

  try {
    await stravaExchangeCode(code);
    await runSync(30); // premier import : 30 derniers jours
  } catch {
    return back("erreur");
  }
  const res = back("ok");
  res.cookies.delete("strava_state");
  return res;
}
