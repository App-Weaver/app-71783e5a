"use client";

import { Coffee, Flame, Snowflake, Sparkles } from "lucide-react";
import { RECIPE_LIST } from "@/lib/game/recipes";
import { ModalSheet } from "./modal-sheet";

interface RecipeSheetProps {
  open: boolean;
  onClose: () => void;
  hasSpecialtyMenu: boolean;
}

export function RecipeSheet({ open, onClose, hasSpecialtyMenu }: RecipeSheetProps) {
  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Barista Recipe Sheet"
      subtitle="Standard cafe builds · Iced orders always need an Ice Scoop"
    >
      <div className="space-y-2.5">
        {RECIPE_LIST.map((recipe) => {
          const locked = Boolean(recipe.specialty && !hasSpecialtyMenu);
          return (
            <div
              key={recipe.id}
              className={`rounded-2xl border p-3 ${
                locked
                  ? "border-dashed border-[var(--cafe-border)] opacity-60"
                  : "border-[var(--cafe-border)] bg-[var(--cafe-mat)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Coffee className="h-4 w-4 text-[var(--cafe-primary)]" aria-hidden="true" />
                  <span className="text-sm font-extrabold">{recipe.name}</span>
                  {recipe.specialty && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                      {locked ? "Shop Unlock" : "Specialty"}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[11px] font-bold text-[var(--cafe-muted)]">
                  {recipe.allowedTemps.includes("hot") && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[var(--cafe-surface)] px-1.5 py-0.5">
                      <Flame className="h-3 w-3 text-amber-600" aria-hidden="true" />
                      Hot
                    </span>
                  )}
                  {recipe.allowedTemps.includes("iced") && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[var(--cafe-surface)] px-1.5 py-0.5">
                      <Snowflake className="h-3 w-3 text-sky-600" aria-hidden="true" />
                      Iced
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[var(--cafe-ink)]/85">
                {recipe.summary}
              </p>
            </div>
          );
        })}

        <div className="rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-surface)] p-3 text-xs text-[var(--cafe-muted)]">
          <p className="font-bold text-[var(--cafe-ink)]">Modifier Rules</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>
              <strong>Oat / Almond / Creamer</strong> replaces Whole Milk (or adds milk if drink
              had none).
            </li>
            <li>
              <strong>+1 Shot</strong> adds one extra Espresso shot to the recipe.
            </li>
            <li>
              <strong>Iced orders</strong> require both an Iced Cup and an Ice Scoop.
            </li>
          </ul>
        </div>
      </div>
    </ModalSheet>
  );
}
