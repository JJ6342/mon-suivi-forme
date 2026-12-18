import { NextResponse } from "next/server";
import { runSync } from "@/lib/sync";
import { safeEqual } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Appelé chaque matin par Vercel Cron (voir vercel.json).
// Vercel ajoute automatiquement "Authorization: Bearer <CRON_SECRET>".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) {
    return new NextResponse("Non autorisé", { status: 401 });
  }
  const log = await runSync(3);
  return NextResponse.json(log);
}
