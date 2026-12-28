"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Coins,
  RotateCcw,
  Share2,
  ShoppingBag,
  Star,
  Trophy,
} from "lucide-react";
import { buildShareableResultText, getDailyShiftConfig } from "@/lib/game/daily";
import type { ShiftSummary } from "@/lib/game/types";
import type { NextUnlockMilestone } from "@/lib/game/upgrades";
import { ModalSheet } from "./modal-sheet";

interface ShiftSummaryModalProps {
  summary: ShiftSummary | null;
  onClose: () => void;
  onPlayAgain: () => void;
  onNextLevel: (nextLevel: number) => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  closestUnlock: NextUnlockMilestone | null;
  displayName: string;
  scoreSubmitted: boolean;
  onSubmitWithGuestName: (name: string) => Promise<void>;
}

export function ShiftSummaryModal({
  summary,
  onClose,
  onPlayAgain,
  onNextLevel,
  onOpenShop,
  onOpenLeaderboard,
  closestUnlock,
  displayName,
  scoreSubmitted,
  onSubmitWithGuestName,
}: ShiftSummaryModalProps) {
  const [guestNameInput, setGuestNameInput] = useState(displayName);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!summary) return null;

  const canAdvance =
    summary.mode === "campaign" && summary.passed && summary.levelNum < 8;

  async function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = guestNameInput.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onSubmitWithGuestName(trimmed);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleShareDaily() {
    if (!summary || !summary.dailyDateKey) return;
    const daily = getDailyShiftConfig(summary.dailyDateKey);
    const text = buildShareableResultText({
      dateKey: summary.dailyDateKey,
      dailyTitle: daily.dailyTitle,
      score: summary.score,
      accuracy: summary.accuracy,
      drinksServed: summary.drinksServed,
      serveHistory: summary.serveHistory,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  return (
    <ModalSheet
      open={Boolean(summary)}
      onClose={onClose}
      title={summary.passed ? "Shift Complete!" : "Shift Fell Short"}
      subtitle={summary.shiftTitle}
    >
      {/* Stars or Failure Diagnosis */}
      {summary.passed ? (
        <div className="mb-4 flex flex-col items-center">
          <div className="flex items-center gap-2" aria-label={`${summary.starsEarned} of 3 stars`}>
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-9 w-9 transition-transform ${
                  s <= summary.starsEarned
                    ? "fill-amber-400 text-amber-500 drop-shadow-sm scale-105"
                    : "text-[var(--cafe-muted)]/30"
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
          {summary.newlyUnlockedLevel && (
            <p className="mt-2 rounded-full bg-emerald-600/15 px-3 py-1 text-xs font-extrabold text-emerald-700">
              Unlocked Level {summary.newlyUnlockedLevel}!
            </p>
          )}
        </div>
      ) : (
        <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-extrabold text-red-800">
                {summary.failureReason ?? "Score target not reached"}
              </p>
              {summary.topMistake && (
                <p className="mt-1 text-xs font-medium text-red-700">
                  Most common slip: <strong>{summary.topMistake}</strong>. Tip: check the Recipe
                  Sheet before tapping Serve.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-2.5 text-center">
          <p className="text-[10px] font-bold uppercase text-[var(--cafe-muted)]">Score</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[var(--cafe-primary)]">
            {summary.score.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-2.5 text-center">
          <p className="text-[10px] font-bold uppercase text-[var(--cafe-muted)]">Accuracy</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums">{summary.accuracy}%</p>
        </div>
        <div className="rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-2.5 text-center">
          <p className="text-[10px] font-bold uppercase text-[var(--cafe-muted)]">Drinks</p>
          <p className="mt-0.5 text-lg font-extrabold tabular-nums">{summary.drinksServed}</p>
        </div>
        <div className="rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-2.5 text-center">
          <p className="text-[10px] font-bold uppercase text-[var(--cafe-muted)]">Coins</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-lg font-extrabold tabular-nums text-amber-700">
            <Coins className="h-4 w-4 text-amber-600" aria-hidden="true" />+
            {summary.coinsEarned + summary.completionBonus}
          </p>
        </div>
      </div>

      {/* Unfinished Momentum: Single Closest Upcoming Unlock */}
      {closestUnlock && (
        <div className="mt-3.5 rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold">
              {closestUnlock.canAfford ? "Ready to unlock!" : "Closest next upgrade:"}{" "}
              <span className="text-[var(--cafe-primary)]">{closestUnlock.label}</span>
            </span>
            <span className="font-bold tabular-nums text-[var(--cafe-muted)]">
              {closestUnlock.currentCoins}/{closestUnlock.cost}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/10">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                closestUnlock.canAfford ? "bg-emerald-600" : "bg-[var(--cafe-primary)]"
              }`}
              style={{ width: `${closestUnlock.pct}%` }}
            />
          </div>
          {closestUnlock.canAfford && (
            <button
              type="button"
              onClick={onOpenShop}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 hover:underline"
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              Open Upgrades Shop →
            </button>
          )}
        </div>
      )}

      {/* Quick Guest Leaderboard Submit */}
      {summary.mode !== "zen" && summary.score > 0 && (
        <div className="mt-3.5 rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-3">
          {scoreSubmitted ? (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
                Posted to Leaderboard as {displayName}
              </span>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center gap-1 font-extrabold text-[var(--cafe-primary)] hover:underline"
              >
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                View
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleQuickSubmit(e)} className="flex flex-col gap-2">
              <label className="text-xs font-bold text-[var(--cafe-ink)]">
                Post your score to the Leaderboard (no login required):
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={guestNameInput}
                  onChange={(e) => setGuestNameInput(e.target.value)}
                  maxLength={24}
                  placeholder="Enter barista name…"
                  className="min-h-[42px] flex-1 rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-3 text-sm font-medium outline-none focus:border-[var(--cafe-primary)]"
                />
                <button
                  type="submit"
                  disabled={submitting || !guestNameInput.trim()}
                  className="min-h-[42px] rounded-xl bg-[var(--cafe-primary)] px-4 text-xs font-extrabold text-white hover:brightness-110 disabled:opacity-45"
                >
                  {submitting ? "Posting…" : "Post"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Daily Share Button */}
      {summary.mode === "daily" && summary.dailyDateKey && (
        <button
          type="button"
          onClick={() => void handleShareDaily()}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] text-xs font-extrabold text-[var(--cafe-ink)] hover:border-[var(--cafe-primary)]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Copied Daily Shift Result!
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" aria-hidden="true" />
              Copy Spoiler-Free Daily Result
            </>
          )}
        </button>
      )}

      {/* Primary 1-Tap Retry / Next Level */}
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onPlayAgain}
          className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--cafe-primary)] px-4 text-sm font-extrabold text-white shadow-md transition-all hover:brightness-110 active:scale-[0.97]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Play Again</span>
        </button>

        {canAdvance && (
          <button
            type="button"
            onClick={() => onNextLevel(summary.levelNum + 1)}
            className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-sm font-extrabold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.97]"
          >
            <span>Level {summary.levelNum + 1}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </ModalSheet>
  );
}
