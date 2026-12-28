import { NextRequest, NextResponse } from "next/server";
import { getServerSession, getSessionUserIds } from "@/lib/auth/server";
import { getSql } from "@/lib/db";
import { ensureBrewRushSchema, sanitizeDisplayName } from "@/lib/schema";

export async function GET() {
  const session = await getServerSession();
  const sql = getSql();

  if (!session) {
    return NextResponse.json({
      signedIn: false,
      dbConfigured: Boolean(sql),
      user: null,
      displayName: null,
      progress: null,
    });
  }

  const fallbackName = sanitizeDisplayName(session.user.name) ?? "Barista";

  if (!sql) {
    return NextResponse.json({
      signedIn: true,
      dbConfigured: false,
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      },
      displayName: fallbackName,
      progress: null,
    });
  }

  try {
    await ensureBrewRushSchema();
    const userIds = getSessionUserIds(session);
    const rows = await sql`
      SELECT user_id, display_name, progress_json, updated_at
      FROM brew_rush_profiles
      WHERE user_id = ANY(${userIds})
      ORDER BY updated_at DESC
      LIMIT 1
    `;
    const row = rows[0] as
      | { display_name?: string; progress_json?: Record<string, unknown> }
      | undefined;
    const savedName = row?.display_name ? sanitizeDisplayName(row.display_name) : null;
    const progress =
      row?.progress_json && Object.keys(row.progress_json).length > 0 ? row.progress_json : null;

    return NextResponse.json({
      signedIn: true,
      dbConfigured: true,
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
      },
      displayName: savedName ?? fallbackName,
      progress,
    });
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json(
      {
        signedIn: true,
        dbConfigured: true,
        user: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name,
        },
        displayName: fallbackName,
        progress: null,
      },
      { status: 200 },
    );
  }
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  let body: { displayName?: unknown; progress?: unknown };
  try {
    body = (await req.json()) as { displayName?: unknown; progress?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  let nextDisplayName: string | null = null;
  if (body.displayName !== undefined) {
    nextDisplayName = sanitizeDisplayName(body.displayName);
    if (!nextDisplayName) {
      return NextResponse.json(
        { error: "Display name must be 1 to 24 characters." },
        { status: 400 },
      );
    }
  }

  const hasProgress =
    body.progress !== undefined &&
    body.progress !== null &&
    typeof body.progress === "object" &&
    !Array.isArray(body.progress);

  if (!nextDisplayName && !hasProgress) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  try {
    await ensureBrewRushSchema();
    const userIds = getSessionUserIds(session);
    const existingRows = await sql`
      SELECT display_name, progress_json
      FROM brew_rush_profiles
      WHERE user_id = ANY(${userIds})
      ORDER BY updated_at DESC
      LIMIT 1
    `;
    const existing = existingRows[0] as
      | { display_name?: string; progress_json?: Record<string, unknown> }
      | undefined;

    const finalDisplayName =
      nextDisplayName ??
      (existing?.display_name ? sanitizeDisplayName(existing.display_name) : null) ??
      sanitizeDisplayName(session.user.name) ??
      "Barista";

    const finalProgress = hasProgress
      ? (body.progress as Record<string, unknown>)
      : (existing?.progress_json ?? {});

    await sql`
      INSERT INTO brew_rush_profiles (user_id, display_name, progress_json, updated_at)
      VALUES (${session.user.id}, ${finalDisplayName}, ${JSON.stringify(finalProgress)}::jsonb, NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        progress_json = EXCLUDED.progress_json,
        updated_at = NOW()
    `;

    if (nextDisplayName) {
      const playerKeys = userIds.map((id) => `user:${id}`);
      await sql`
        UPDATE brew_rush_leaderboard
        SET display_name = ${finalDisplayName}, updated_at = NOW()
        WHERE user_id = ANY(${userIds}) OR player_key = ANY(${playerKeys})
      `;
    }

    return NextResponse.json({
      ok: true,
      displayName: finalDisplayName,
    });
  } catch (err) {
    console.error("PUT /api/profile error:", err);
    return NextResponse.json({ error: "Could not save profile." }, { status: 500 });
  }
}
