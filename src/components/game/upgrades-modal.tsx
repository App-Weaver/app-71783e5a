"use client";

import { useState } from "react";
import { Check, Coins, Palette, Sparkles, Wrench } from "lucide-react";
import type { PlayerProgress, ThemeId, UpgradeId } from "@/lib/game/types";
import { THEMES, UPGRADES } from "@/lib/game/upgrades";
import { ModalSheet } from "./modal-sheet";

interface UpgradesModalProps {
  open: boolean;
  onClose: () => void;
  progress: PlayerProgress;
  onBuyUpgrade: (id: UpgradeId) => void;
  onBuyOrSelectTheme: (id: ThemeId) => void;
}

export function UpgradesModal({
  open,
  onClose,
  progress,
  onBuyUpgrade,
  onBuyOrSelectTheme,
}: UpgradesModalProps) {
  const [tab, setTab] = useState<"equipment" | "themes">("equipment");

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Cafe Upgrades Shop"
      subtitle="Permanent equipment, menu & counter themes"
      maxWidthClass="md:max-w-xl"
    >
      {/* Wallet + Subtabs */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3.5 py-1.5 text-sm font-extrabold text-amber-800">
          <Coins className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <span>{progress.coins.toLocaleString()} coins</span>
        </div>

        <div className="flex rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-1">
          <button
            type="button"
            onClick={() => setTab("equipment")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              tab === "equipment"
                ? "bg-[var(--cafe-primary)] text-white"
                : "text-[var(--cafe-ink)]"
            }`}
          >
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            Equipment
          </button>
          <button
            type="button"
            onClick={() => setTab("themes")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              tab === "themes"
                ? "bg-[var(--cafe-primary)] text-white"
                : "text-[var(--cafe-ink)]"
            }`}
          >
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            Themes
          </button>
        </div>
      </div>

      {tab === "equipment" ? (
        <div className="space-y-2.5">
          {UPGRADES.map((upg) => {
            const tier = progress.upgrades[upg.id] ?? 0;
            const maxed = tier >= upg.maxTier;
            const nextCost = maxed ? 0 : upg.costs[tier];
            const canAfford = !maxed && progress.coins >= nextCost;
            const currentDesc = maxed
              ? upg.descriptions[upg.maxTier - 1]
              : upg.descriptions[tier];

            return (
              <div
                key={upg.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold">{upg.name}</span>
                    <span className="rounded-md bg-[var(--cafe-surface)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--cafe-muted)]">
                      {upg.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--cafe-primary)]">
                    {maxed
                      ? `Maxed: ${upg.tierNames[upg.maxTier - 1]}`
                      : `Next: ${upg.tierNames[tier]}`}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--cafe-muted)]">{currentDesc}</p>
                  <div className="mt-2 flex items-center gap-1">
                    {Array.from({ length: upg.maxTier }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-6 rounded-full ${
                          idx < tier ? "bg-emerald-600" : "bg-black/15"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={maxed || !canAfford}
                  onClick={() => onBuyUpgrade(upg.id)}
                  className={`min-h-[44px] shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold transition-all active:scale-[0.97] ${
                    maxed
                      ? "bg-emerald-600/15 text-emerald-700"
                      : canAfford
                        ? "bg-[var(--cafe-primary)] text-white shadow-sm hover:brightness-110"
                        : "border border-[var(--cafe-border)] bg-[var(--cafe-surface)] text-[var(--cafe-muted)]"
                  }`}
                >
                  {maxed ? (
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Owned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      {nextCost}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {THEMES.map((theme) => {
            const owned = progress.unlockedThemes.includes(theme.id);
            const active = progress.activeTheme === theme.id;
            const canAfford = progress.coins >= theme.cost;

            return (
              <div
                key={theme.id}
                className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 ${
                  active
                    ? "border-[var(--cafe-primary)] bg-[var(--cafe-primary)]/10"
                    : "border-[var(--cafe-border)] bg-[var(--cafe-mat)]"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold">{theme.name}</span>
                    <div className="flex items-center gap-1">
                      {theme.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--cafe-muted)]">{theme.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrSelectTheme(theme.id)}
                  className={`min-h-[44px] shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold transition-all active:scale-[0.97] ${
                    active
                      ? "bg-emerald-600 text-white"
                      : owned
                        ? "bg-[var(--cafe-primary)] text-white hover:brightness-110"
                        : canAfford
                          ? "bg-[var(--cafe-primary)] text-white hover:brightness-110"
                          : "border border-[var(--cafe-border)] bg-[var(--cafe-surface)] text-[var(--cafe-muted)]"
                  }`}
                >
                  {active ? (
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Active
                    </span>
                  ) : owned ? (
                    "Equip"
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                      {theme.cost}
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ModalSheet>
  );
}
