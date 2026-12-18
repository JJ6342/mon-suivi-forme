"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, safeEqual, sessionToken } from "@/lib/auth";
import { db, deleteSetting, setSetting } from "@/lib/supabase";
import { runSync } from "@/lib/sync";
import { DEFAULT_GOALS } from "@/lib/data";

async function assertSession() {
  const c = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!c || c !== (await sessionToken())) throw new Error("Session expirée, reconnecte-toi.");
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const numOrNull = (f: FormData, k: string) => {
  const v = str(f, k).replace(",", ".");
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
const done = () => revalidatePath("/", "layout");

// ---------- Connexion ----------

export async function login(_: unknown, form: FormData): Promise<{ error?: string }> {
  const pwd = str(form, "password");
  const expected = process.env.APP_PASSWORD ?? "";
  if (!expected || !safeEqual(pwd, expected)) return { error: "Mot de passe incorrect." };
  (await cookies()).set(SESSION_COOKIE, await sessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

// ---------- Repas ----------

export async function addMeal(form: FormData) {
  await assertSession();
  const day = str(form, "day");
  const name = str(form, "name");
  if (!isDay(day) || !name) return;
  const { error } = await db().from("meals").insert({
    day,
    slot: str(form, "slot") || null,
    name: name.slice(0, 200),
    kcal: Math.round(numOrNull(form, "kcal") ?? 0),
    protein: numOrNull(form, "protein"),
    carbs: numOrNull(form, "carbs"),
    fat: numOrNull(form, "fat"),
  });
  if (error) throw new Error(error.message);
  done();
}

export async function deleteMeal(id: string) {
  await assertSession();
  const { error } = await db().from("meals").delete().eq("id", id);
  if (error) throw new Error(error.message);
  done();
}

// ---------- Sommeil ----------

export async function saveSleep(form: FormData) {
  await assertSession();
  const day = str(form, "day");
  if (!isDay(day)) return;
  const bed = str(form, "bed");
  const wake = str(form, "wake");
  const row: Record<string, any> = { day, updated_at: new Date().toISOString() };
  if (bed && wake) {
    const [bh, bm] = bed.split(":").map(Number);
    const [wh, wm] = wake.split(":").map(Number);
    let min = wh * 60 + wm - (bh * 60 + bm);
    if (min <= 0) min += 1440;
    Object.assign(row, { bed, wake, duration_min: min });
  }
  const q = numOrNull(form, "quality");
  if (q) row.quality = Math.min(5, Math.max(1, Math.round(q)));
  const rhr = numOrNull(form, "rhr");
  if (rhr) row.rhr = Math.round(rhr);
  const hrv = numOrNull(form, "hrv");
  if (hrv) row.hrv = Math.round(hrv);
  const { data: existing } = await db().from("sleep").select("day").eq("day", day).maybeSingle();
  if (!existing) row.source = "manuel";
  const { error } = await db().from("sleep").upsert(row, { onConflict: "day" });
  if (error) throw new Error(error.message);
  done();
}

export async function deleteSleep(day: string) {
  await assertSession();
  const { error } = await db().from("sleep").delete().eq("day", day);
  if (error) throw new Error(error.message);
  done();
}

// ---------- Activités ----------

export async function addActivity(form: FormData) {
  await assertSession();
  const day = str(form, "day");
  const min = numOrNull(form, "minutes");
  if (!isDay(day) || !min) return;
  const km = numOrNull(form, "km");
  const { error } = await db().from("activities").insert({
    id: `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    source: "manuel",
    day,
    type: str(form, "type") || "Séance",
    name: str(form, "name") || null,
    duration_sec: Math.round(min * 60),
    distance_m: km != null ? km * 1000 : null,
    avg_hr: numOrNull(form, "hr"),
  });
  if (error) throw new Error(error.message);
  done();
}

export async function deleteActivity(id: string) {
  await assertSession();
  const { error } = await db().from("activities").delete().eq("id", id);
  if (error) throw new Error(error.message);
  done();
}

// ---------- Réglages ----------

export async function saveGoals(form: FormData) {
  await assertSession();
  const g = {
    minutes: numOrNull(form, "minutes") ?? DEFAULT_GOALS.minutes,
    kcal: numOrNull(form, "kcal") ?? DEFAULT_GOALS.kcal,
    protein: numOrNull(form, "protein") ?? DEFAULT_GOALS.protein,
    sleepHours: numOrNull(form, "sleepHours") ?? DEFAULT_GOALS.sleepHours,
    steps: numOrNull(form, "steps") ?? DEFAULT_GOALS.steps,
  };
  await setSetting("goals", g);
  done();
}

export async function syncNow(form: FormData) {
  await assertSession();
  const days = Number(form.get("days")) || 3;
  await runSync(days);
  done();
}

export async function disconnectStrava() {
  await assertSession();
  await deleteSetting("strava");
  done();
}
