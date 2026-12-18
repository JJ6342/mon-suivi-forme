import { NextResponse } from "next/server";
import { stravaAuthorizeUrl, stravaConfigured } from "@/lib/strava";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  if (!stravaConfigured()) {
    return NextResponse.redirect(`${origin}/reglages?strava=config`);
  }
  const state = crypto.randomUUID();
  const res = NextResponse.redirect(stravaAuthorizeUrl(`${origin}/api/strava/callback`, state));
  res.cookies.set("strava_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
