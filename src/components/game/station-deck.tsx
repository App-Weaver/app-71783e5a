"use client";

import {
  Coffee,
  CupSoda,
  Droplets,
  Flame,
  Milk,
  Send,
  Snowflake,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  CupSize,
  CupState,
  CupTemp,
  MilkType,
  StationTab,
  SyrupType,
} from "@/lib/game/types";

interface StationDeckProps {
  activeTab: StationTab;
  onChangeTab: (tab: StationTab) => void;
  cup: CupState;
  isBrewing: boolean;
  canServe: boolean;
  isTutorial?: boolean;
  hintTab: StationTab | "serve" | null;
  hintTarget: string | null;
  hintText: string | null;
  onSelectSize: (size: CupSize) => void;
  onSelectTemp: (temp: CupTemp) => void;
  onAddEspresso: () => void;
  onToggleDrip: () => void;
  onToggleColdBrew: () => void;
  onToggleHotWater: () => void;
  onSelectMilk: (milk: MilkType) => void;
  onToggleFoam: () => void;
  onToggleIce: () => void;
  onToggleSyrup: (syrup: SyrupType) => void;
  onAddSugar: () => void;
  onToggleWhip: () => void;
  onServe: () => void;
  onDump: () => void;
}

const TABS: { id: StationTab; label: string; keyHint: string }[] = [
  { id: "cups", label: "Cups", keyHint: "1" },
  { id: "brewers", label: "Brewers", keyHint: "2" },
  { id: "milk_ice", label: "Milk & Ice", keyHint: "3" },
  { id: "syrups", label: "Syrups", keyHint: "4" },
];

