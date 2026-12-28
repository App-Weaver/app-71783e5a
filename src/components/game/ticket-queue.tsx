"use client";

import { CheckCircle2, Flame, Snowflake, Sparkles, Star } from "lucide-react";
import { MODIFIER_META, RECIPES } from "@/lib/game/recipes";
import type { OrderTicket } from "@/lib/game/types";

interface TicketQueueProps {
  tickets: OrderTicket[];
  selectedTicketId: string | null;
  onSelectTicket: (id: string) => void;
  isZen: boolean;
  isTutorial?: boolean;
}

export function TicketQueue({
  tickets,
  selectedTicketId,
  onSelectTicket,
  isZen,
  isTutorial = false,
}: TicketQueueProps) {
  if (tickets.length === 0) {
    return (
      <div className="flex h-[106px] items-center justify-center rounded-2xl border border-dashed border-[var(--cafe-border)] bg-[var(--cafe-surface)]/60 px-4 text-center">
        <p className="text-xs font-medium text-[var(--cafe-muted)]">
          Waiting for next customer order…
        </p>
      </div>
    );
  }

  return (
    <div className="cafe-ticket-rail pt-1.5">
      <div
        className="flex gap-2 overflow-x-auto px-1.5 py-2 -mx-1.5 -my-1.5 snap-x snap-mandatory"
        role="listbox"
        aria-label="Active customer order tickets"
      >
      {tickets.map((ticket) => {
        const recipe = RECIPES[ticket.drinkId];
        const selected = ticket.id === selectedTicketId;
        const ratio = Math.max(0, Math.min(1, ticket.patience / ticket.maxPatience));
        const pct = Math.round(ratio * 100);
        const barColor = isZen
          ? "bg-emerald-500"
          : ratio > 0.5
            ? "bg-emerald-600"
            : ratio > 0.25
              ? "bg-amber-500"
              : "bg-red-600";
        const isUrgent = !isZen && ratio <= 0.25;

        return (
          <button
            key={ticket.id}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onSelectTicket(ticket.id)}
            className={`${
              selected && isTutorial ? "animate-ticket-pop-glow" : "animate-ticket-pop"
            } snap-start relative flex min-w-[162px] max-w-[196px] shrink-0 flex-col justify-between rounded-xl border-2 p-2.5 text-left transition-all duration-150 active:scale-[0.98] ${
              selected
                ? isTutorial
                  ? "border-emerald-500 bg-[var(--cafe-surface)] shadow-md ring-2 ring-emerald-500/45"
                  : "border-[var(--cafe-primary)] bg-[var(--cafe-surface)] shadow-md ring-2 ring-[var(--cafe-primary)]/25"
                : "border-[var(--cafe-border)] bg-[var(--cafe-surface)]/85 hover:border-[var(--cafe-primary)]/50"
            } ${isUrgent ? "animate-urgent-pulse" : ""}`}
          >
            {/* Header row */}
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 min-w-0">
                <span className="truncate text-[11px] font-semibold text-[var(--cafe-muted)]">
                  {ticket.customerName}
                </span>
                {ticket.isRushBonus && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-extrabold text-amber-800"
                    title="Bonus tip ticket"
                  >
                    <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-600" aria-hidden="true" />
                    VIP
                  </span>
                )}
              </div>
              {selected && (
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    isTutorial ? "text-emerald-600" : "text-[var(--cafe-primary)]"
                  }`}
                  aria-hidden="true"
                />
              )}
            </div>

            {/* Drink name + Size/Temp */}
            <div className="mt-0.5 flex items-baseline justify-between gap-1.5">
              <span className="font-cafe-display truncate text-sm font-bold leading-tight text-[var(--cafe-ink)]">
                {recipe.shortName}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[var(--cafe-chip)] px-1.5 py-0.5 text-[11px] font-extrabold text-[var(--cafe-ink)]">
                <span>{ticket.size}</span>
                {ticket.temp === "iced" ? (
                  <Snowflake className="h-3 w-3 text-sky-600" aria-hidden="true" />
                ) : (
                  <Flame className="h-3 w-3 text-amber-600" aria-hidden="true" />
                )}
                <span className="sr-only">{ticket.temp}</span>
              </span>
            </div>

            {/* Modifiers */}
            <div className="mt-1.5 flex min-h-[20px] flex-wrap gap-1">
              {ticket.modifiers.length === 0 ? (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[var(--cafe-muted)]">
                  {recipe.specialty ? (
                    <>
                      <Sparkles className="h-2.5 w-2.5 text-amber-600" aria-hidden="true" />
                      Signature build
                    </>
                  ) : (
                    "Standard build"
                  )}
                </span>
              ) : (
                ticket.modifiers.map((mod) => (
                  <span
                    key={mod}
                    className="rounded bg-[var(--cafe-primary)]/12 px-1.5 py-0.5 text-[10px] font-bold text-[var(--cafe-ink)]"
                  >
                    + {MODIFIER_META[mod].shortLabel}
                  </span>
                ))
              )}
            </div>

            {/* Patience bar */}
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
              <div
                className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                style={{ width: `${isZen ? 100 : pct}%` }}
              />
            </div>
          </button>
        );
      })}
      </div>
    </div>
  );
}
