import { long, todayKey } from "@/lib/dates";
import { getSetting } from "@/lib/supabase";
import type { SyncLog } from "@/lib/sync";
import Tabs from "./Tabs";

async function lastSyncLabel(): Promise<string> {
  try {
    const log = await getSetting<SyncLog>("last_sync");
    if (!log) return "Jamais synchronisé";
    const d = new Date(log.at).toLocaleString("fr-FR", {
      timeZone: process.env.APP_TIMEZONE || "Europe/Paris",
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    });
    const failed = [...Object.values(log.garmin ?? {}), log.strava].some((p) => p && !p.ok);
    return `Synchro : ${d}${failed ? " · erreur, voir Réglages" : ""}`;
  } catch {
    return "Base de données injoignable";
  }
}

export default async function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header>
        <div className="wrap">
          <div className="top">
            <div>
              <h1>Mon suivi forme</h1>
              <div className="date">{long(todayKey())}</div>
            </div>
            <div className="date">{await lastSyncLabel()}</div>
          </div>
          <Tabs />
        </div>
      </header>
      <main className="wrap">{children}</main>
    </>
  );
}
