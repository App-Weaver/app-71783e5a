import { NextRequest, NextResponse } from "next/server";
import { getServerSession, getSessionUserIds } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import {
  ensureBrewRushSchema,
  isSafeGuestId,
  isValidLocalDateKey,
  sanitizeDisplayName,
} from "@/lib/schema";

interface LeaderboardRow {
  player_key: string;
  user_id: string | null;
  display_name: string;
  score: number;
  accuracy: number;
  drinks_served: number;
  level_num: number;
  updated_at: string;
}

export async function GET(req: NextRequest) {
  const sql = getSql();
  const boardType = req.nextUrl.searchParams.get("type") === "daily" ? "daily" : "all_time";
  const rawDate = req.nextUrl.searchParams.get("date");
  const guestId = req.nextUrl.searchParams.get("guestId");

  let dateKey = "all";
  if (boardType === "daily") {
    if (rawDate && isValidLocalDateKey(rawDate)) {
      dateKey = rawDate;
    } else {
      const now = new Date();
      dateKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-${String(now.getUTCDate()).padStart(2, "0")}`;
    }
  }

  if (!sql) {
    return NextResponse.json({
      configured: false,
      boardType,
      dateKey,
      entries: [],
      myEntry: null,
    });
  }

  try {
    await ensureBrewRushSchema();
    const session = await getServerSession();
    const myKeys: string[] = [];
    if (session) {
      for (const id of getSessionUserIds(session)) {
        myKeys.push(`user:${id}`);
      }
    }
    if (isSafeGuestId(guestId)) {
      myKeys.push(`guest:${guestId}`);
    }

    const rows = (await sql`
      SELECT player_key, user_id, display_name, score, accuracy, drinks_served, level_num, updated_at
      FROM brew_rush_leaderboard
      WHERE board_type = ${boardType} AND date_key = ${dateKey}
      ORDER BY score DESC, accuracy DESC, updated_at ASC
      LIMIT 25
    `) as LeaderboardRow[];

    const entries = rows.map((row, idx) => ({
      rank: idx + 1,
      displayName: row.display_name,
      score: Number(row.score),
      accuracy: Number(row.accuracy),
      drinksServed: Number(row.drinks_served),
      levelNum: Number(row.level_num),
      isMe: myKeys.includes(row.player_key),
      isVerified: Boolean(row.user_id),
    }));

    let myEntry = entries.find((e) => e.isMe) ?? null;

    if (!myEntry && myKeys.length > 0) {
      const mine = (await sql`
        SELECT player_key, user_id, display_name, score, accuracy, drinks_served, level_num
        FROM brew_rush_leaderboard
        WHERE board_type = ${boardType}
          AND date_key = ${dateKey}
          AND player_key = ANY(${myKeys})
        ORDER BY score DESC
        LIMIT 1
      `) as LeaderboardRow[];
      const row = mine[0];
      if (row) {
        const rankRows = (await sql`
          SELECT COUNT(*)::int AS better_count
          FROM brew_rush_leaderboard
          WHERE board_type = ${boardType}
            AND date_key = ${dateKey}
            AND (score > ${row.score} OR (score = ${row.score} AND accuracy > ${row.accuracy}))
        `) as { better_count: number }[];
        myEntry = {
          rank: Number(rankRows[0]?.better_count ?? 0) + 1,
          displayName: row.display_name,
          score: Number(row.score),
          accuracy: Number(row.accuracy),
          drinksServed: Number(row.drinks_served),
          levelNum: Number(row.level_num),
          isMe: true,
          isVerified: Boolean(row.user_id),
        };
      }
    }

    return NextResponse.json({
      configured: true,
      boardType,
      dateKey,
      entries,
      myEntry,
    });
  } catch (err) {
    console.error("GET /api/leaderboard error:", err);
    return NextResponse.json({
      configured: true,
      boardType,
      dateKey,
      entries: [],
      myEntry: null,
      error: "Could not load leaderboard.",
    });
  }
}

export async function POST(req: NextRequest) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json(
      { ok: false, configured: false, error: "Leaderboard database not configured." },
      { status: 503 },
    );
  }

  let body: {
    boardType?: unknown;
    dateKey?: unknown;
    guestId?: unknown;
    displayName?: unknown;
    score?: unknown;
    accuracy?: unknown;
    drinksServed?: unknown;
    levelNum?: unknown;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const boardType = body.boardType === "daily" ? "daily" : "all_time";
  let dateKey = "all";
  if (boardType === "daily") {
    if (!isValidLocalDateKey(body.dateKey)) {
      return NextResponse.json({ error: "Invalid local date key." }, { status: 400 });
    }
    dateKey = body.dateKey;
  }

  const score = Number(body.score);
  const accuracy = Number(body.accuracy ?? 100);
  const drinksServed = Number(body.drinksServed ?? 0);
  const levelNum = Number(body.levelNum ?? 1);

  if (
    !Number.isFinite(score) ||
    score < 0 ||
    score > 1_000_000 ||
    !Number.isFinite(accuracy) ||
    accuracy < 0 ||
    accuracy > 100 ||
    !Number.isFinite(drinksServed) ||
    drinksServed < 0 ||
    drinksServed > 1000
  ) {
    return NextResponse.json({ error: "Invalid score metrics." }, { status: 400 });
  }

  const session = await getServerSession();
  let playerKey: string;
  let userId: string | null = null;
  let displayName = sanitizeDisplayName(body.displayName);

  try {
    await ensureBrewRushSchema();

    if (session) {
      userId = session.user.id;
      playerKey = `user:${session.user.id}`;
      if (!displayName) {
        const userIds = getSessionUserIds(session);
        const profileRows = await sql`
          SELECT display_name FROM brew_rush_profiles
          WHERE user_id = ANY(${userIds})
          ORDER BY updated_at DESC
          LIMIT 1
        `;
        const profileName = profileRows[0]?.display_name;
        displayName =
          sanitizeDisplayName(profileName) ?? sanitizeDisplayName(session.user.name) ?? "Barista";
      } else {
        // Persist chosen display name on the user's profile as well
        await sql`
          INSERT INTO brew_rush_profiles (user_id, display_name, updated_at)
          VALUES (${session.user.id}, ${displayName}, NOW())
          ON CONFLICT (user_id) DO UPDATE SET
            display_name = EXCLUDED.display_name,
            updated_at = NOW()
        `;
      }
    } else {
      if (!isSafeGuestId(body.guestId)) {
        return NextResponse.json({ error: "Valid guest ID is required." }, { status: 400 });
      }
      if (!displayName) {
        return NextResponse.json(
          { error: "Display name must be 1 to 24 characters." },
          { status: 400 },
        );
      }
      playerKey = `guest:${body.guestId}`;
    }

    const intScore = Math.round(score);
    const intAccuracy = Math.round(accuracy);
    const intDrinks = Math.round(drinksServed);
    const intLevel = Math.max(1, Math.min(20, Math.round(levelNum)));

    await sql`
      INSERT INTO brew_rush_leaderboard (
        board_type, date_key, player_key, user_id, display_name,
        score, accuracy, drinks_served, level_num, updated_at
      )
      VALUES (
        ${boardType}, ${dateKey}, ${playerKey}, ${userId}, ${displayName},
        ${intScore}, ${intAccuracy}, ${intDrinks}, ${intLevel}, NOW()
      )
      ON CONFLICT (board_type, date_key, player_key) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        score = GREATEST(brew_rush_leaderboard.score, EXCLUDED.score),
        accuracy = CASE
          WHEN EXCLUDED.score >= brew_rush_leaderboard.score THEN EXCLUDED.accuracy
          ELSE brew_rush_leaderboard.accuracy
        END,
        drinks_served = CASE
          WHEN EXCLUDED.score >= brew_rush_leaderboard.score THEN EXCLUDED.drinks_served
          ELSE brew_rush_leaderboard.drinks_served
        END,
        level_num = GREATEST(brew_rush_leaderboard.level_num, EXCLUDED.level_num),
        updated_at = NOW()
    `;

    return NextResponse.json({ ok: true, displayName });
  } catch (err) {
    console.error("POST /api/leaderboard error:", err);
    return NextResponse.json({ error: "Could not submit score." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, configured: false }, { status: 503 });
  }

  let body: { guestId?: unknown; displayName?: unknown };
  try {
    body = (await req.json()) as { guestId?: unknown; displayName?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const displayName = sanitizeDisplayName(body.displayName);
  if (!displayName) {
    return NextResponse.json(
      { error: "Display name must be 1 to 24 characters." },
      { status: 400 },
    );
  }

  try {
    await ensureBrewRushSchema();
    const session = await getServerSession();

    if (session) {
      const userIds = getSessionUserIds(session);
      const playerKeys = userIds.map((id) => `user:${id}`);
      await sql`
        INSERT INTO brew_rush_profiles (user_id, display_name, updated_at)
        VALUES (${session.user.id}, ${displayName}, NOW())
        ON CONFLICT (user_id) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          updated_at = NOW()
      `;
      await sql`
        UPDATE brew_rush_leaderboard
        SET display_name = ${displayName}, updated_at = NOW()
        WHERE user_id = ANY(${userIds}) OR player_key = ANY(${playerKeys})
      `;
      return NextResponse.json({ ok: true, displayName });
    }

    if (!isSafeGuestId(body.guestId)) {
      return NextResponse.json({ error: "Valid guest ID is required." }, { status: 400 });
    }

    const playerKey = `guest:${body.guestId}`;
    await sql`
      UPDATE brew_rush_leaderboard
      SET display_name = ${displayName}, updated_at = NOW()
      WHERE player_key = ${playerKey}
    `;

    return NextResponse.json({ ok: true, displayName });
  } catch (err) {
    console.error("PATCH /api/leaderboard error:", err);
    return NextResponse.json({ error: "Could not update display name." }, { status: 500 });
  }
}
