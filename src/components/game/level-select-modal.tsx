"use client";

import { Calendar, CheckCircle2, GraduationCap, Infinity as InfinityIcon, Lock, Play, Star } from "lucide-react";
import { getDailyShiftConfig } from "@/lib/game/daily";
import { LEVELS } from "@/lib/game/levels";
import type { GameMode, PlayerProgress } from "@/lib/game/types";
import { ModalSheet } from "./modal-sheet";

interface LevelSelectModalProps {
  open: boolean;
  onClose: () => void;
  progress: PlayerProgress;
  localDateKey: string;
  currentMode: GameMode;
  currentLevel: number;
  onStartCampaign: (level: number) => void;
  onStartTutorial: () => void;
  onStartDaily: () => void;
  onStartZen: () => void;
}

export function LevelSelectModal({
  open,
  onClose,
  progress,
  localDateKey,
  currentMode,
  currentLevel,
  onStartCampaign,
  onStartTutorial,
  onStartDaily,
  onStartZen,
}: LevelSelectModalProps) {
  const daily = getDailyShiftConfig(localDateKey);
  const dailyDone = progress.dailyCompleted[localDateKey];

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Cafe Shifts & Modes"
      subtitle="Earn 1+ star on each shift to unlock the next"
      maxWidthClass="md:max-w-xl"
    >
      {/* Special Modes */}
      <div className="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            onStartDaily();
            onClose();
          }}
          className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition-all active:scale-[0.98] ${
            currentMode === "daily"
              ? "border-[var(--cafe-primary)] bg-[var(--cafe-primary)]/10"
              : "border-[var(--cafe-border)] bg-[var(--cafe-mat)] hover:border-[var(--cafe-primary)]/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[var(--cafe-primary)]">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Daily Shift · {localDateKey}
            </span>
            {dailyDone && (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            )}
          </div>
          <p className="mt-1 text-sm font-extrabold">{daily.dailyTitle}</p>
          <p className="mt-0.5 text-xs text-[var(--cafe-muted)]">{daily.dailyTagline}</p>
          <p className="mt-2 text-[11px] font-bold text-amber-700">
            {dailyDone
              ? `Best today: ${dailyDone.score.toLocaleString()} pts (${dailyDone.accuracy}%)`
              : `+${daily.completionBonusCoins} bonus coins · Resets at local midnight`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            onStartZen();
            onClose();
          }}
          className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition-all active:scale-[0.98] ${
            currentMode === "zen"
              ? "border-emerald-600 bg-emerald-600/10"
              : "border-[var(--cafe-border)] bg-[var(--cafe-mat)] hover:border-emerald-600/60"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-700">
            <InfinityIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Endless Zen Mode
          </span>
          <p className="mt-1 text-sm font-extrabold">Relaxed Practice Bar</p>
          <p className="mt-0.5 text-xs text-[var(--cafe-muted)]">
            No failing timer or angry walkouts. Practice recipes and earn casual tips.
          </p>
          <p className="mt-2 text-[11px] font-bold text-emerald-700">Tap to open Zen Bar</p>
        </button>
      </div>

      {/* Campaign Levels */}
      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--cafe-muted)]">
        Campaign Shifts
      </h3>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            onStartTutorial();
            onClose();
          }}
          className={`flex flex-col justify-between rounded-2xl border-2 p-3 text-left transition-all active:scale-[0.98] sm:col-span-2 ${
            currentMode === "tutorial"
              ? "border-emerald-600 bg-emerald-600/10"
              : "border-[var(--cafe-border)] bg-[var(--cafe-mat)] hover:border-emerald-600/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              Tutorial
            </span>
            {progress.tutorialCompleted && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Completed
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm font-extrabold">Barista Tutorial</p>
          <p className="mt-0.5 text-[11px] text-[var(--cafe-muted)]">
            Make 5 guided drinks in Zen mode with highlighted stations and ingredients
          </p>
          <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[var(--cafe-muted)]">
            <span>Goal: 5 drinks · No timer</span>
            <span className="inline-flex items-center gap-1 font-bold text-[var(--cafe-ink)]">
              {progress.tutorialCompleted ? "Replay" : "Start"}
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            </span>
          </div>
        </button>

        {LEVELS.map((lvl) => {
          const unlocked = lvl.level <= progress.highestUnlockedLevel;
          const stars = progress.levelStars[lvl.level] ?? 0;
          const best = progress.levelHighScores[lvl.level] ?? 0;
          const isCurrent = currentMode === "campaign" && currentLevel === lvl.level;

          return (
            <button
              key={lvl.level}
              type="button"
              disabled={!unlocked}
              onClick={() => {
                onStartCampaign(lvl.level);
                onClose();
              }}
              className={`flex flex-col justify-between rounded-2xl border-2 p-3 text-left transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                isCurrent
                  ? "border-[var(--cafe-primary)] bg-[var(--cafe-primary)]/10"
                  : unlocked
                    ? "border-[var(--cafe-border)] bg-[var(--cafe-mat)] hover:border-[var(--cafe-primary)]/60"
                    : "border-[var(--cafe-border)] bg-[var(--cafe-mat)]/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[var(--cafe-primary)]">
                  Level {lvl.level}
                </span>
                {unlocked ? (
                  <div className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= stars
                            ? "fill-amber-500 text-amber-500"
                            : "text-[var(--cafe-muted)]/40"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                ) : (
                  <Lock className="h-3.5 w-3.5 text-[var(--cafe-muted)]" aria-hidden="true" />
                )}
              </div>

              <p className="mt-0.5 text-sm font-extrabold">{lvl.name}</p>
              <p className="mt-0.5 text-[11px] text-[var(--cafe-muted)]">{lvl.subtitle}</p>

              <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[var(--cafe-muted)]">
                <span>Goal: {lvl.starThresholds[0]} pts</span>
                {unlocked && (
                  <span className="inline-flex items-center gap-1 font-bold text-[var(--cafe-ink)]">
                    {best > 0 ? `Best ${best}` : "Play"}
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </ModalSheet>
  );
}
