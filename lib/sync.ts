import { db, setSetting } from "./supabase";
import { addDays, dayFrom, epochSeconds, lastDays, todayKey } from "./dates";
import {
  deepFind, findArray, garminActivities, garminConfigured, garminDailies, garminHrv, garminSleep,
} from "./garmin";
import { stravaActivitiesSince } from "./strava";

export type PartLog = { ok: boolean; count?: number; skipped?: number; error?: string };
export type SyncLog = {
  at: string;
  days: number;
  garmin: Record<string, PartLog> | null;
  strava: PartLog | null;
};

const num = (v: any): number | null => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};
const int = (v: any): number | null => {
  const n = num(v);
  return n == null ? null : Math.round(n);
};
const gmtToIso = (v: any): string | null => {
  const s = String(v ?? "");
  if (!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(s)) return null;
  const iso = s.replace(" ", "T");
  return /Z|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : iso + "Z";
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

async function upsert(table: string, rows: any[], onConflict: string) {
  if (!rows.length) return;
  const { error } = await db().from(table).upsert(rows, { onConflict });
  if (error) throw new Error(`${table} : ${error.message}`);
}

// ---------- Garmin ----------

function mapGarminActivity(a: any) {
  const day = dayFrom(a.startTimeLocal) ?? dayFrom(a.startTimeGMT);
  const id = a.activityId ?? a.activity_id;
  if (!day || id == null) return null;
  return {
    id: `g-${id}`,
    source: "garmin",
    day,
    start_local: a.startTimeLocal ?? null,
    start_utc: gmtToIso(a.startTimeGMT),
    type: a.activityType?.typeKey ?? a.activityType ?? null,
    name: a.activityName ?? null,
    duration_sec: int(a.duration ?? a.movingDuration ?? a.elapsedDuration),
    distance_m: num(a.distance),
    avg_hr: num(a.averageHR ?? a.averageHeartRate),
    calories: num(a.calories),
    elevation_m: num(a.elevationGain),
    raw: a,
  };
}

function hhmmFromLocalMs(v: any): string | null {
  const n = num(v);
  if (n == null) return null;
  return new Date(n).toISOString().slice(11, 16); // l'horodatage "Local" est déjà en heure locale
}

async function syncGarmin(days: number): Promise<Record<string, PartLog>> {
  const end = todayKey();
  const start = addDays(end, -(days - 1));
  const log: Record<string, PartLog> = {};

  // Activités
  try {
    const res = await garminActivities(start, end);
    const list = (findArray(res) ?? []).map(mapGarminActivity).filter(Boolean) as any[];
    await upsert("activities", list, "id");
    log.activites = { ok: true, count: list.length };
  } catch (e) {
    log.activites = { ok: false, error: msg(e) };
  }

  // Résumés quotidiens : pas, FC repos, calories, stress
  const rhrByDay: Record<string, number> = {};
  try {
    const res = await garminDailies(start, end);
    let items = findArray(res) ?? [];
    if (!items.length && res && deepFind(res, "calendarDate")) items = [res];
    const rows = items
      .map((it: any) => {
        const day = dayFrom(deepFind(it, "calendarDate"));
        if (!day) return null;
        const rhr = int(deepFind(it, "restingHeartRate"));
        if (rhr) rhrByDay[day] = rhr;
        return {
          day,
          steps: int(deepFind(it, "totalSteps")),
          rhr,
          calories: int(deepFind(it, "totalKilocalories")),
          active_calories: int(deepFind(it, "activeKilocalories")),
          stress: int(deepFind(it, "averageStressLevel")),
          raw: it,
          updated_at: new Date().toISOString(),
        };
      })
      .filter(Boolean) as any[];
    await upsert("dailies", rows, "day");
    log.quotidien = { ok: true, count: rows.length };
  } catch (e) {
    log.quotidien = { ok: false, error: msg(e) };
  }

  // Sommeil + VFC, jour par jour
  let nights = 0;
  const errors: string[] = [];
  for (const day of lastDays(days, end)) {
    try {
      const s = await garminSleep(day);
      let hrv: any = null;
      try {
        hrv = await garminHrv(day);
      } catch {
        /* toutes les montres ne mesurent pas la VFC */
      }
      const dto = s?.dailySleepDTO ?? s;
      const secs = num(deepFind(dto, "sleepTimeSeconds"));
      const hrvVal = int(deepFind(hrv, "lastNightAvg") ?? deepFind(s, "avgOvernightHrv"));
      if (!secs && !hrvVal) continue;
      const row: Record<string, any> = {
        day,
        source: "garmin",
        bed: hhmmFromLocalMs(deepFind(dto, "sleepStartTimestampLocal")),
        wake: hhmmFromLocalMs(deepFind(dto, "sleepEndTimestampLocal")),
        duration_min: secs ? Math.round(secs / 60) : null,
        deep_min: int((num(deepFind(dto, "deepSleepSeconds")) ?? 0) / 60) || null,
        light_min: int((num(deepFind(dto, "lightSleepSeconds")) ?? 0) / 60) || null,
        rem_min: int((num(deepFind(dto, "remSleepSeconds")) ?? 0) / 60) || null,
        awake_min: int((num(deepFind(dto, "awakeSleepSeconds")) ?? 0) / 60) || null,
        score: int(deepFind(dto, "sleepScores")?.overall?.value ?? deepFind(s, "overallSleepScore")),
        rhr: int(deepFind(s, "restingHeartRate")) ?? rhrByDay[day] ?? null,
        hrv: hrvVal,
        raw: { sleep: s, hrv },
        updated_at: new Date().toISOString(),
      };
      // on ne touche pas à "quality" (ta note perso)
      const { error } = await db().from("sleep").upsert(row, { onConflict: "day" });
      if (error) throw new Error(error.message);
      nights++;
    } catch (e) {
      errors.push(`${day} : ${msg(e)}`);
    }
    await sleep(250);
  }
  log.sommeil = errors.length
    ? { ok: nights > 0, count: nights, error: errors.slice(0, 3).join(" · ") }
    : { ok: true, count: nights };

  return log;
}

// ---------- Strava ----------

async function syncStrava(days: number): Promise<PartLog | null> {
  const start = addDays(todayKey(), -(days - 1));
  let list: any[] | null;
  try {
    list = await stravaActivitiesSince(epochSeconds(start));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  if (list === null) return null; // Strava pas connecté

  // Éviter les doublons avec les séances déjà venues de Garmin
  const { data: garminRows } = await db()
    .from("activities")
    .select("start_utc")
    .eq("source", "garmin")
    .gte("day", addDays(start, -1));
  const garminStarts = (garminRows ?? [])
    .map((r: any) => (r.start_utc ? new Date(r.start_utc).getTime() : NaN))
    .filter((t) => !Number.isNaN(t));
  const hasGarmin = garminConfigured();

  let skipped = 0;
  const rows = list
    .map((a: any) => {
      const startMs = new Date(a.start_date).getTime();
      const fromGarmin = String(a.external_id ?? "").toLowerCase().includes("garmin");
      const sameAsGarmin = garminStarts.some((t) => Math.abs(t - startMs) < 3 * 60 * 1000);
      if (sameAsGarmin || (hasGarmin && fromGarmin)) {
        skipped++;
        return null;
      }
      const day = dayFrom(a.start_date_local);
      if (!day) return null;
      return {
        id: `s-${a.id}`,
        source: "strava",
        day,
        start_local: a.start_date_local ?? null,
        start_utc: a.start_date ?? null,
        type: a.sport_type ?? a.type ?? null,
        name: a.name ?? null,
        duration_sec: int(a.moving_time ?? a.elapsed_time),
        distance_m: num(a.distance),
        avg_hr: num(a.average_heartrate),
        calories: num(a.calories) ?? (num(a.kilojoules) != null ? Math.round(num(a.kilojoules)! / 4.184) : null),
        elevation_m: num(a.total_elevation_gain),
        raw: a,
      };
    })
    .filter(Boolean) as any[];
  try {
    await upsert("activities", rows, "id");
    return { ok: true, count: rows.length, skipped };
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
}

// ---------- Point d'entrée ----------

export async function runSync(days = 3): Promise<SyncLog> {
  const d = Math.max(1, Math.min(31, days));
  const log: SyncLog = {
    at: new Date().toISOString(),
    days: d,
    garmin: garminConfigured() ? await syncGarmin(d) : null,
    strava: await syncStrava(d),
  };
  await setSetting("last_sync", log);
  return log;
}
