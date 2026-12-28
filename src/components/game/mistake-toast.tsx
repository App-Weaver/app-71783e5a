"use client";

import { AlertCircle, AlertTriangle } from "lucide-react";

export interface MistakeNotice {
  id: number;
  drinkLabel: string;
  mistakes: string[];
  tone: "miss" | "imperfect";
  accuracy: number;
  durationMs: number;
}

interface MistakeToastProps {
  notice: MistakeNotice | null;
}

export function MistakeToast({ notice }: MistakeToastProps) {
  if (!notice || notice.mistakes.length === 0) return null;

  const isMiss = notice.tone === "miss";
  const visibleMistakes = notice.mistakes.slice(0, 3);
  const extraCount = Math.max(0, notice.mistakes.length - visibleMistakes.length);

  return (
    <div
      key={notice.id}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-14 z-40 flex justify-center px-3 md:top-16"
    >
      <div
        className={`animate-pop-in relative w-full max-w-md overflow-hidden rounded-2xl border-2 px-3.5 py-2.5 shadow-lg backdrop-blur-md ${
          isMiss
            ? "border-red-500/70 bg-red-950/92 text-red-50"
            : "border-amber-500/70 bg-amber-950/92 text-amber-50"
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isMiss ? (
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
              aria-hidden="true"
            />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="truncate">
                {isMiss ? "Wrong drink:" : "Almost:"} {notice.drinkLabel}
              </span>
              <span
                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isMiss ? "bg-red-500/30 text-red-100" : "bg-amber-500/30 text-amber-100"
                }`}
              >
                {notice.accuracy}%
              </span>
            </div>

            <div className="mt-1 flex flex-wrap gap-1">
              {visibleMistakes.map((mistake, idx) => (
                <span
                  key={`${mistake}-${idx}`}
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold leading-tight ${
                    isMiss ? "bg-red-500/25 text-white" : "bg-amber-500/25 text-white"
                  }`}
                >
                  {mistake}
                </span>
              ))}
              {extraCount > 0 && (
                <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[11px] font-semibold text-white/90">
                  +{extraCount} more
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Auto-dismiss timer bar */}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/15">
          <div
            className={`animate-toast-drain h-full origin-left ${
              isMiss ? "bg-red-400" : "bg-amber-400"
            }`}
            style={{ animationDuration: `${notice.durationMs}ms` }}
          />
        </div>
      </div>
    </div>
  );
}