export function StationDeck(props: StationDeckProps) {
  const {
    activeTab,
    onChangeTab,
    cup,
    isBrewing,
    canServe,
    isTutorial = false,
    hintTab,
    hintTarget,
    hintText,
    onSelectSize,
    onSelectTemp,
    onAddEspresso,
    onToggleDrip,
    onToggleColdBrew,
    onToggleHotWater,
    onSelectMilk,
    onToggleFoam,
    onToggleIce,
    onToggleSyrup,
    onAddSugar,
    onToggleWhip,
    onServe,
    onDump,
  } = props;

  const hasCup = cup.size !== null && cup.temp !== null;

  const cupCount = (cup.size ? 1 : 0) + (cup.temp ? 1 : 0);
  const brewCount =
    cup.espressoShots +
    (cup.dripCoffee ? 1 : 0) +
    (cup.coldBrew ? 1 : 0) +
    (cup.hotWater ? 1 : 0);
  const milkCount = (cup.milk ? 1 : 0) + (cup.steamedFoam ? 1 : 0) + (cup.ice ? 1 : 0);
  const syrupCount = cup.syrups.length + (cup.sugar > 0 ? 1 : 0) + (cup.whip ? 1 : 0);

  const tabCounts: Record<StationTab, number> = {
    cups: cupCount,
    brewers: brewCount,
    milk_ice: milkCount,
    syrups: syrupCount,
  };

  const btnBase =
    "min-h-[46px] min-w-[44px] flex items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-bold transition-all duration-150 active:scale-[0.96] disabled:opacity-45 disabled:cursor-not-allowed select-none";
  const btnIdle =
    "border-[var(--cafe-border)] bg-[var(--cafe-surface)] text-[var(--cafe-ink)] hover:border-[var(--cafe-primary)]/60";
  const btnActive =
    "border-[var(--cafe-primary)] bg-[var(--cafe-primary)] text-white shadow-sm";
  const hintRing = (id: string) =>
    hintTarget === id
      ? "border-emerald-500 ring-2 ring-emerald-500/45 animate-tutorial-glow"
      : "";

  const renderCupsStation = () => (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        {(["S", "M", "L"] as CupSize[]).map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => onSelectSize(size)}
            className={`${btnBase} ${cup.size === size ? btnActive : btnIdle} ${hintRing(`size:${size}`)}`}
          >
            <CupSoda className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{size === "S" ? "Small" : size === "M" ? "Medium" : "Large"}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onSelectTemp("hot")}
          className={`${btnBase} ${cup.temp === "hot" ? btnActive : btnIdle} ${hintRing("temp:hot")}`}
        >
          <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Hot Cup</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectTemp("iced")}
          className={`${btnBase} ${
            cup.temp === "iced"
              ? "border-sky-600 bg-sky-600 text-white shadow-sm"
              : btnIdle
          } ${hintRing("temp:iced")}`}
        >
          <Snowflake className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Iced Cup</span>
        </button>
      </div>
    </div>
  );

  const renderBrewersStation = () => (
    <div className="grid grid-cols-2 gap-2">
      <button
        type="button"
        disabled={!hasCup || isBrewing || cup.espressoShots >= 3}
        onClick={onAddEspresso}
        className={`${btnBase} ${cup.espressoShots > 0 ? btnActive : btnIdle} ${hintRing("brew:espresso")}`}
      >
        <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Espresso {cup.espressoShots > 0 ? `(${cup.espressoShots}×)` : "+1"}
        </span>
      </button>
      <button
        type="button"
        disabled={!hasCup || isBrewing}
        onClick={onToggleDrip}
        className={`${btnBase} ${cup.dripCoffee ? btnActive : btnIdle} ${hintRing("brew:drip")}`}
      >
        <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Drip Coffee</span>
      </button>
      <button
        type="button"
        disabled={!hasCup || isBrewing}
        onClick={onToggleColdBrew}
        className={`${btnBase} ${cup.coldBrew ? btnActive : btnIdle} ${hintRing("brew:cold_brew")}`}
      >
        <Droplets className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Cold Brew Tap</span>
      </button>
      <button
        type="button"
        disabled={!hasCup || isBrewing}
        onClick={onToggleHotWater}
        className={`${btnBase} ${cup.hotWater ? btnActive : btnIdle} ${hintRing("brew:hot_water")}`}
      >
        <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Hot Water</span>
      </button>
    </div>
  );

  const renderMilkIceStation = () => (
    <div className="grid grid-cols-3 gap-2">
      {(
        [
          ["whole", "Whole"],
          ["oat", "Oat Milk"],
          ["almond", "Almond"],
          ["creamer", "Creamer"],
        ] as [MilkType, string][]
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          disabled={!hasCup}
          onClick={() => onSelectMilk(id)}
          className={`${btnBase} ${cup.milk === id ? btnActive : btnIdle} ${hintRing(`milk:${id}`)}`}
        >
          <Milk className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{label}</span>
        </button>
      ))}
      <button
        type="button"
        disabled={!hasCup}
        onClick={onToggleFoam}
        className={`${btnBase} ${cup.steamedFoam ? btnActive : btnIdle} ${hintRing("extra:foam")}`}
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Foam</span>
      </button>
      <button
        type="button"
        disabled={!hasCup}
        onClick={onToggleIce}
        className={`${btnBase} ${
          cup.ice ? "border-sky-600 bg-sky-600 text-white shadow-sm" : btnIdle
        } ${hintRing("extra:ice")}`}
      >
        <Snowflake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Ice Scoop</span>
      </button>
    </div>
  );

  const renderSyrupsStation = () => (
    <div className="grid grid-cols-3 gap-2">
      {(
        [
          ["vanilla", "Vanilla"],
          ["caramel", "Caramel"],
          ["hazelnut", "Hazelnut"],
          ["mocha", "Mocha"],
        ] as [SyrupType, string][]
      ).map(([id, label]) => {
        const active = cup.syrups.includes(id);
        return (
          <button
            key={id}
            type="button"
            disabled={!hasCup}
            onClick={() => onToggleSyrup(id)}
            className={`${btnBase} ${active ? btnActive : btnIdle} ${hintRing(`syrup:${id}`)}`}
          >
            <Droplets className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </button>
        );
      })}
      <button
        type="button"
        disabled={!hasCup}
        onClick={onAddSugar}
        className={`${btnBase} ${cup.sugar > 0 ? btnActive : btnIdle} ${hintRing("extra:sugar")}`}
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Sugar {cup.sugar > 0 ? "✓" : ""}</span>
      </button>
      <button
        type="button"
        disabled={!hasCup}
        onClick={onToggleWhip}
        className={`${btnBase} ${cup.whip ? btnActive : btnIdle} ${hintRing("extra:whip")}`}
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Whip</span>
      </button>
    </div>
  );

  return (
    <div className="flex flex-col gap-2.5">
      {/* Diegetic onboarding hint strip (non-modal, subtle) */}
      {hintText && (
        <div
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-center text-xs font-bold ${
            isTutorial
              ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
              : "bg-[var(--cafe-primary)]/12 text-[var(--cafe-primary)]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Next step: {hintText}</span>
        </div>
      )}

      {/* Mobile tabbed station deck (< 768px) */}
      <div className="flex flex-col gap-2 md:hidden">
        <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="Cafe stations">
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            const isHinted = hintTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onChangeTab(tab.id)}
                className={`relative min-h-[44px] rounded-xl border-2 px-1.5 py-1.5 text-[11px] font-extrabold transition-all active:scale-[0.97] ${
                  isTutorial && isHinted
                    ? isSelected
                      ? "border-emerald-500 bg-[var(--cafe-primary)] text-white ring-2 ring-emerald-500/45 shadow-sm animate-tutorial-glow"
                      : "border-emerald-500 bg-emerald-500/10 text-emerald-700 ring-2 ring-emerald-500/45 animate-tutorial-glow"
                    : isSelected
                      ? "border-[var(--cafe-primary)] bg-[var(--cafe-primary)] text-white shadow-sm"
                      : isHinted
                        ? "border-[var(--cafe-primary)] bg-[var(--cafe-surface)] text-[var(--cafe-primary)] animate-pulse"
                        : "border-[var(--cafe-border)] bg-[var(--cafe-surface)] text-[var(--cafe-ink)]"
                }`}
              >
                <span className="block truncate">{tab.label}</span>
                {tabCounts[tab.id] > 0 && (
                  <span
                    className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-extrabold ${
                      isSelected
                        ? "bg-white text-[var(--cafe-primary)]"
                        : "bg-[var(--cafe-primary)] text-white"
                    }`}
                  >
                    {tabCounts[tab.id]}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] p-2.5">
          {activeTab === "cups" && renderCupsStation()}
          {activeTab === "brewers" && renderBrewersStation()}
          {activeTab === "milk_ice" && renderMilkIceStation()}
          {activeTab === "syrups" && renderSyrupsStation()}
        </div>
      </div>

      {/* Desktop / Tablet expanded side-by-side console (>= 768px) */}
      <div className="hidden md:grid md:grid-cols-2 md:gap-2.5">
        <div
          className={`rounded-2xl border-2 bg-[var(--cafe-mat)] p-3 transition-all ${
            hintTab === "cups"
              ? isTutorial
                ? "border-emerald-500 ring-2 ring-emerald-500/35 animate-tutorial-glow"
                : "border-[var(--cafe-primary)] ring-2 ring-[var(--cafe-primary)]/20"
              : "border-[var(--cafe-border)]"
          }`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[var(--cafe-muted)]">
            <span>1. Cups</span>
            {cupCount > 0 && <span className="text-[var(--cafe-primary)]">{cupCount} set</span>}
          </div>
          {renderCupsStation()}
        </div>

        <div
          className={`rounded-2xl border-2 bg-[var(--cafe-mat)] p-3 transition-all ${
            hintTab === "brewers"
              ? isTutorial
                ? "border-emerald-500 ring-2 ring-emerald-500/35 animate-tutorial-glow"
                : "border-[var(--cafe-primary)] ring-2 ring-[var(--cafe-primary)]/20"
              : "border-[var(--cafe-border)]"
          }`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[var(--cafe-muted)]">
            <span>2. Brewers</span>
            {brewCount > 0 && <span className="text-[var(--cafe-primary)]">{brewCount} added</span>}
          </div>
          {renderBrewersStation()}
        </div>

        <div
          className={`rounded-2xl border-2 bg-[var(--cafe-mat)] p-3 transition-all ${
            hintTab === "milk_ice"
              ? isTutorial
                ? "border-emerald-500 ring-2 ring-emerald-500/35 animate-tutorial-glow"
                : "border-[var(--cafe-primary)] ring-2 ring-[var(--cafe-primary)]/20"
              : "border-[var(--cafe-border)]"
          }`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[var(--cafe-muted)]">
            <span>3. Milk &amp; Ice</span>
            {milkCount > 0 && <span className="text-[var(--cafe-primary)]">{milkCount} added</span>}
          </div>
          {renderMilkIceStation()}
        </div>

        <div
          className={`rounded-2xl border-2 bg-[var(--cafe-mat)] p-3 transition-all ${
            hintTab === "syrups"
              ? isTutorial
                ? "border-emerald-500 ring-2 ring-emerald-500/35 animate-tutorial-glow"
                : "border-[var(--cafe-primary)] ring-2 ring-[var(--cafe-primary)]/20"
              : "border-[var(--cafe-border)]"
          }`}
        >
          <div className="mb-2 flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-[var(--cafe-muted)]">
            <span>4. Syrups &amp; Extras</span>
            {syrupCount > 0 && (
              <span className="text-[var(--cafe-primary)]">{syrupCount} added</span>
            )}
          </div>
          {renderSyrupsStation()}
        </div>
      </div>

      {/* Primary Serve & Dump bar (Thumb Zone) */}
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={onDump}
          disabled={!hasCup && brewCount === 0}
          className="flex min-h-[52px] min-w-[84px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-3.5 text-sm font-bold text-[var(--cafe-ink)] transition-all hover:border-red-500/60 hover:text-red-700 active:scale-[0.96] disabled:opacity-40"
          title="Dump cup (Backspace)"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Dump</span>
        </button>

        <button
          type="button"
          onClick={onServe}
          disabled={!canServe || isBrewing}
          className={`flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-5 text-base font-extrabold text-white shadow-md transition-all active:scale-[0.97] disabled:opacity-45 disabled:shadow-none ${
            hintTab === "serve" || hintTarget === "serve"
              ? "bg-emerald-600 ring-4 ring-emerald-500/35 hover:bg-emerald-700 animate-tutorial-glow"
              : "bg-[var(--cafe-primary)] hover:brightness-110"
          }`}
          title="Serve drink (Space / Enter)"
        >
          <Send className="h-5 w-5" aria-hidden="true" />
          <span>Serve Order</span>
        </button>
      </div>
    </div>
  );
}
