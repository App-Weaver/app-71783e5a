export type CupSize = "S" | "M" | "L";
export type CupTemp = "hot" | "iced";
export type MilkType = "whole" | "oat" | "almond" | "creamer";
export type SyrupType = "vanilla" | "caramel" | "hazelnut" | "mocha";
export type DrinkId =
  | "black_coffee"
  | "americano"
  | "latte"
  | "cappuccino"
  | "cold_brew"
  | "mocha"
  | "caramel_macchiato"
  | "hazelnut_breve"
  | "flat_white"
  | "cafe_au_lait"
  | "vanilla_cold_brew"
  | "caramel_mocha";

export type ModifierId =
  | "oat_milk"
  | "almond_milk"
  | "creamer"
  | "extra_shot"
  | "vanilla"
  | "caramel"
  | "hazelnut"
  | "mocha"
  | "sugar"
  | "whip";

export type GameMode = "campaign" | "daily" | "zen" | "tutorial";
export type ThemeId = "cozy_wood" | "matcha_minimal" | "night_espresso";
export type StationTab = "cups" | "brewers" | "milk_ice" | "syrups";

export interface CupState {
  size: CupSize | null;
  temp: CupTemp | null;
  espressoShots: number;
  dripCoffee: boolean;
  coldBrew: boolean;
  hotWater: boolean;
  milk: MilkType | null;
  steamedFoam: boolean;
  ice: boolean;
  syrups: SyrupType[];
  sugar: number;
  whip: boolean;
}

export interface OrderTicket {
  id: string;
  customerName: string;
  drinkId: DrinkId;
  size: CupSize;
  temp: CupTemp;
  modifiers: ModifierId[];
  maxPatience: number;
  patience: number;
  createdAt: number;
  isRushBonus?: boolean;
}

export interface DrinkRecipe {
  id: DrinkId;
  name: string;
  shortName: string;
  baseCoins: number;
  baseScore: number;
  allowedTemps: CupTemp[];
  defaultShots: number;
  needsDrip: boolean;
  needsColdBrew: boolean;
  needsHotWater: boolean;
  defaultMilk: MilkType | null;
  needsFoam: boolean;
  defaultSyrups: SyrupType[];
  defaultWhip: boolean;
  specialty?: boolean;
  summary: string;
}

export interface LevelConfig {
  level: number;
  name: string;
  subtitle: string;
  durationSec: number;
  maxTickets: number;
  spawnIntervalSec: number;
  basePatienceSec: number;
  drinks: DrinkId[];
  allowedSizes: CupSize[];
  allowedTemps: CupTemp[];
  modifiers: ModifierId[];
  maxModifiersPerOrder: number;
  starThresholds: [number, number, number];
  completionBonusCoins: number;
  walkoutLimit: number;
}

export type UpgradeId =
  | "brew_speed"
  | "cozy_seating"
  | "prep_counter"
  | "tip_jar"
  | "speed_pumps"
  | "auto_trash"
  | "specialty_menu";

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  category: "Speed" | "Patience" | "Capacity" | "Revenue" | "Convenience";
  maxTier: number;
  costs: number[];
  tierNames: string[];
  descriptions: string[];
}

export interface ThemeDef {
  id: ThemeId;
  name: string;
  description: string;
  cost: number;
  swatches: [string, string, string];
}

export interface PlayerProgress {
  coins: number;
  totalCoinsEarned: number;
  highestUnlockedLevel: number;
  levelStars: Record<number, number>;
  levelHighScores: Record<number, number>;
  allTimeHighScore: number;
  totalDrinksServed: number;
  totalPerfectDrinks: number;
  totalShiftsCompleted: number;
  upgrades: Record<UpgradeId, number>;
  unlockedThemes: ThemeId[];
  activeTheme: ThemeId;
  dailyCompleted: Record<string, { score: number; accuracy: number; drinksServed: number }>;
  tutorialCompleted: boolean;
  muted: boolean;
  hapticsEnabled: boolean;
}

export interface ServeEvaluation {
  accuracy: number;
  isPerfect: boolean;
  isPass: boolean;
  mistakes: string[];
  pointsEarned: number;
  coinsEarned: number;
  speedBonus: number;
  comboBonus: number;
}

export interface ShiftSummary {
  mode: GameMode;
  levelNum: number;
  shiftTitle: string;
  dailyDateKey?: string;
  score: number;
  coinsEarned: number;
  completionBonus: number;
  drinksServed: number;
  perfectDrinks: number;
  mistakesCount: number;
  walkouts: number;
  maxCombo: number;
  accuracy: number;
  starsEarned: number;
  passed: boolean;
  failureReason: string | null;
  topMistake: string | null;
  newlyUnlockedLevel: number | null;
  serveHistory: ("perfect" | "good" | "miss" | "walkout")[];
}
