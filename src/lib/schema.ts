import { getSql } from "@/lib/db";

let schemaPromise: Promise<boolean> | null = null;

export async function ensureBrewRushSchema(): Promise<boolean> {
  const sql = getSql();
  if (!sql) return false;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS brew_rush_profiles (
          user_id TEXT PRIMARY KEY,
          display_name TEXT NOT NULL DEFAULT '',
          progress_json JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS brew_rush_leaderboard (
          id SERIAL PRIMARY KEY,
          board_type TEXT NOT NULL,
          date_key TEXT NOT NULL,
          player_key TEXT NOT NULL,
          user_id TEXT,
          display_name TEXT NOT NULL,
          score INTEGER NOT NULL,
          accuracy INTEGER NOT NULL DEFAULT 100,
          drinks_served INTEGER NOT NULL DEFAULT 0,
          level_num INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (board_type, date_key, player_key)
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_brew_rush_leaderboard_rank
        ON brew_rush_leaderboard (board_type, date_key, score DESC, accuracy DESC)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_brew_rush_leaderboard_user
        ON brew_rush_leaderboard (user_id)
      `;
      return true;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

export function sanitizeDisplayName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  // Strip ASCII control characters and zero-width characters
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length < 1 || cleaned.length > 24) {
    return null;
  }
  return cleaned;
}

export function isValidLocalDateKey(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }
  const now = new Date();
  const utcTodayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const diffDays = Math.round((parsed.getTime() - utcTodayMs) / 86_400_000);
  return diffDays >= -1 && diffDays <= 1;
}

export function isSafeGuestId(value: unknown): value is string {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(value);
}
