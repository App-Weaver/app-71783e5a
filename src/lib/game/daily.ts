import { RECIPES } from "./recipes";
import type { CupSize, CupTemp, DrinkId, LevelConfig, ModifierId, OrderTicket } from "./types";

/**
 * Computes YYYY-MM-DD strictly in the user's local timezone (never UTC / toISOString).
 */
export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Milliseconds until 12:00:00.250 AM local time tomorrow.
 */
export function msUntilLocalMidnight(now = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    250,
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
}

export function hashDateSeed(dateKey: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface DailyThemePreset {
  title: string;
  tagline: string;
  drinks: DrinkId[];
  allowedTemps: CupTemp[];
  modifiers: ModifierId[];
  maxModifiers: number;
}

const DAILY_PRESETS: DailyThemePreset[] = [
  {
    title: "Oat Milk Craze",
    tagline: "Plant-based regulars & vanilla lattes all morning",
    drinks: ["latte", "cappuccino", "americano", "mocha"],
    allowedTemps: ["hot", "iced"],
    modifiers: ["oat_milk", "vanilla", "extra_shot", "sugar"],
    maxModifiers: 2,
  },
  {
    title: "Iced Coffee Wave",
    tagline: "Sun is out — Cold Brews & iced classics nonstop",
    drinks: ["cold_brew", "latte", "americano", "mocha"],
    allowedTemps: ["iced"],
    modifiers: ["caramel", "vanilla", "oat_milk", "creamer", "whip"],
    maxModifiers: 2,
  },
  {
    title: "Double Shot Express",
    tagline: "Sleepy commuters want bold espresso & fast pours",
    drinks: ["americano", "latte", "cappuccino", "black_coffee"],
    allowedTemps: ["hot", "iced"],
    modifiers: ["extra_shot", "sugar", "creamer", "hazelnut"],
    maxModifiers: 2,
  },
  {
    title: "Sweet Tooth Social",
    tagline: "Mocha, caramel, hazelnut & whipped cream galore",
    drinks: ["mocha", "latte", "cold_brew", "cappuccino"],
    allowedTemps: ["hot", "iced"],
    modifiers: ["caramel", "hazelnut", "vanilla", "whip", "almond_milk"],
    maxModifiers: 2,
  },
  {
    title: "Roaster's Tasting",
    tagline: "Full cafe menu with surprise custom orders",
    drinks: ["black_coffee", "americano", "latte", "cappuccino", "cold_brew", "mocha"],
    allowedTemps: ["hot", "iced"],
    modifiers: ["oat_milk", "almond_milk", "extra_shot", "caramel", "vanilla", "sugar"],
    maxModifiers: 2,
  },
];

export interface DailyShiftConfig extends LevelConfig {
  dateKey: string;
  dailyTitle: string;
  dailyTagline: string;
}

export function getDailyShiftConfig(dateKey: string): DailyShiftConfig {
  const seed = hashDateSeed(`brew-rush-daily-${dateKey}`);
  const preset = DAILY_PRESETS[seed % DAILY_PRESETS.length];

  return {
    level: 0,
    dateKey,
    dailyTitle: preset.title,
    dailyTagline: preset.tagline,
    name: `Daily Shift: ${preset.title}`,
    subtitle: preset.tagline,
    durationSec: 110,
    maxTickets: 4,
    spawnIntervalSec: 8,
    basePatienceSec: 40,
    drinks: preset.drinks,
    allowedSizes: ["S", "M", "L"],
    allowedTemps: preset.allowedTemps,
    modifiers: preset.modifiers,
    maxModifiersPerOrder: preset.maxModifiers,
    starThresholds: [1350, 2300, 3400],
    completionBonusCoins: 140,
    walkoutLimit: 3,
  };
}

const CUSTOMER_NAMES = [
  "Maya",
  "Leo",
  "Chloe",
  "Sam",
  "Nora",
  "Eli",
  "Zoe",
  "Kai",
  "Mila",
  "Owen",
  "Aria",
  "Finn",
  "Ruby",
  "Theo",
  "Jade",
  "Liam",
  "Sora",
  "Tess",
  "Max",
  "Ivy",
];

export function generateOrderTicket(
  config: LevelConfig,
  rng: () => number,
  options: {
    hasSpecialtyMenu: boolean;
    patienceDrainMult: number;
    ticketIndex: number;
  },
): OrderTicket {
  const drinkPool: DrinkId[] = [...config.drinks];
  if (options.hasSpecialtyMenu && config.level !== 1) {
    for (const id of ["caramel_macchiato", "hazelnut_breve"] as DrinkId[]) {
      if (!drinkPool.includes(id)) drinkPool.push(id);
    }
  }

  const drinkId = drinkPool[Math.floor(rng() * drinkPool.length)] ?? "latte";
  const recipe = RECIPES[drinkId];

  const validTemps = config.allowedTemps.filter((t) => recipe.allowedTemps.includes(t));
  const temp: CupTemp =
    validTemps.length > 0
      ? validTemps[Math.floor(rng() * validTemps.length)]
      : recipe.allowedTemps[0];

  const size: CupSize =
    config.allowedSizes[Math.floor(rng() * config.allowedSizes.length)] ?? "M";

  const modifiers: ModifierId[] = [];
  if (config.modifiers.length > 0 && config.maxModifiersPerOrder > 0) {
    const modRoll = rng();
    const targetCount =
      modRoll < 0.25
        ? 0
        : Math.min(config.maxModifiersPerOrder, 1 + Math.floor(rng() * config.maxModifiersPerOrder));

    const available = config.modifiers.filter((mod) => {
      // Avoid redundant modifiers already built into the base recipe
      if (mod === "whip" && recipe.defaultWhip) return false;
      if (mod === "mocha" && recipe.defaultSyrups.includes("mocha")) return false;
      if (mod === "vanilla" && recipe.defaultSyrups.includes("vanilla")) return false;
      if (mod === "caramel" && recipe.defaultSyrups.includes("caramel")) return false;
      if (mod === "hazelnut" && recipe.defaultSyrups.includes("hazelnut")) return false;
      if (mod === "extra_shot" && recipe.defaultShots === 0) return false;
      if (mod === "creamer" && recipe.defaultMilk === "creamer") return false;
      return true;
    });

    let hasMilkMod = false;
    for (let i = 0; i < targetCount && available.length > 0; i++) {
      const idx = Math.floor(rng() * available.length);
      const picked = available.splice(idx, 1)[0];
      const isMilk = picked === "oat_milk" || picked === "almond_milk" || picked === "creamer";
      if (isMilk) {
        if (hasMilkMod) continue;
        hasMilkMod = true;
      }
      modifiers.push(picked);
    }
  }

  const complexityBonusSec = modifiers.length * 3.5 + (recipe.specialty ? 4 : 0);
  const maxPatience = Math.round(
    (config.basePatienceSec + complexityBonusSec) / options.patienceDrainMult,
  );
  const customerName =
    CUSTOMER_NAMES[Math.floor(rng() * CUSTOMER_NAMES.length)] ?? "Guest";

  return {
    id: `t-${Date.now()}-${options.ticketIndex}-${Math.floor(rng() * 10000)}`,
    customerName,
    drinkId,
    size,
    temp,
    modifiers,
    maxPatience,
    patience: maxPatience,
    createdAt: Date.now(),
    isRushBonus: options.ticketIndex > 0 && options.ticketIndex % 5 === 0,
  };
}

export function buildShareableResultText(params: {
  dateKey: string;
  dailyTitle: string;
  score: number;
  accuracy: number;
  drinksServed: number;
  serveHistory: ("perfect" | "good" | "miss" | "walkout")[];
}): string {
  const symbols = params.serveHistory
    .slice(0, 20)
    .map((s) => (s === "perfect" ? "☕" : s === "good" ? "✓" : s === "miss" ? "✕" : "⏳"))
    .join("");
  return [
    `Brew Rush Daily (${params.dateKey}) — ${params.dailyTitle}`,
    `Score: ${params.score.toLocaleString()} | ${params.drinksServed} drinks | ${params.accuracy}% accuracy`,
    symbols || "☕",
  ].join("\n");
}
