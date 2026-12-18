import { NextResponse } from "next/server";
import { garminActivities, garminDailies, garminHrv, garminSleep } from "@/lib/garmin";
import { addDays, todayKey } from "@/lib/dates";

export const dynamic = "force-dynamic";

// Affiche la réponse brute de Garmin pour un type de données (protégé par le mot de passe de l'appli).
// Exemple : /api/diagnostic?type=sleep&date=2026-12-17
export async function GET(req: Request) {
  const url = new URL(req.url);
  const type = url.searchParams.get("type") ?? "sleep";
  const date = url.searchParams.get("date") ?? addDays(todayKey(), -1);
  try {
    const data =
      type === "activities" ? await garminActivities(addDays(date, -6), date)
      : type === "hrv" ? await garminHrv(date)
      : type === "dailies" ? await garminDailies(addDays(date, -1), date)
      : await garminSleep(date);
    return NextResponse.json({ type, date, data });
  } catch (e) {
    return NextResponse.json({ type, date, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
