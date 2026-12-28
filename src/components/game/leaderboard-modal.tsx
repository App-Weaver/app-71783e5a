"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, Calendar, Check, LogIn, RefreshCw, Trophy, User } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { ModalSheet } from "./modal-sheet";

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  score: number;
  accuracy: number;
  drinksServed: number;
  levelNum: number;
  isMe: boolean;
  isVerified: boolean;
}

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
  localDateKey: string;
  guestId: string;
  displayName: string;
  signedInUser: { id: string; email: string; name: string } | null;
  onSaveDisplayName: (nextName: string) => Promise<{ ok: boolean; error?: string }>;
  initialTab?: "daily" | "all_time";
}

export function LeaderboardModal({
  open,
  onClose,
  localDateKey,
  guestId,
  displayName,
  signedInUser,
  onSaveDisplayName,
  initialTab = "daily",
}: LeaderboardModalProps) {
  const [selectedBoardType, setSelectedBoardType] = useState<"daily" | "all_time" | null>(null);
  const boardType = selectedBoardType ?? initialTab;
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | null>(null);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(false);

  const [draftName, setDraftName] = useState<string | null>(null);
  const nameInput = draftName ?? displayName;
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState<string | null>(null);

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        type: boardType,
        date: localDateKey,
        guestId,
      });
      const res = await fetch(`/api/leaderboard?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        configured?: boolean;
        entries?: LeaderboardEntry[];
        myEntry?: LeaderboardEntry | null;
      };
      setConfigured(data.configured !== false);
      setEntries(Array.isArray(data.entries) ? data.entries : []);
      setMyEntry(data.myEntry ?? null);
    } catch {
      // Ignore network errors
    } finally {
      setLoading(false);
    }
  }, [boardType, guestId, localDateKey]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const params = new URLSearchParams({
      type: boardType,
      date: localDateKey,
      guestId,
    });
    fetch(`/api/leaderboard?${params.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            configured?: boolean;
            entries?: LeaderboardEntry[];
            myEntry?: LeaderboardEntry | null;
          } | null,
        ) => {
          if (!active || !data) return;
          setConfigured(data.configured !== false);
          setEntries(Array.isArray(data.entries) ? data.entries : []);
          setMyEntry(data.myEntry ?? null);
        },
      )
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [boardType, guestId, localDateKey, open]);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameMsg("Enter 1–24 characters.");
      return;
    }
    setSavingName(true);
    setNameMsg(null);
    const result = await onSaveDisplayName(trimmed);
    setSavingName(false);
    if (result.ok) {
      setDraftName(null);
      setNameMsg("Name saved!");
      void fetchBoard();
    } else {
      setNameMsg(result.error ?? "Could not save name.");
    }
  }

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Barista Leaderboard"
      subtitle={
        boardType === "daily"
          ? `Daily Shift (${localDateKey}) · Resets at local midnight`
          : "All-Time Best Single Shift Scores"
      }
      maxWidthClass="md:max-w-xl"
    >
      {/* Profile / Display Name Card */}
      <div className="mb-4 rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold">
            <User className="h-3.5 w-3.5 text-[var(--cafe-primary)]" aria-hidden="true" />
            <span>
              {signedInUser
                ? `Signed in (${signedInUser.email})`
                : "Guest Barista · No login required"}
            </span>
          </div>
          {signedInUser ? (
            <SignOutButton className="rounded-lg border border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--cafe-ink)] hover:border-[var(--cafe-primary)]" />
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--cafe-primary)]/12 px-2.5 py-1 text-[11px] font-bold text-[var(--cafe-primary)] hover:bg-[var(--cafe-primary)]/20"
            >
              <LogIn className="h-3 w-3" aria-hidden="true" />
              Sign in to sync
            </Link>
          )}
        </div>

        <form onSubmit={(e) => void handleSaveName(e)} className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setDraftName(e.target.value)}
            maxLength={24}
            placeholder="Your barista display name…"
            aria-label="Barista display name"
            className="min-h-[42px] flex-1 rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-3 text-sm font-medium text-[var(--cafe-ink)] outline-none focus:border-[var(--cafe-primary)]"
          />
          <button
            type="submit"
            disabled={savingName}
            className="min-h-[42px] rounded-xl bg-[var(--cafe-primary)] px-4 text-xs font-extrabold text-white transition-all hover:brightness-110 active:scale-[0.97] disabled:opacity-50"
          >
            {savingName ? "Saving…" : "Save Name"}
          </button>
        </form>
        {nameMsg && (
          <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <Check className="h-3 w-3" aria-hidden="true" />
            {nameMsg}
          </p>
        )}
      </div>

      {/* Board Type Switcher */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-1 rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-1">
          <button
            type="button"
            onClick={() => setSelectedBoardType("daily")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition-colors ${
              boardType === "daily"
                ? "bg-[var(--cafe-primary)] text-white"
                : "text-[var(--cafe-ink)]"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Daily Shift
          </button>
          <button
            type="button"
            onClick={() => setSelectedBoardType("all_time")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition-colors ${
              boardType === "all_time"
                ? "bg-[var(--cafe-primary)] text-white"
                : "text-[var(--cafe-ink)]"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            All-Time
          </button>
        </div>

        <button
          type="button"
          onClick={() => void fetchBoard()}
          aria-label="Refresh leaderboard"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] text-[var(--cafe-ink)] hover:border-[var(--cafe-primary)]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {!configured ? (
        <div className="rounded-2xl border border-dashed border-[var(--cafe-border)] p-6 text-center text-xs text-[var(--cafe-muted)]">
          Connect Neon Postgres (<code>DATABASE_URL</code>) to enable global daily &amp; all-time
          rankings. Your local best scores are still saved on this device.
        </div>
      ) : loading && entries.length === 0 ? (
        <div className="py-8 text-center text-xs font-medium text-[var(--cafe-muted)]">
          Loading barista rankings…
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--cafe-border)] p-6 text-center">
          <Award className="mx-auto h-7 w-7 text-[var(--cafe-primary)]/60" aria-hidden="true" />
          <p className="mt-2 text-sm font-bold">No scores posted yet</p>
          <p className="mt-0.5 text-xs text-[var(--cafe-muted)]">
            Finish a shift and claim the #1 barista spot!
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {entries.map((entry) => (
            <div
              key={`${entry.rank}-${entry.displayName}-${entry.score}`}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-xs ${
                entry.isMe
                  ? "border-[var(--cafe-primary)] bg-[var(--cafe-primary)]/10 font-bold"
                  : "border-[var(--cafe-border)] bg-[var(--cafe-mat)]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                    entry.rank === 1
                      ? "bg-amber-500 text-white"
                      : entry.rank === 2
                        ? "bg-slate-400 text-white"
                        : entry.rank === 3
                          ? "bg-amber-700 text-white"
                          : "bg-[var(--cafe-surface)] text-[var(--cafe-muted)]"
                  }`}
                >
                  {entry.rank}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">
                    {entry.displayName}
                    {entry.isMe && (
                      <span className="ml-1.5 rounded bg-[var(--cafe-primary)] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        YOU
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-[var(--cafe-muted)]">
                    {entry.drinksServed} drinks · {entry.accuracy}% accuracy
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-sm font-extrabold tabular-nums text-[var(--cafe-primary)]">
                {entry.score.toLocaleString()}
              </span>
            </div>
          ))}

          {myEntry && !entries.some((e) => e.isMe) && (
            <div className="mt-2 border-t border-[var(--cafe-border)] pt-2">
              <div className="flex items-center justify-between rounded-xl border border-[var(--cafe-primary)] bg-[var(--cafe-primary)]/10 px-3 py-2.5 text-xs font-bold">
                <span>
                  #{myEntry.rank} {myEntry.displayName} (You)
                </span>
                <span className="text-sm font-extrabold tabular-nums text-[var(--cafe-primary)]">
                  {myEntry.score.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </ModalSheet>
  );
}
