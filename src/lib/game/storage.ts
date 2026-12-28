import type { PlayerProgress, ThemeId, UpgradeId } from "./types";

const PROGRESS_KEY = "brew_rush_progress_v1";
const GUEST_ID_KEY = "brew_rush_guest_id_v1";
const GUEST_NAME_KEY = "brew_rush_guest_name_v1";

export const DEFAULT_PROGRESS: PlayerProgress = {
  coins: 0,
  totalCoinsEarned: 0,
  highestUnlockedLevel: 1,
  levelStars: {},
  levelHighScores: {},
  allTimeHighScore: 0,
  totalDrinksServed: 0,
  totalPerfectDrinks: 0,
  totalShiftsCompleted: 0,
  upgrades: {
    brew_speed: 0,
    cozy_seating: 0,
    prep_counter: 0,
    tip_jar: 0,
    speed_pumps: 0,
    auto_trash: 0,
    specialty_menu: 0,
  },
  unlockedThemes: ["cozy_wood"],
  activeTheme: "cozy_wood",
  dailyCompleted: {},
  tutorialCompleted: false,
  muted: false,
  hapticsEnabled: true,
};

export function normalizeProgress(raw: unknown): PlayerProgress {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PROGRESS };
  const obj = raw as Partial<PlayerProgress>;
  const upgrades: Record<UpgradeId, number> = {
    brew_speed: Number(obj.upgrades?.brew_speed ?? 0) || 0,
    cozy_seating: Number(obj.upgrades?.cozy_seating ?? 0) || 0,
    prep_counter: Number(obj.upgrades?.prep_counter ?? 0) || 0,
    tip_jar: Number(obj.upgrades?.tip_jar ?? 0) || 0,
    speed_pumps: Number(obj.upgrades?.speed_pumps ?? 0) || 0,
    auto_trash: Number(obj.upgrades?.auto_trash ?? 0) || 0,
    specialty_menu: Number(obj.upgrades?.specialty_menu ?? 0) || 0,
  };
  const themes = Array.isArray(obj.unlockedThemes)
    ? Array.from(new Set<ThemeId>(["cozy_wood", ...obj.unlockedThemes]))
    : (["cozy_wood"] as ThemeId[]);
  const activeTheme: ThemeId =
    obj.activeTheme && themes.includes(obj.activeTheme) ? obj.activeTheme : "cozy_wood";

  const totalDrinksServed = Math.max(0, Number(obj.totalDrinksServed ?? 0) || 0);
  const totalShiftsCompleted = Math.max(0, Number(obj.totalShiftsCompleted ?? 0) || 0);
  const tutorialCompleted =
    typeof obj.tutorialCompleted === "boolean"
      ? obj.tutorialCompleted
      : totalDrinksServed >= 5 || totalShiftsCompleted >= 1;

  return {
    coins: Math.max(0, Number(obj.coins ?? 0) || 0),
    totalCoinsEarned: Math.max(0, Number(obj.totalCoinsEarned ?? 0) || 0),
    highestUnlockedLevel: Math.max(1, Math.min(8, Number(obj.highestUnlockedLevel ?? 1) || 1)),
    levelStars: obj.levelStars && typeof obj.levelStars === "object" ? { ...obj.levelStars } : {},
    levelHighScores:
      obj.levelHighScores && typeof obj.levelHighScores === "object"
        ? { ...obj.levelHighScores }
        : {},
    allTimeHighScore: Math.max(0, Number(obj.allTimeHighScore ?? 0) || 0),
    totalDrinksServed,
    totalPerfectDrinks: Math.max(0, Number(obj.totalPerfectDrinks ?? 0) || 0),
    totalShiftsCompleted,
    upgrades,
    unlockedThemes: themes,
    activeTheme,
    dailyCompleted:
      obj.dailyCompleted && typeof obj.dailyCompleted === "object" ? { ...obj.dailyCompleted } : {},
    tutorialCompleted,
    muted: Boolean(obj.muted),
    hapticsEnabled: obj.hapticsEnabled !== false,
  };
}

export function loadLocalProgress(): PlayerProgress {
  if (typeof window === "undefined") return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveLocalProgress(progress: PlayerProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeProgress(local: PlayerProgress, remote: PlayerProgress): PlayerProgress {
  const levelStars: Record<number, number> = { ...local.levelStars };
  for (const [lvl, stars] of Object.entries(remote.levelStars)) {
    const k = Number(lvl);
    levelStars[k] = Math.max(levelStars[k] ?? 0, Number(stars) || 0);
  }
  const levelHighScores: Record<number, number> = { ...local.levelHighScores };
  for (const [lvl, score] of Object.entries(remote.levelHighScores)) {
    const k = Number(lvl);
    levelHighScores[k] = Math.max(levelHighScores[k] ?? 0, Number(score) || 0);
  }
  const upgrades: Record<UpgradeId, number> = { ...local.upgrades };
  for (const key of Object.keys(DEFAULT_PROGRESS.upgrades) as UpgradeId[]) {
    upgrades[key] = Math.max(local.upgrades[key] ?? 0, remote.upgrades[key] ?? 0);
  }
  const unlockedThemes = Array.from(
    new Set<ThemeId>(["cozy_wood", ...local.unlockedThemes, ...remote.unlockedThemes]),
  );
  const dailyCompleted = { ...remote.dailyCompleted, ...local.dailyCompleted };
  for (const [dateKey, entry] of Object.entries(remote.dailyCompleted)) {
    const existing = dailyCompleted[dateKey];
    if (!existing || entry.score > existing.score) {
      dailyCompleted[dateKey] = entry;
    }
  }

  return {
    coins: Math.max(local.coins, remote.coins),
    totalCoinsEarned: Math.max(local.totalCoinsEarned, remote.totalCoinsEarned),
    highestUnlockedLevel: Math.max(local.highestUnlockedLevel, remote.highestUnlockedLevel),
    levelStars,
    levelHighScores,
    allTimeHighScore: Math.max(local.allTimeHighScore, remote.allTimeHighScore),
    totalDrinksServed: Math.max(local.totalDrinksServed, remote.totalDrinksServed),
    totalPerfectDrinks: Math.max(local.totalPerfectDrinks, remote.totalPerfectDrinks),
    totalShiftsCompleted: Math.max(local.totalShiftsCompleted, remote.totalShiftsCompleted),
    upgrades,
    unlockedThemes,
    activeTheme: unlockedThemes.includes(local.activeTheme) ? local.activeTheme : remote.activeTheme,
    dailyCompleted,
    tutorialCompleted: local.tutorialCompleted || remote.tutorialCompleted,
    muted: local.muted,
    hapticsEnabled: local.hapticsEnabled,
  };
}

export function getOrCreateGuestId(): string {
  if (typeof window === "undefined") return "guest-ssr-placeholder";
  try {
    const existing = window.localStorage.getItem(GUEST_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().replace(/-/g, "")
        : `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(GUEST_ID_KEY, generated);
    return generated;
  } catch {
    return `g${Date.now().toString(36)}`;
  }
}

export function loadGuestDisplayName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(GUEST_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveGuestDisplayName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_NAME_KEY, name);
  } catch {
    // Ignore storage errors
  }
}
