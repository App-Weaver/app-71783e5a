import type { PlayerProgress, ThemeDef, ThemeId, UpgradeDef, UpgradeId } from "./types";

export const UPGRADES: UpgradeDef[] = [
  {
    id: "brew_speed",
    name: "Espresso & Brew Speed",
    category: "Speed",
    maxTier: 3,
    costs: [80, 175, 320],
    tierNames: ["Fast Group Head", "Double-Group Espresso", "Rapid Cold Brew & Espresso"],
    descriptions: [
      "Cuts brewer pull time by 30%",
      "Cuts brewer pull time by 55%",
      "Near-instant espresso & cold brew pours (-75%)",
    ],
  },
  {
    id: "cozy_seating",
    name: "Cozy Seating & Music",
    category: "Patience",
    maxTier: 3,
    costs: [75, 160, 290],
    tierNames: ["Cushioned Booths", "Vinyl Lo-Fi Speakers", "Artisan Lounge"],
    descriptions: [
      "Slows customer patience drain by 15%",
      "Slows customer patience drain by 28%",
      "Slows customer patience drain by 40%",
    ],
  },
  {
    id: "prep_counter",
    name: "Bigger Prep Counter",
    category: "Capacity",
    maxTier: 3,
    costs: [95, 200, 360],
    tierNames: ["Wide Bar Mat", "Marble Rail", "Pro Barista Island"],
    descriptions: [
      "+10% combo score bonus & +1 ticket rail slot",
      "+22% combo score bonus & +1 ticket rail slot",
      "+38% combo score bonus & +2 ticket rail slots",
    ],
  },
  {
    id: "tip_jar",
    name: "Tip Jar Upgrade",
    category: "Revenue",
    maxTier: 3,
    costs: [90, 190, 340],
    tierNames: ["Glass Tip Jar", "Hand-Lettered Sign", "VIP Regulars Club"],
    descriptions: [
      "+20% coins earned on every drink",
      "+40% coins earned on every drink",
      "+65% coins earned on every drink",
    ],
  },
  {
    id: "speed_pumps",
    name: "Syrup & Sugar Pumps",
    category: "Convenience",
    maxTier: 2,
    costs: [110, 240],
    tierNames: ["High-Flow Pumps", "Precision Barista Rack"],
    descriptions: [
      "+20% score bonus on modified drinks",
      "+40% score bonus on modified drinks & auto-selects next cup size",
    ],
  },
  {
    id: "auto_trash",
    name: "Auto-Clear Trash",
    category: "Convenience",
    maxTier: 1,
    costs: [130],
    tierNames: ["Under-Counter Rinse Chute"],
    descriptions: ["Instant zero-cooldown Dump + recovers 3 coins on every remake"],
  },
  {
    id: "specialty_menu",
    name: "Specialty Menu Unlock",
    category: "Revenue",
    maxTier: 1,
    costs: [220],
    tierNames: ["Signature Chalkboard"],
    descriptions: [
      "Unlocks high-value Caramel Macchiato & Hazelnut Breve for huge tips!",
    ],
  },
];

export const THEMES: ThemeDef[] = [
  {
    id: "cozy_wood",
    name: "Cozy Wood",
    description: "Warm walnut counter, crema parchment & brass accents.",
    cost: 0,
    swatches: ["#FAF4EC", "#C25E1A", "#3B2314"],
  },
  {
    id: "matcha_minimal",
    name: "Matcha Minimal",
    description: "Soft ceramic ivory, sage matcha & bamboo warmth.",
    cost: 150,
    swatches: ["#F4F7F2", "#2F7D4E", "#1F3327"],
  },
  {
    id: "night_espresso",
    name: "Night Espresso Bar",
    description: "Late-night roast slate, copper glow & amber crema.",
    cost: 240,
    swatches: ["#1C1714", "#D97706", "#F7EFE5"],
  },
];

export function getThemeDef(id: ThemeId): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function getUpgradeEffects(upgrades: Record<UpgradeId, number>) {
  const brewTier = upgrades.brew_speed ?? 0;
  const seatTier = upgrades.cozy_seating ?? 0;
  const counterTier = upgrades.prep_counter ?? 0;
  const tipTier = upgrades.tip_jar ?? 0;
  const pumpTier = upgrades.speed_pumps ?? 0;
  const trashTier = upgrades.auto_trash ?? 0;
  const specialtyTier = upgrades.specialty_menu ?? 0;

  const brewCooldownMs = [700, 480, 300, 140][Math.min(3, brewTier)] ?? 700;
  const patienceDrainMult = [1.0, 0.85, 0.72, 0.6][Math.min(3, seatTier)] ?? 1.0;
  const extraTicketSlots = [0, 1, 1, 2][Math.min(3, counterTier)] ?? 0;
  const comboBonusMultiplier = [1.0, 1.1, 1.22, 1.38][Math.min(3, counterTier)] ?? 1.0;
  const tipMultiplier = [1.0, 1.2, 1.4, 1.65][Math.min(3, tipTier)] ?? 1.0;
  const modifierSpeedBonus = [0, 0.2, 0.4][Math.min(2, pumpTier)] ?? 0;
  const autoCupSize = pumpTier >= 2;
  const autoTrashRefund = trashTier >= 1 ? 3 : 0;
  const hasSpecialtyMenu = specialtyTier >= 1;

  return {
    brewCooldownMs,
    patienceDrainMult,
    extraTicketSlots,
    comboBonusMultiplier,
    tipMultiplier,
    modifierSpeedBonus,
    autoCupSize,
    autoTrashRefund,
    hasSpecialtyMenu,
  };
}

export interface NextUnlockMilestone {
  label: string;
  cost: number;
  currentCoins: number;
  pct: number;
  canAfford: boolean;
  kind: "upgrade" | "theme";
}

export function getClosestUpcomingUnlock(progress: PlayerProgress): NextUnlockMilestone | null {
  const candidates: { label: string; cost: number; kind: "upgrade" | "theme" }[] = [];

  for (const upg of UPGRADES) {
    const tier = progress.upgrades[upg.id] ?? 0;
    if (tier < upg.maxTier) {
      candidates.push({
        label: upg.tierNames[tier] ?? upg.name,
        cost: upg.costs[tier],
        kind: "upgrade",
      });
    }
  }

  for (const theme of THEMES) {
    if (!progress.unlockedThemes.includes(theme.id) && theme.cost > 0) {
      candidates.push({
        label: `${theme.name} Theme`,
        cost: theme.cost,
        kind: "theme",
      });
    }
  }

  if (candidates.length === 0) return null;

  // Prefer the cheapest unlockable item (closest in remaining coins)
  candidates.sort((a, b) => {
    const remA = Math.max(0, a.cost - progress.coins);
    const remB = Math.max(0, b.cost - progress.coins);
    if (remA !== remB) return remA - remB;
    return a.cost - b.cost;
  });

  const best = candidates[0];
  const pct = Math.min(100, Math.round((progress.coins / best.cost) * 100));
  return {
    label: best.label,
    cost: best.cost,
    currentCoins: progress.coins,
    pct,
    canAfford: progress.coins >= best.cost,
    kind: best.kind,
  };
}
