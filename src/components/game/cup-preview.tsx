"use client";

import { Flame, Snowflake, Sparkles } from "lucide-react";
import { MILK_LABELS, SIZE_LABELS, SYRUP_LABELS } from "@/lib/game/recipes";
import type { CupState, MilkType, SyrupType } from "@/lib/game/types";

interface Particle {
  id: number;
  dx: number;
  dy: number;
  color: string;
}

interface CupPreviewProps {
  cup: CupState;
  brewingLabel: string | null;
  feedbackBanner: {
    id: number;
    text: string;
    subtext?: string;
    tone: "perfect" | "good" | "error";
  } | null;
  particles: Particle[];
  shake: boolean;
  hitStop: boolean;
}

const MILK_COLORS: Record<MilkType, string> = {
  whole: "#FBF5EA",
  oat: "#ECDEC5",
  almond: "#F3E8D6",
  creamer: "#FFF9E8",
};

const SYRUP_COLORS: Record<SyrupType, string> = {
  vanilla: "#E7C16B",
  caramel: "#C87223",
  hazelnut: "#98582B",
  mocha: "#4C2415",
};

export function CupPreview({
  cup,
  brewingLabel,
  feedbackBanner,
  particles,
  shake,
  hitStop,
}: CupPreviewProps) {
  const hasCup = cup.size !== null && cup.temp !== null;
  const isIced = cup.temp === "iced";

  // Cup dimensions scale cleanly by size
  const scale = cup.size === "S" ? 0.86 : cup.size === "L" ? 1.08 : 0.97;

  // Build liquid layers from bottom to top (percentages of cup interior height = 112px)
  const layers: { key: string; height: number; color: string }[] = [];

  if (cup.syrups.length > 0) {
    cup.syrups.forEach((s, idx) => {
      layers.push({
        key: `syrup-${s}-${idx}`,
        height: 10,
        color: SYRUP_COLORS[s],
      });
    });
  }

  if (cup.espressoShots > 0) {
    layers.push({
      key: "espresso",
      height: Math.min(48, 22 * cup.espressoShots),
      color: "#2E150A",
    });
  }

  if (cup.dripCoffee) {
    layers.push({
      key: "drip",
      height: 68,
      color: "#43200F",
    });
  }

  if (cup.coldBrew) {
    layers.push({
      key: "cold_brew",
      height: 68,
      color: "#33170B",
    });
  }

  if (cup.hotWater) {
    layers.push({
      key: "water",
      height: 44,
      color: "#6C3B1F",
    });
  }

  if (cup.milk) {
    layers.push({
      key: `milk-${cup.milk}`,
      height: 48,
      color: MILK_COLORS[cup.milk],
    });
  }

  const totalRawHeight = layers.reduce((sum, l) => sum + l.height, 0);
  const maxLiquidHeight = cup.steamedFoam ? 88 : 102;
  const ratio = totalRawHeight > maxLiquidHeight ? maxLiquidHeight / totalRawHeight : 1;

  let currentY = 166; // interior bottom of cup in SVG viewBox
  const positionedLayers = layers.map((l) => {
    const h = Math.max(6, Math.round(l.height * ratio));
    currentY -= h;
    return { ...l, y: currentY, h };
  });

  const hasHotLiquid =
    !isIced &&
    (cup.espressoShots > 0 || cup.dripCoffee || cup.hotWater || cup.milk !== null);

  // Ingredient chips for instant scannability
  const chips: string[] = [];
  if (cup.espressoShots > 0) chips.push(`${cup.espressoShots}× Espresso`);
  if (cup.dripCoffee) chips.push("Drip");
  if (cup.coldBrew) chips.push("Cold Brew");
  if (cup.hotWater) chips.push("Hot Water");
  if (cup.milk) chips.push(MILK_LABELS[cup.milk]);
  if (cup.steamedFoam) chips.push("Foam");
  if (cup.ice) chips.push("Ice");
  cup.syrups.forEach((s) => chips.push(SYRUP_LABELS[s]));
  if (cup.sugar > 0) chips.push("Sugar");
  if (cup.whip) chips.push("Whip");

  return (
    <div
      className={`cafe-wood-counter relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 border-[var(--cafe-border)] px-3 py-3 transition-transform ${
        shake ? "animate-micro-shake" : ""
      } ${hitStop ? "scale-[1.015]" : ""}`}
    >
      {/* Subtle brass corner studs for espresso bar counter feel */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[var(--cafe-brass)]/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-[var(--cafe-brass)]/70"
      />
      {/* Warm woven coaster beneath cup */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 h-5 w-36 rounded-full border border-[var(--cafe-brass)]/35 bg-[var(--cafe-surface)]/45 shadow-inner"
      />
      {/* Floating feedback banner */}
      {feedbackBanner && (
        <div
          key={feedbackBanner.id}
          className={`pointer-events-none absolute top-2 z-20 rounded-full px-3.5 py-1 text-center text-xs font-bold shadow-md animate-pop-in ${
            feedbackBanner.tone === "perfect"
              ? "bg-emerald-700 text-white"
              : feedbackBanner.tone === "good"
                ? "bg-amber-600 text-white"
                : "bg-red-700 text-white"
          }`}
        >
          <span>{feedbackBanner.text}</span>
          {feedbackBanner.subtext && (
            <span className="ml-1.5 font-medium opacity-90">{feedbackBanner.subtext}</span>
          )}
        </div>
      )}

      {/* Particle burst layer */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-particle-burst absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full"
            style={
              {
                backgroundColor: p.color,
                "--dx": `${p.dx}px`,
                "--dy": `${p.dy}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Cup stage */}
      <div className="relative flex h-[156px] w-full items-center justify-center sm:h-[178px]">
        {!hasCup ? (
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex h-24 w-20 items-center justify-center rounded-b-2xl rounded-t-md border-2 border-dashed border-[var(--cafe-muted)]/45 bg-[var(--cafe-surface)]/40">
              <span className="text-xs font-semibold text-[var(--cafe-muted)]">
                Pick Cup
              </span>
            </div>
            <p className="text-[11px] font-medium text-[var(--cafe-muted)]">
              Choose Size &amp; Hot/Iced below
            </p>
          </div>
        ) : (
          <div
            className="relative flex items-center justify-center transition-transform duration-200 ease-out"
            style={{ transform: `scale(${scale})` }}
          >
            <svg
              viewBox="0 0 160 190"
              className="h-[150px] w-[132px] drop-shadow-md sm:h-[172px] sm:w-[148px]"
              role="img"
              aria-label={`${SIZE_LABELS[cup.size!]} ${isIced ? "Iced" : "Hot"} cup preview`}
            >
              <defs>
                <clipPath id="brew-cup-interior">
                  <path d="M36 52 L124 52 L114 166 Q113 172 106 172 L54 172 Q47 172 46 166 Z" />
                </clipPath>
              </defs>

              {/* Rising steam for hot drinks */}
              {hasHotLiquid && (
                <g className="animate-steam opacity-75" stroke="#B45309" strokeWidth="2.5" fill="none" strokeLinecap="round">
                  <path d="M62 38 Q56 26 64 16" />
                  <path d="M80 34 Q86 22 78 10" />
                  <path d="M98 38 Q92 26 100 16" />
                </g>
              )}

              {/* Whipped cream peak */}
              {cup.whip && (
                <g className="animate-pop-in">
                  <path
                    d="M44 52 Q48 28 80 20 Q112 28 116 52 Z"
                    fill="#FFFDF9"
                    stroke="#E5D8C5"
                    strokeWidth="2"
                  />
                  <path
                    d="M58 44 Q80 32 102 44"
                    fill="none"
                    stroke={
                      cup.syrups.includes("caramel")
                        ? "#C87223"
                        : cup.syrups.includes("mocha")
                          ? "#4C2415"
                          : "#EBDCC5"
                    }
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Cup body background */}
              <path
                d="M34 50 L126 50 L115 167 Q114 174 106 174 L54 174 Q46 174 45 167 Z"
                fill={isIced ? "rgba(235, 248, 255, 0.52)" : "#FFFBF4"}
                stroke={isIced ? "#93C5FD" : "#7C4D2B"}
                strokeWidth="3"
              />

              {/* Clipped liquid & ice interior */}
              <g clipPath="url(#brew-cup-interior)">
                {positionedLayers.map((layer) => (
                  <rect
                    key={layer.key}
                    x="32"
                    y={layer.y}
                    width="96"
                    height={layer.h + 2}
                    fill={layer.color}
                    className="transition-all duration-300 ease-out"
                  />
                ))}

                {/* Steamed Foam Dome */}
                {cup.steamedFoam && (
                  <g className="transition-all duration-300">
                    <rect
                      x="32"
                      y={Math.max(52, currentY - 16)}
                      width="96"
                      height="18"
                      rx="6"
                      fill="#FFFBF2"
                    />
                    <circle cx="58" cy={Math.max(58, currentY - 8)} r="2.5" fill="#E9DAC3" />
                    <circle cx="78" cy={Math.max(60, currentY - 6)} r="2" fill="#E9DAC3" />
                    <circle cx="98" cy={Math.max(58, currentY - 8)} r="2.5" fill="#E9DAC3" />
                  </g>
                )}

                {/* Ice cubes */}
                {cup.ice && (
                  <g className="animate-pop-in">
                    <rect
                      x="48"
                      y="64"
                      width="20"
                      height="18"
                      rx="4"
                      transform="rotate(-12 58 73)"
                      fill="rgba(224, 244, 255, 0.72)"
                      stroke="#BAE6FD"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="76"
                      y="59"
                      width="20"
                      height="18"
                      rx="4"
                      transform="rotate(14 86 68)"
                      fill="rgba(224, 244, 255, 0.72)"
                      stroke="#BAE6FD"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="63"
                      y="82"
                      width="19"
                      height="17"
                      rx="4"
                      transform="rotate(6 72 90)"
                      fill="rgba(224, 244, 255, 0.65)"
                      stroke="#BAE6FD"
                      strokeWidth="1.5"
                    />
                  </g>
                )}

                {/* Sugar sparkles */}
                {cup.sugar > 0 && (
                  <g fill="#FFFFFF" opacity="0.9">
                    <circle cx="62" cy="148" r="2" />
                    <circle cx="75" cy="154" r="2.2" />
                    <circle cx="88" cy="146" r="1.8" />
                    <circle cx="97" cy="155" r="2" />
                  </g>
                )}
              </g>

              {/* Kraft sleeve on hot cup */}
              {!isIced && (
                <g opacity="0.88">
                  <path
                    d="M39 95 L121 95 L117 136 L43 136 Z"
                    fill="#D8A776"
                    stroke="#8B5A2B"
                    strokeWidth="1.5"
                  />
                  <circle cx="80" cy="115" r="10" fill="#3B2314" opacity="0.85" />
                  <text
                    x="80"
                    y="119"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#FAF4EC"
                  >
                    {cup.size}
                  </text>
                </g>
              )}

              {/* Iced cup size badge */}
              {isIced && (
                <g>
                  <circle cx="80" cy="126" r="11" fill="#0369A1" opacity="0.88" />
                  <text
                    x="80"
                    y="130"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="800"
                    fill="#FFFFFF"
                  >
                    {cup.size}
                  </text>
                </g>
              )}

              {/* Cup rim */}
              <rect
                x="28"
                y="45"
                width="104"
                height="9"
                rx="4.5"
                fill={isIced ? "#E0F2FE" : "#F3E8D8"}
                stroke={isIced ? "#38BDF8" : "#7C4D2B"}
                strokeWidth="2.5"
              />
            </svg>

            {/* Cup size & temp pill */}
            <div className="absolute -right-2 top-1 flex items-center gap-1 rounded-full border border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-2 py-0.5 text-[11px] font-bold shadow-sm">
              {isIced ? (
                <Snowflake className="h-3 w-3 text-sky-600" aria-hidden="true" />
              ) : (
                <Flame className="h-3 w-3 text-amber-600" aria-hidden="true" />
              )}
              <span>
                {cup.size} · {isIced ? "Iced" : "Hot"}
              </span>
            </div>
          </div>
        )}

        {/* Brewing indicator */}
        {brewingLabel && (
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-[var(--cafe-primary)] px-3 py-1 text-[11px] font-bold text-white shadow-sm animate-pulse">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            <span>{brewingLabel}…</span>
          </div>
        )}
      </div>

      {/* Live ingredients strip */}
      <div className="mt-1 flex min-h-[24px] flex-wrap items-center justify-center gap-1">
        {chips.length === 0 ? (
          <span className="text-[11px] text-[var(--cafe-muted)]">
            {hasCup ? "Empty cup — add brews, milk & syrups" : "Station mat ready"}
          </span>
        ) : (
          chips.map((label, idx) => (
            <span
              key={`${label}-${idx}`}
              className="rounded-md border border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--cafe-ink)]"
            >
              {label}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
