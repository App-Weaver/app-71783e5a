import { NextRequest, NextResponse } from "next/server";
import { getServerSession, getSessionUserIds } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import type { GameProgressReport } from "@/lib/hub-bridge";
import { ensureBrewRushSchema } from "@/lib/schema";

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { synced: false, reason: "unauthorized", reports: [] as GameProgressReport[] },
      { status: 401 },
    );
  }

  const rawDays = Number(req.nextUrl.searchParams.get("days") ?? 14);
  const days = Number.isFinite(rawDays) ? Math.min(60, Math.max(1, Math.floor(rawDays))) : 14;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({
      synced: true,
      days,
      reports: [] as GameProgressReport[],
    });
  }

  try {
    await ensureBrewRushSchema();
    const userIds = getSessionUserIds(session);
    const playerKeys = userIds.map((id) => `user:${id}`);

    const rows = (await sql`
      SELECT date_key, score, accuracy, drinks_served, updated_at
      FROM brew_rush_leaderboard
      WHERE board_type = 'daily'
        AND (user_id = ANY(${userIds}) OR player_key = ANY(${playerKeys}))
        AND updated_at >= NOW() - (${days} || ' days')::interval
      ORDER BY date_key DESC
    `) as {
      date_key: string;
      score: number;
      accuracy: number;
      drinks_served: number;
      updated_at: string | Date;
    }[];

    const reports: GameProgressReport[] = rows.map((row) => ({
      date: row.date_key,
      status: "solved",
      summaryNote: `${row.drinks_served} drinks · ${row.accuracy}% accuracy`,
      metrics: {
        score: Number(row.score),
        moves: Number(row.drinks_served),
        medal: row.accuracy >= 95 ? "gold" : row.accuracy >= 80 ? "silver" : "bronze",
      },
      updatedAt:
        row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    }));

    return NextResponse.json({
      synced: true,
      days,
      reports,
    });
  } catch (err) {
    console.error("GET /api/hub-summary error:", err);
    return NextResponse.json({
      synced: true,
      days,
      reports: [] as GameProgressReport[],
    });
  }
}
