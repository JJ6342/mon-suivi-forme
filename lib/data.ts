import { db, getSetting } from "./supabase";

export type Activity = {
  id: string; source: string; day: string; start_local: string | null; type: string | null; name: string | null;
  duration_sec: number | null; distance_m: number | null; avg_hr: number | null; calories: number | null; elevation_m: number | null;
};
export type Sleep = {
  day: string; source: string | null; bed: string | null; wake: string | null; duration_min: number | null;
  deep_min: number | null; light_min: number | null; rem_min: number | null; awake_min: number | null;
  score: number | null; quality: number | null; rhr: number | null; hrv: number | null;
};
export type Daily = { day: string; steps: number | null; rhr: number | null; calories: number | null; active_calories: number | null; stress: number | null };
export type Meal = { id: string; day: string; slot: string | null; name: string; kcal: number; protein: number | null; carbs: number | null; fat: number | null; created_at: string };
export type Goals = { minutes: number; kcal: number; protein: number; sleepHours: number; steps: number };

export const DEFAULT_GOALS: Goals = { minutes: 150, kcal: 2200, protein: 90, sleepHours: 8, steps: 8000 };

const ACT_COLS = "id,source,day,start_local,type,name,duration_sec,distance_m,avg_hr,calories,elevation_m";
const SLEEP_COLS = "day,source,bed,wake,duration_min,deep_min,light_min,rem_min,awake_min,score,quality,rhr,hrv";

function check<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return (r.data ?? []) as T;
}

export async function activitiesBetween(from: string, to: string) {
  return check<Activity[]>(await db().from("activities").select(ACT_COLS).gte("day", from).lte("day", to).order("day", { ascending: false }));
}
export async function recentActivities(limit = 100) {
  return check<Activity[]>(await db().from("activities").select(ACT_COLS).order("day", { ascending: false }).order("start_local", { ascending: false }).limit(limit));
}
export async function sleepBetween(from: string, to: string) {
  return check<Sleep[]>(await db().from("sleep").select(SLEEP_COLS).gte("day", from).lte("day", to).order("day", { ascending: false }));
}
export async function recentSleep(limit = 60) {
  return check<Sleep[]>(await db().from("sleep").select(SLEEP_COLS).order("day", { ascending: false }).limit(limit));
}
export async function dailiesBetween(from: string, to: string) {
  return check<Daily[]>(await db().from("dailies").select("day,steps,rhr,calories,active_calories,stress").gte("day", from).lte("day", to).order("day", { ascending: false }));
}
export async function mealsBetween(from: string, to: string) {
  return check<Meal[]>(await db().from("meals").select("*").gte("day", from).lte("day", to).order("day", { ascending: false }).order("created_at", { ascending: false }));
}
export async function recentMeals(limit = 80) {
  return check<Meal[]>(await db().from("meals").select("*").order("day", { ascending: false }).order("created_at", { ascending: false }).limit(limit));
}
export async function goals(): Promise<Goals> {
  return { ...DEFAULT_GOALS, ...((await getSetting<Partial<Goals>>("goals")) ?? {}) };
}
export const minutes = (a: Activity) => (a.duration_sec ?? 0) / 60;
