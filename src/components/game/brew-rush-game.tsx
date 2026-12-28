"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  Coffee,
  Coins,
  Flame,
  Infinity as InfinityIcon,
  Layers,
  LogIn,
  Menu,
  Pause,
  Play,
  ShoppingBag,
  Smartphone,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { playSound, triggerHaptic } from "@/lib/game/audio";
import {
  generateOrderTicket,
  getDailyShiftConfig,
  getLocalDateKey,
  hashDateSeed,
  msUntilLocalMidnight,
  mulberry32,
} from "@/lib/game/daily";
import { getLevelConfig } from "@/lib/game/levels";
import { EMPTY_CUP, evaluateCup, getNextDiegeticHint, RECIPES } from "@/lib/game/recipes";
import {
  DEFAULT_PROGRESS,
  getOrCreateGuestId,
  loadGuestDisplayName,
  loadLocalProgress,
  mergeProgress,
  normalizeProgress,
  saveGuestDisplayName,
  saveLocalProgress,
} from "@/lib/game/storage";
import type {
  CupSize,
  CupState,
  CupTemp,
  GameMode,
  LevelConfig,
  MilkType,
  OrderTicket,
  PlayerProgress,
  ShiftSummary,
  StationTab,
  SyrupType,
  ThemeId,
  UpgradeId,
} from "@/lib/game/types";
import {
  getClosestUpcomingUnlock,
  getUpgradeEffects,
  THEMES,
  UPGRADES,
} from "@/lib/game/upgrades";
import { createHubBridge } from "@/lib/hub-bridge";
import { CupPreview } from "./cup-preview";
import { LeaderboardModal } from "./leaderboard-modal";
import { LevelSelectModal } from "./level-select-modal";
import { MistakeToast, type MistakeNotice } from "./mistake-toast";
import { ModalSheet } from "./modal-sheet";
import { RecipeSheet } from "./recipe-sheet";
import { ShiftSummaryModal } from "./shift-summary-modal";
import { StationDeck } from "./station-deck";
import { TicketQueue } from "./ticket-queue";
import { UpgradesModal } from "./upgrades-modal";

interface Particle {
  id: number;
  dx: number;
  dy: number;
  color: string;
}

interface SignedInUser {
  id: string;
  email: string;
  name: string;
}

const TUTORIAL_GOAL = 5;

const TUTORIAL_ORDERS: {
  customerName: string;
  drinkId: OrderTicket["drinkId"];
  size: CupSize;
  temp: CupTemp;
  modifiers: OrderTicket["modifiers"];
}[] = [
  { customerName: "Maya", drinkId: "black_coffee", size: "S", temp: "hot", modifiers: [] },
  { customerName: "Leo", drinkId: "latte", size: "M", temp: "hot", modifiers: [] },
  { customerName: "Chloe", drinkId: "latte", size: "M", temp: "iced", modifiers: [] },
  { customerName: "Sam", drinkId: "americano", size: "M", temp: "hot", modifiers: [] },
  { customerName: "Nora", drinkId: "latte", size: "L", temp: "hot", modifiers: ["vanilla"] },
];

function createTutorialTicket(index: number): OrderTicket {
  const spec = TUTORIAL_ORDERS[index % TUTORIAL_ORDERS.length];
  return {
    id: `tut-${Date.now()}-${index}-${Math.floor(Math.random() * 10000)}`,
    customerName: spec.customerName,
    drinkId: spec.drinkId,
    size: spec.size,
    temp: spec.temp,
    modifiers: spec.modifiers,
    maxPatience: 999,
    patience: 999,
    createdAt: Date.now(),
  };
}

const ZEN_CONFIG: LevelConfig = {
  level: 0,
  name: "Endless Zen Bar",
  subtitle: "Relaxed practice · full 12-drink menu · no timer",
  durationSec: 9999,
  maxTickets: 3,
  spawnIntervalSec: 8,
  basePatienceSec: 999,
  drinks: [
    "black_coffee",
    "americano",
    "latte",
    "cappuccino",
    "cold_brew",
    "mocha",
    "caramel_macchiato",
    "hazelnut_breve",
    "flat_white",
    "cafe_au_lait",
    "vanilla_cold_brew",
    "caramel_mocha",
  ],
  allowedSizes: ["S", "M", "L"],
  allowedTemps: ["hot", "iced"],
  modifiers: [
    "oat_milk",
    "almond_milk",
    "creamer",
    "extra_shot",
    "vanilla",
    "caramel",
    "hazelnut",
    "mocha",
    "whip",
    "sugar",
  ],
  maxModifiersPerOrder: 2,
  starThresholds: [1000, 2000, 3000],
  completionBonusCoins: 0,
  walkoutLimit: 999,
};

export function BrewRushGame() {
  const [progress, setProgress] = useState<PlayerProgress>(DEFAULT_PROGRESS);
  const [hydrated, setHydrated] = useState(false);

  // Identity & leaderboard state
  const [guestId, setGuestId] = useState("");
  const [guestName, setGuestName] = useState("");
  const [signedInUser, setSignedInUser] = useState<SignedInUser | null>(null);
  const [accountDisplayName, setAccountDisplayName] = useState("");

  // Local-midnight daily date key
  const [localDateKey, setLocalDateKey] = useState(() => getLocalDateKey());

  // Shift state
  const [mode, setMode] = useState<GameMode>("tutorial");
  const [levelNum, setLevelNum] = useState(1);
  const [phase, setPhase] = useState<"ready" | "playing" | "paused" | "summary" | "tutorial_done">(
    "ready",
  );
  const [timeLeft, setTimeLeft] = useState(75);
  const [tickets, setTickets] = useState<OrderTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [cup, setCup] = useState<CupState>(EMPTY_CUP);
  const [activeTab, setActiveTab] = useState<StationTab>("cups");
  const [brewingLabel, setBrewingLabel] = useState<string | null>(null);

  // Live run stats
  const [score, setScore] = useState(0);
  const [shiftCoins, setShiftCoins] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [drinksServed, setDrinksServed] = useState(0);
  const [perfectDrinks, setPerfectDrinks] = useState(0);
  const [mistakesCount, setMistakesCount] = useState(0);
  const [walkouts, setWalkouts] = useState(0);
  const [accuracySum, setAccuracySum] = useState(0);
  const [serveHistory, setServeHistory] = useState<("perfect" | "good" | "miss" | "walkout")[]>([]);
  const mistakeCountsRef = useRef<Record<string, number>>({});

  // Juice effects
  const [feedbackBanner, setFeedbackBanner] = useState<{
    id: number;
    text: string;
    subtext?: string;
    tone: "perfect" | "good" | "error";
  } | null>(null);
  const [mistakeNotice, setMistakeNotice] = useState<MistakeNotice | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [shake, setShake] = useState(false);
  const [hitStop, setHitStop] = useState(false);

  // Modals
  const [showCafeMenu, setShowCafeMenu] = useState(false);
  const [showRecipes, setShowRecipes] = useState(false);
  const [showLevels, setShowLevels] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardInitialTab, setLeaderboardInitialTab] = useState<"daily" | "all_time">("daily");
  const [shiftSummary, setShiftSummary] = useState<ShiftSummary | null>(null);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);

  // Internal refs for deterministic simulation
  const rngRef = useRef<() => number>(() => Math.random());
  const ticketCounterRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const brewTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackIdRef = useRef(0);
  const mistakeIdRef = useRef(0);
  const mistakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const particleIdRef = useRef(0);
  const lastSizeRef = useRef<CupSize>("M");
  const hubBridgeRef = useRef<ReturnType<typeof createHubBridge> | null>(null);
  const saveCloudTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effects = useMemo(() => getUpgradeEffects(progress.upgrades), [progress.upgrades]);
  const closestUnlock = useMemo(() => getClosestUpcomingUnlock(progress), [progress]);

  const activeConfig: LevelConfig = useMemo(() => {
    if (mode === "daily") return getDailyShiftConfig(localDateKey);
    if (mode === "tutorial") {
      return {
        ...getLevelConfig(2),
        name: "Barista Tutorial",
        subtitle: "Guided Zen practice · follow the highlighted ingredients",
        durationSec: 9999,
        maxTickets: 2,
        walkoutLimit: 999,
      };
    }
    if (mode === "zen") {
      return ZEN_CONFIG;
    }
    return getLevelConfig(levelNum);
  }, [levelNum, localDateKey, mode]);

  const effectiveDisplayName = signedInUser
    ? accountDisplayName || signedInUser.name || "Barista"
    : guestName;

  // Hydrate localStorage + cloud profile + hub bridge
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const local = loadLocalProgress();
      setProgress(local);
      setLevelNum(local.highestUnlockedLevel);
      setMode(local.tutorialCompleted ? "campaign" : "tutorial");
      setGuestId(getOrCreateGuestId());
      setGuestName(loadGuestDisplayName());
      setHydrated(true);
    });

    const bridge = createHubBridge({
      onLifecycle(ev) {
        if (ev === "pause") {
          setPhase((p) => (p === "playing" ? "paused" : p));
        }
      },
    });
    hubBridgeRef.current = bridge;

    void fetch("/api/profile", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            signedIn?: boolean;
            user?: SignedInUser | null;
            displayName?: string | null;
            progress?: unknown;
          } | null,
        ) => {
          if (!data?.signedIn || !data.user) return;
          setSignedInUser(data.user);
          if (data.displayName) setAccountDisplayName(data.displayName);
          if (data.progress) {
            const remote = normalizeProgress(data.progress);
            setProgress((prev) => {
              const merged = mergeProgress(prev, remote);
              saveLocalProgress(merged);
              return merged;
            });
          }
        },
      )
      .catch(() => {});

    return () => {
      active = false;
      bridge.destroy();
      hubBridgeRef.current = null;
    };
  }, []);

  // Persist local + debounced cloud sync
  useEffect(() => {
    if (!hydrated) return;
    saveLocalProgress(progress);

    if (signedInUser) {
      if (saveCloudTimeoutRef.current) clearTimeout(saveCloudTimeoutRef.current);
      saveCloudTimeoutRef.current = setTimeout(() => {
        void fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ progress }),
        }).catch(() => {});
      }, 900);
    }
  }, [hydrated, progress, signedInUser]);

  // Local-midnight rollover detection (focus, visibility, and exact midnight timer)
  useEffect(() => {
    const checkDate = () => {
      const next = getLocalDateKey();
      setLocalDateKey((prev) => (prev !== next ? next : prev));
    };

    const timer = setTimeout(checkDate, msUntilLocalMidnight());
    window.addEventListener("focus", checkDate);
    document.addEventListener("visibilitychange", checkDate);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", checkDate);
      document.removeEventListener("visibilitychange", checkDate);
    };
  }, [localDateKey]);

  // Helper: trigger particle burst
  const spawnParticles = useCallback((colors: string[], count = 10) => {
    const created: Particle[] = Array.from({ length: count }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 36 + Math.random() * 44;
      return {
        id: ++particleIdRef.current,
        dx: Math.round(Math.cos(angle) * dist),
        dy: Math.round(Math.sin(angle) * dist - 14),
        color: colors[i % colors.length],
      };
    });
    setParticles((prev) => [...prev.slice(-16), ...created]);
    setTimeout(() => {
      const ids = new Set(created.map((c) => c.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 520);
  }, []);

  const showBanner = useCallback(
    (text: string, tone: "perfect" | "good" | "error", subtext?: string) => {
      const id = ++feedbackIdRef.current;
      setFeedbackBanner({ id, text, subtext, tone });
      setTimeout(() => {
        setFeedbackBanner((cur) => (cur?.id === id ? null : cur));
      }, 1500);
    },
    [],
  );

  const clearMistakeNotice = useCallback(() => {
    if (mistakeTimeoutRef.current) {
      clearTimeout(mistakeTimeoutRef.current);
      mistakeTimeoutRef.current = null;
    }
    setMistakeNotice(null);
  }, []);

  const showMistakeNotice = useCallback(
    (
      ticket: OrderTicket,
      mistakes: string[],
      tone: "miss" | "imperfect",
      accuracy: number,
    ) => {
      if (mistakes.length === 0) return;
      if (mistakeTimeoutRef.current) clearTimeout(mistakeTimeoutRef.current);
      const id = ++mistakeIdRef.current;
      const durationMs = tone === "miss" ? 4000 : 3200;
      const recipeName = RECIPES[ticket.drinkId]?.shortName ?? ticket.drinkId;
      const drinkLabel = `${recipeName} (${ticket.size} ${ticket.temp === "iced" ? "Iced" : "Hot"})`;
      setMistakeNotice({ id, drinkLabel, mistakes, tone, accuracy, durationMs });
      mistakeTimeoutRef.current = setTimeout(() => {
        setMistakeNotice((cur) => (cur?.id === id ? null : cur));
        mistakeTimeoutRef.current = null;
      }, durationMs);
    },
    [],
  );

  const triggerShake = useCallback(() => {
    setShake(true);
    setTimeout(() => setShake(false), 260);
  }, []);

  const triggerHitStop = useCallback(() => {
    setHitStop(true);
    setTimeout(() => setHitStop(false), 50);
  }, []);

  // Submit score to Neon Postgres leaderboard
  const submitScoreToBoard = useCallback(
    async (params: {
      summary: ShiftSummary;
      nameToUse: string;
    }) => {
      if (!params.nameToUse.trim() || params.summary.mode === "zen" || params.summary.score <= 0) {
        return false;
      }
      const payloadBase = {
        guestId,
        displayName: params.nameToUse.trim(),
        score: params.summary.score,
        accuracy: params.summary.accuracy,
        drinksServed: params.summary.drinksServed,
        levelNum: params.summary.levelNum || 1,
      };
      try {
        const requests: Promise<Response>[] = [
          fetch("/api/leaderboard", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payloadBase, boardType: "all_time" }),
          }),
        ];
        if (params.summary.mode === "daily" && params.summary.dailyDateKey) {
          requests.push(
            fetch("/api/leaderboard", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...payloadBase,
                boardType: "daily",
                dateKey: params.summary.dailyDateKey,
              }),
            }),
          );
        }
        const results = await Promise.all(requests);
        if (results.some((r) => r.ok)) {
          setScoreSubmitted(true);
          return true;
        }
      } catch {
        // Ignore network errors
      }
      return false;
    },
    [guestId],
  );

  // Start / Restart shift in <300ms
  const startShift = useCallback(
    (nextMode: GameMode, nextLevel = levelNum) => {
      if (brewTimeoutRef.current) clearTimeout(brewTimeoutRef.current);
      setBrewingLabel(null);
      setMode(nextMode);
      setLevelNum(nextLevel);

      const cfg =
        nextMode === "daily"
          ? getDailyShiftConfig(localDateKey)
          : nextMode === "tutorial"
            ? {
                ...getLevelConfig(2),
                durationSec: 9999,
                maxTickets: 2,
                walkoutLimit: 999,
              }
            : nextMode === "zen"
              ? ZEN_CONFIG
              : getLevelConfig(nextLevel);

      rngRef.current =
        nextMode === "daily"
          ? mulberry32(hashDateSeed(`brew-rush-daily-${localDateKey}`))
          : Math.random;

      ticketCounterRef.current = 0;
      spawnTimerRef.current = 0;
      mistakeCountsRef.current = {};

      const firstTicket =
        nextMode === "tutorial"
          ? createTutorialTicket(ticketCounterRef.current++)
          : generateOrderTicket(cfg, rngRef.current, {
              hasSpecialtyMenu: effects.hasSpecialtyMenu,
              patienceDrainMult: effects.patienceDrainMult,
              ticketIndex: ++ticketCounterRef.current,
            });
      const secondTicket =
        nextMode === "tutorial"
          ? createTutorialTicket(ticketCounterRef.current++)
          : generateOrderTicket(cfg, rngRef.current, {
              hasSpecialtyMenu: effects.hasSpecialtyMenu,
              patienceDrainMult: effects.patienceDrainMult,
              ticketIndex: ++ticketCounterRef.current,
            });

      setTickets([firstTicket, secondTicket]);
      setSelectedTicketId(firstTicket.id);
      setCup(
        effects.autoCupSize
          ? { ...EMPTY_CUP, size: firstTicket.size }
          : EMPTY_CUP,
      );
      setActiveTab("cups");
      setTimeLeft(cfg.durationSec);
      setScore(0);
      setShiftCoins(0);
      setCombo(0);
      setMaxCombo(0);
      setDrinksServed(0);
      setPerfectDrinks(0);
      setMistakesCount(0);
      setWalkouts(0);
      setAccuracySum(0);
      setServeHistory([]);
      setShiftSummary(null);
      setScoreSubmitted(false);
      clearMistakeNotice();
      setPhase("playing");
      playSound("cup", progress.muted);
    },
    [
      clearMistakeNotice,
      effects.autoCupSize,
      effects.hasSpecialtyMenu,
      effects.patienceDrainMult,
      levelNum,
      localDateKey,
      progress.muted,
    ],
  );

  // Finish shift and compute stars, unlocks, failure diagnosis & persistence
  const finishShift = useCallback(
    (reason: "time_up" | "walkouts") => {
      clearMistakeNotice();
      setPhase("summary");

      const cfg = activeConfig;
      const totalAttempts = drinksServed + mistakesCount;
      const avgAccuracy = totalAttempts > 0 ? Math.round(accuracySum / totalAttempts) : 0;

      let starsEarned = 0;
      if (reason !== "walkouts") {
        if (score >= cfg.starThresholds[2]) starsEarned = 3;
        else if (score >= cfg.starThresholds[1]) starsEarned = 2;
        else if (score >= cfg.starThresholds[0]) starsEarned = 1;
      }

      const passed = mode === "zen" ? true : starsEarned >= 1;
      const completionBonus = passed && mode !== "zen" ? cfg.completionBonusCoins : 0;

      // Identify most frequent mistake for readable failure state
      let topMistake: string | null = null;
      let maxCount = 0;
      for (const [err, count] of Object.entries(mistakeCountsRef.current)) {
        if (count > maxCount) {
          maxCount = count;
          topMistake = err;
        }
      }

      let failureReason: string | null = null;
      if (!passed) {
        if (reason === "walkouts") {
          failureReason = `${cfg.walkoutLimit} customers walked out — prioritize red patience bars first.`;
        } else {
          const needed = Math.max(0, cfg.starThresholds[0] - score);
          failureReason = `Short by ${needed.toLocaleString()} pts for 1 Star (Goal: ${cfg.starThresholds[0].toLocaleString()}).`;
        }
      }

      let newlyUnlockedLevel: number | null = null;
      if (mode === "campaign" && passed && levelNum < 8 && progress.highestUnlockedLevel <= levelNum) {
        newlyUnlockedLevel = levelNum + 1;
      }

      const summary: ShiftSummary = {
        mode,
        levelNum,
        shiftTitle: cfg.name,
        dailyDateKey: mode === "daily" ? localDateKey : undefined,
        score,
        coinsEarned: shiftCoins,
        completionBonus,
        drinksServed,
        perfectDrinks,
        mistakesCount,
        walkouts,
        maxCombo,
        accuracy: avgAccuracy,
        starsEarned,
        passed,
        failureReason,
        topMistake,
        newlyUnlockedLevel,
        serveHistory,
      };

      setShiftSummary(summary);
      if (passed) {
        playSound("fanfare", progress.muted);
        triggerHaptic("combo", progress.hapticsEnabled);
      } else {
        playSound("error", progress.muted);
        triggerHaptic("error", progress.hapticsEnabled);
      }

      // Persist progression
      setProgress((prev) => {
        const nextCoins = prev.coins + completionBonus;
        const nextStars = { ...prev.levelStars };
        const nextLevelHighs = { ...prev.levelHighScores };
        if (mode === "campaign") {
          nextStars[levelNum] = Math.max(nextStars[levelNum] ?? 0, starsEarned);
          nextLevelHighs[levelNum] = Math.max(nextLevelHighs[levelNum] ?? 0, score);
        }
        const nextDaily = { ...prev.dailyCompleted };
        if (mode === "daily") {
          const prevDay = nextDaily[localDateKey];
          if (!prevDay || score > prevDay.score) {
            nextDaily[localDateKey] = {
              score,
              accuracy: avgAccuracy,
              drinksServed,
            };
          }
        }
        return {
          ...prev,
          coins: nextCoins,
          totalCoinsEarned: prev.totalCoinsEarned + completionBonus,
          highestUnlockedLevel: newlyUnlockedLevel
            ? Math.max(prev.highestUnlockedLevel, newlyUnlockedLevel)
            : prev.highestUnlockedLevel,
          levelStars: nextStars,
          levelHighScores: nextLevelHighs,
          allTimeHighScore: Math.max(prev.allTimeHighScore, score),
          totalShiftsCompleted: prev.totalShiftsCompleted + 1,
          dailyCompleted: nextDaily,
        };
      });

      // Auto-submit score if we already have a display name
      if (effectiveDisplayName && mode !== "zen" && score > 0) {
        void submitScoreToBoard({ summary, nameToUse: effectiveDisplayName });
      }

      // Report to native Game Hub if embedded
      if (mode === "daily") {
        void hubBridgeRef.current?.reportProgress({
          date: localDateKey,
          status: "solved",
          summaryNote: `${drinksServed} drinks · ${avgAccuracy}% accuracy`,
          metrics: {
            score,
            moves: drinksServed,
            medal: starsEarned >= 3 ? "gold" : starsEarned === 2 ? "silver" : "bronze",
          },
          updatedAt: new Date().toISOString(),
        });
      }
      void hubBridgeRef.current?.notifyBreakPoint(passed ? "round_complete" : "game_over");
    },
    [
      accuracySum,
      activeConfig,
      clearMistakeNotice,
      drinksServed,
      effectiveDisplayName,
      levelNum,
      localDateKey,
      maxCombo,
      mistakesCount,
      mode,
      perfectDrinks,
      progress.hapticsEnabled,
      progress.highestUnlockedLevel,
      progress.muted,
      score,
      serveHistory,
      shiftCoins,
      submitScoreToBoard,
      walkouts,
    ],
  );

  // Live simulation tick (100ms)
  useEffect(() => {
    if (phase !== "playing") return;
    const modalOpen = showCafeMenu || showRecipes || showLevels || showShop || showLeaderboard;
    if (modalOpen) return;

    const interval = setInterval(() => {
      const dt = 0.1;

      const isRelaxed = mode === "zen" || mode === "tutorial";

      if (!isRelaxed) {
        setTimeLeft((prev) => {
          const next = Math.max(0, Number((prev - dt).toFixed(2)));
          return next;
        });
      }

      // Drain patience & detect walkouts
      let walkedOutCount = 0;
      setTickets((prev) => {
        const remaining: OrderTicket[] = [];
        for (const t of prev) {
          const nextPatience = isRelaxed ? t.maxPatience : t.patience - dt;
          if (nextPatience <= 0) {
            walkedOutCount += 1;
          } else {
            remaining.push({ ...t, patience: nextPatience });
          }
        }

        // Spawn new ticket if timer elapsed or queue empty
        const maxActive = activeConfig.maxTickets + (mode === "tutorial" ? 0 : effects.extraTicketSlots);
        spawnTimerRef.current += dt;
        if (
          remaining.length === 0 ||
          (remaining.length < maxActive && spawnTimerRef.current >= activeConfig.spawnIntervalSec)
        ) {
          spawnTimerRef.current = 0;
          remaining.push(
            mode === "tutorial"
              ? createTutorialTicket(ticketCounterRef.current++)
              : generateOrderTicket(activeConfig, rngRef.current, {
                  hasSpecialtyMenu: effects.hasSpecialtyMenu,
                  patienceDrainMult: effects.patienceDrainMult,
                  ticketIndex: ++ticketCounterRef.current,
                }),
          );
        }

        return remaining;
      });

      if (walkedOutCount > 0) {
        playSound("walkout", progress.muted);
        triggerHaptic("error", progress.hapticsEnabled);
        triggerShake();
        showBanner("Customer walked out!", "error", "Combo reset");
        setCombo(0);
        setServeHistory((h) => [...h, "walkout"]);
        setWalkouts((w) => w + walkedOutCount);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [
    activeConfig,
    effects.extraTicketSlots,
    effects.hasSpecialtyMenu,
    effects.patienceDrainMult,
    mode,
    phase,
    progress.hapticsEnabled,
    progress.muted,
    showBanner,
    showCafeMenu,
    showLeaderboard,
    showLevels,
    showRecipes,
    showShop,
    triggerShake,
  ]);

  // Derive active selected ticket cleanly without an effect
  const effectiveSelectedTicketId = useMemo(() => {
    if (tickets.length === 0) return null;
    if (selectedTicketId && tickets.some((t) => t.id === selectedTicketId)) {
      return selectedTicketId;
    }
    return tickets[0].id;
  }, [selectedTicketId, tickets]);

  // Trigger shift end asynchronously when timer hits 0 or walkout limit reached
  useEffect(() => {
    if (phase !== "playing" || mode === "zen" || mode === "tutorial") return;
    if (walkouts >= activeConfig.walkoutLimit) {
      const t = setTimeout(() => finishShift("walkouts"), 0);
      return () => clearTimeout(t);
    }
    if (timeLeft <= 0) {
      const t = setTimeout(() => finishShift("time_up"), 0);
      return () => clearTimeout(t);
    }
  }, [activeConfig.walkoutLimit, finishShift, mode, phase, timeLeft, walkouts]);

  // Station interaction handlers
  const runBrewAction = useCallback(
    (label: string, sound: "espresso" | "pour", apply: () => void) => {
      if (brewTimeoutRef.current) clearTimeout(brewTimeoutRef.current);
      playSound(sound, progress.muted);
      triggerHaptic("tap", progress.hapticsEnabled);
      setBrewingLabel(label);
      brewTimeoutRef.current = setTimeout(() => {
        apply();
        setBrewingLabel(null);
        spawnParticles(["#5C2E14", "#C86D2D", "#E7C16B"], 6);
      }, effects.brewCooldownMs);
    },
    [effects.brewCooldownMs, progress.hapticsEnabled, progress.muted, spawnParticles],
  );

  const handleSelectSize = useCallback(
    (size: CupSize) => {
      lastSizeRef.current = size;
      playSound("cup", progress.muted);
      triggerHaptic("tap", progress.hapticsEnabled);
      setCup((c) => ({ ...c, size }));
    },
    [progress.hapticsEnabled, progress.muted],
  );

  const handleSelectTemp = useCallback(
    (temp: CupTemp) => {
      playSound("cup", progress.muted);
      triggerHaptic("tap", progress.hapticsEnabled);
      setCup((c) => ({
        ...c,
        size: c.size ?? lastSizeRef.current,
        temp,
      }));
    },
    [progress.hapticsEnabled, progress.muted],
  );

  const handleAddEspresso = useCallback(() => {
    runBrewAction("Pulling Espresso", "espresso", () => {
      setCup((c) => ({ ...c, espressoShots: Math.min(3, c.espressoShots + 1) }));
    });
  }, [runBrewAction]);

  const handleToggleDrip = useCallback(() => {
    if (cup.dripCoffee) {
      setCup((c) => ({ ...c, dripCoffee: false }));
      return;
    }
    runBrewAction("Brewing Drip", "pour", () => {
      setCup((c) => ({ ...c, dripCoffee: true }));
    });
  }, [cup.dripCoffee, runBrewAction]);

  const handleToggleColdBrew = useCallback(() => {
    if (cup.coldBrew) {
      setCup((c) => ({ ...c, coldBrew: false }));
      return;
    }
    runBrewAction("Pouring Cold Brew", "pour", () => {
      setCup((c) => ({ ...c, coldBrew: true }));
    });
  }, [cup.coldBrew, runBrewAction]);

  const handleToggleHotWater = useCallback(() => {
    playSound("pour", progress.muted);
    setCup((c) => ({ ...c, hotWater: !c.hotWater }));
  }, [progress.muted]);

  const handleSelectMilk = useCallback(
    (milk: MilkType) => {
      playSound("pour", progress.muted);
      triggerHaptic("tap", progress.hapticsEnabled);
      setCup((c) => ({ ...c, milk: c.milk === milk ? null : milk }));
    },
    [progress.hapticsEnabled, progress.muted],
  );

  const handleToggleFoam = useCallback(() => {
    playSound("foam", progress.muted);
    setCup((c) => ({ ...c, steamedFoam: !c.steamedFoam }));
  }, [progress.muted]);

  const handleToggleIce = useCallback(() => {
    playSound("ice", progress.muted);
    triggerHaptic("tap", progress.hapticsEnabled);
    setCup((c) => ({ ...c, ice: !c.ice }));
    spawnParticles(["#BAE6FD", "#E0F2FE", "#38BDF8"], 6);
  }, [progress.hapticsEnabled, progress.muted, spawnParticles]);

  const handleToggleSyrup = useCallback(
    (syrup: SyrupType) => {
      playSound("syrup", progress.muted);
      triggerHaptic("tap", progress.hapticsEnabled);
      setCup((c) => {
        const exists = c.syrups.includes(syrup);
        return {
          ...c,
          syrups: exists ? c.syrups.filter((s) => s !== syrup) : [...c.syrups, syrup],
        };
      });
    },
    [progress.hapticsEnabled, progress.muted],
  );

  const handleAddSugar = useCallback(() => {
    playSound("syrup", progress.muted);
    setCup((c) => ({ ...c, sugar: c.sugar > 0 ? 0 : 1 }));
  }, [progress.muted]);

  const handleToggleWhip = useCallback(() => {
    playSound("foam", progress.muted);
    setCup((c) => ({ ...c, whip: !c.whip }));
  }, [progress.muted]);

  const handleDump = useCallback(() => {
    if (brewTimeoutRef.current) clearTimeout(brewTimeoutRef.current);
    setBrewingLabel(null);
    playSound("dump", progress.muted);
    triggerHaptic("tap", progress.hapticsEnabled);
    setCup(EMPTY_CUP);
    setActiveTab("cups");
    if (effects.autoTrashRefund > 0 && phase === "playing") {
      setShiftCoins((c) => c + effects.autoTrashRefund);
      setProgress((p) => ({
        ...p,
        coins: p.coins + effects.autoTrashRefund,
        totalCoinsEarned: p.totalCoinsEarned + effects.autoTrashRefund,
      }));
      showBanner(`+${effects.autoTrashRefund} coin rinse refund`, "good");
    }
  }, [
    effects.autoTrashRefund,
    phase,
    progress.hapticsEnabled,
    progress.muted,
    showBanner,
  ]);

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === effectiveSelectedTicketId) ?? tickets[0] ?? null,
    [effectiveSelectedTicketId, tickets],
  );

  const handleServe = useCallback(() => {
    if (phase !== "playing" || !selectedTicket || brewingLabel) return;

    const evalRes = evaluateCup(cup, selectedTicket, combo, {
      tipMultiplier: effects.tipMultiplier,
      comboBonusMultiplier: effects.comboBonusMultiplier,
      modifierSpeedBonus: effects.modifierSpeedBonus,
    });

    setAccuracySum((sum) => sum + evalRes.accuracy);

    if (!evalRes.isPass) {
      playSound("error", progress.muted);
      triggerHaptic("error", progress.hapticsEnabled);
      triggerShake();
      setCombo(0);
      setMistakesCount((m) => m + 1);
      setServeHistory((h) => [...h, "miss"]);
      for (const err of evalRes.mistakes) {
        mistakeCountsRef.current[err] = (mistakeCountsRef.current[err] ?? 0) + 1;
      }
      showBanner("Order mismatch", "error", `${evalRes.accuracy}% match`);
      showMistakeNotice(selectedTicket, evalRes.mistakes, "miss", evalRes.accuracy);
      setCup(EMPTY_CUP);
      setActiveTab("cups");
      return;
    }

    if (evalRes.isPerfect) {
      clearMistakeNotice();
    } else if (evalRes.mistakes.length > 0) {
      showMistakeNotice(selectedTicket, evalRes.mistakes, "imperfect", evalRes.accuracy);
    }

    const nextCombo = evalRes.isPerfect ? combo + 1 : 0;
    const nextDrinksServed = drinksServed + 1;
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));
    setScore((s) => s + evalRes.pointsEarned);
    setShiftCoins((c) => c + evalRes.coinsEarned);
    setDrinksServed(nextDrinksServed);
    if (evalRes.isPerfect) setPerfectDrinks((p) => p + 1);
    setServeHistory((h) => [...h, evalRes.isPerfect ? "perfect" : "good"]);

    const completedTutorialNow = mode === "tutorial" && nextDrinksServed >= TUTORIAL_GOAL;
    if (completedTutorialNow) {
      playSound("fanfare", progress.muted);
      triggerHaptic("combo", progress.hapticsEnabled);
    } else {
      playSound("serve", progress.muted, nextCombo);
      triggerHaptic(nextCombo >= 3 ? "combo" : "serve", progress.hapticsEnabled);
    }
    triggerHitStop();
    spawnParticles(
      evalRes.isPerfect
        ? ["#10B981", "#F59E0B", "#FDE68A", "#C25E1A"]
        : ["#F59E0B", "#D97706", "#FAF4EC"],
      evalRes.isPerfect ? 14 : 9,
    );

    showBanner(
      evalRes.isPerfect
        ? nextCombo >= 2
          ? `PERFECT! ${nextCombo}× COMBO`
          : "PERFECT SERVE!"
        : `Good (${evalRes.accuracy}%)`,
      evalRes.isPerfect ? "perfect" : "good",
      `+${evalRes.pointsEarned} pts · +${evalRes.coinsEarned}c`,
    );

    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + evalRes.coinsEarned,
      totalCoinsEarned: prev.totalCoinsEarned + evalRes.coinsEarned,
      totalDrinksServed: prev.totalDrinksServed + 1,
      totalPerfectDrinks: prev.totalPerfectDrinks + (evalRes.isPerfect ? 1 : 0),
      tutorialCompleted: prev.tutorialCompleted || completedTutorialNow,
    }));

    // Remove served ticket & spawn replacement if queue gets low
    setTickets((prev) => {
      const rest = prev.filter((t) => t.id !== selectedTicket.id);
      if (rest.length === 0) {
        spawnTimerRef.current = 0;
        const fresh =
          mode === "tutorial"
            ? createTutorialTicket(ticketCounterRef.current++)
            : generateOrderTicket(activeConfig, rngRef.current, {
                hasSpecialtyMenu: effects.hasSpecialtyMenu,
                patienceDrainMult: effects.patienceDrainMult,
                ticketIndex: ++ticketCounterRef.current,
              });
        return [fresh];
      }
      return rest;
    });

    setCup(
      effects.autoCupSize
        ? { ...EMPTY_CUP, size: lastSizeRef.current }
        : EMPTY_CUP,
    );
    setActiveTab("cups");

    if (completedTutorialNow) {
      clearMistakeNotice();
      setPhase("tutorial_done");
    }
  }, [
    activeConfig,
    brewingLabel,
    clearMistakeNotice,
    combo,
    cup,
    drinksServed,
    effects.autoCupSize,
    effects.comboBonusMultiplier,
    effects.hasSpecialtyMenu,
    effects.modifierSpeedBonus,
    effects.patienceDrainMult,
    effects.tipMultiplier,
    mode,
    phase,
    progress.hapticsEnabled,
    progress.muted,
    selectedTicket,
    showBanner,
    showMistakeNotice,
    spawnParticles,
    triggerHitStop,
    triggerShake,
  ]);

  // Desktop keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;

      if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        setShowRecipes((v) => !v);
        return;
      }
      if (phase !== "playing" || showRecipes || showLevels || showShop || showLeaderboard) return;

      if (e.key === "1") setActiveTab("cups");
      else if (e.key === "2") setActiveTab("brewers");
      else if (e.key === "3") setActiveTab("milk_ice");
      else if (e.key === "4") setActiveTab("syrups");
      else if (e.key === "Backspace") {
        e.preventDefault();
        handleDump();
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        handleServe();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleDump,
    handleServe,
    phase,
    showLeaderboard,
    showLevels,
    showRecipes,
    showShop,
  ]);

  // Upgrades & Themes handlers
  const handleBuyUpgrade = useCallback(
    (id: UpgradeId) => {
      const def = UPGRADES.find((u) => u.id === id);
      if (!def) return;
      const tier = progress.upgrades[id] ?? 0;
      if (tier >= def.maxTier) return;
      const cost = def.costs[tier];
      if (progress.coins < cost) return;

      playSound("upgrade", progress.muted);
      triggerHaptic("upgrade", progress.hapticsEnabled);
      setProgress((prev) => ({
        ...prev,
        coins: prev.coins - cost,
        upgrades: { ...prev.upgrades, [id]: tier + 1 },
      }));
    },
    [progress.coins, progress.hapticsEnabled, progress.muted, progress.upgrades],
  );

  const handleBuyOrSelectTheme = useCallback(
    (id: ThemeId) => {
      const def = THEMES.find((t) => t.id === id);
      if (!def) return;
      const owned = progress.unlockedThemes.includes(id);
      if (owned) {
        playSound("cup", progress.muted);
        setProgress((prev) => ({ ...prev, activeTheme: id }));
        return;
      }
      if (progress.coins < def.cost) return;
      playSound("upgrade", progress.muted);
      triggerHaptic("upgrade", progress.hapticsEnabled);
      setProgress((prev) => ({
        ...prev,
        coins: prev.coins - def.cost,
        unlockedThemes: [...prev.unlockedThemes, id],
        activeTheme: id,
      }));
    },
    [progress.coins, progress.hapticsEnabled, progress.muted, progress.unlockedThemes],
  );

  // Display name save handler (supports both signed-in users and guests)
  const handleSaveDisplayName = useCallback(
    async (nextName: string): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = nextName.trim();
      if (trimmed.length < 1 || trimmed.length > 24) {
        return { ok: false, error: "Name must be 1–24 characters." };
      }

      if (signedInUser) {
        try {
          const res = await fetch("/api/profile", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ displayName: trimmed }),
          });
          const data = (await res.json()) as { ok?: boolean; displayName?: string; error?: string };
          if (!res.ok) return { ok: false, error: data.error ?? "Could not save name." };
          setAccountDisplayName(data.displayName ?? trimmed);
          return { ok: true };
        } catch {
          return { ok: false, error: "Network error." };
        }
      }

      saveGuestDisplayName(trimmed);
      setGuestName(trimmed);
      try {
        await fetch("/api/leaderboard", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guestId, displayName: trimmed }),
        });
      } catch {
        // Local guest name still persisted
      }
      return { ok: true };
    },
    [guestId, signedInUser],
  );

  // Diegetic onboarding hint: always on in Tutorial, Zen, and first 2 drinks of Level 1
  const showDiegeticHint =
    phase === "playing" &&
    (mode === "tutorial" ||
      mode === "zen" ||
      (mode === "campaign" && levelNum === 1 && drinksServed < 2));
  const diegeticHint = useMemo(
    () => (showDiegeticHint ? getNextDiegeticHint(cup, selectedTicket) : null),
    [cup, selectedTicket, showDiegeticHint],
  );

  const isRelaxedMode = mode === "zen" || mode === "tutorial";
  const formattedTime =
    mode === "tutorial"
      ? `${Math.min(drinksServed, TUTORIAL_GOAL)}/${TUTORIAL_GOAL}`
      : mode === "zen"
        ? "ZEN"
        : `${Math.floor(timeLeft / 60)}:${String(Math.ceil(timeLeft % 60)).padStart(2, "0")}`;

  const goalPct =
    mode === "tutorial"
      ? Math.min(100, Math.round((drinksServed / TUTORIAL_GOAL) * 100))
      : mode === "zen"
        ? 100
        : Math.min(100, Math.round((score / activeConfig.starThresholds[0]) * 100));

  return (
    <div
      data-cafe-theme={progress.activeTheme}
      className="cafe-theme cafe-room-bg flex min-h-dvh flex-col text-[var(--cafe-ink)] transition-colors duration-300"
    >
      {/* Cozy Cafe Awning & Clean Top Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[var(--cafe-border)] bg-[var(--cafe-surface)]/95 shadow-sm backdrop-blur-md">
        {/* Striped Cafe Awning */}
        <div className="cafe-awning w-full" aria-hidden="true" />
        {/* Warm Hanging Fairy Lights */}
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto flex max-w-5xl items-center justify-around px-6 pt-1"
        >
          {[0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 0.6, 1.4].map((delay, idx) => (
            <span
              key={idx}
              className="cafe-fairy-bulb h-1.5 w-1.5 rounded-full bg-amber-300"
              style={{ animationDelay: `${delay}s` }}
            />
          ))}
        </div>

        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 pb-2 pt-1">
          {/* Brand + Coins */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--cafe-brass)]/70 bg-[var(--cafe-primary)] text-amber-50 shadow-sm">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="font-cafe-display truncate text-base font-bold leading-tight tracking-tight sm:text-lg">
                Brew Rush
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                <span className="inline-flex items-center gap-1">
                  <Coins className="h-3 w-3 text-amber-600" aria-hidden="true" />
                  {progress.coins.toLocaleString()}
                </span>
                {combo >= 2 && (
                  <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] font-extrabold text-white animate-pop-in">
                    {combo}×
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Cozy Chalkboard Score + Timer Pill */}
          {phase !== "ready" && (
            <div className="cafe-chalkboard flex items-center gap-2 rounded-2xl px-3 py-1">
              <div className="text-right">
                <div className="text-xs font-extrabold tabular-nums">
                  {score.toLocaleString()} pts
                </div>
                {mode !== "zen" && (
                  <div className="mt-0.5 h-1 w-14 overflow-hidden rounded-full bg-white/15">
                    <div
                      className={`h-full rounded-full transition-all ${
                        goalPct >= 100 ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                      style={{ width: `${goalPct}%` }}
                    />
                  </div>
                )}
              </div>
              <div
                className={`rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                  isRelaxedMode
                    ? "bg-emerald-500/25 text-emerald-200"
                    : timeLeft <= 15
                      ? "bg-red-600 text-white animate-pulse"
                      : "bg-white/12 text-amber-100"
                }`}
              >
                {formattedTime}
              </div>
            </div>
          )}

          {/* Streamlined 2-Button Controls: Recipes + Cafe Menu */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowRecipes(true)}
              aria-label="Recipe Book"
              title="Recipe Book (R)"
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-2.5 text-xs font-extrabold text-[var(--cafe-ink)] shadow-[0_2px_0_rgba(43,24,14,0.08)] transition-all hover:border-[var(--cafe-primary)] active:translate-y-[1px] active:shadow-none"
            >
              <BookOpen className="h-4 w-4 text-[var(--cafe-primary)]" aria-hidden="true" />
              <span className="hidden sm:inline">Recipes</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCafeMenu(true)}
              aria-label="Open Cafe Menu"
              title="Cafe Menu"
              className="relative flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-2.5 text-xs font-extrabold text-[var(--cafe-ink)] shadow-[0_2px_0_rgba(43,24,14,0.08)] transition-all hover:border-[var(--cafe-primary)] active:translate-y-[1px] active:shadow-none"
            >
              <Menu className="h-4 w-4 text-[var(--cafe-primary)]" aria-hidden="true" />
              <span className="hidden sm:inline">Menu</span>
              {closestUnlock?.canAfford && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-[var(--cafe-mat)]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Cafe Workbench */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-2.5 px-3 py-2.5">
        {/* Top Ticket Queue */}
        <section aria-label="Order ticket queue">
          <TicketQueue
            tickets={tickets}
            selectedTicketId={effectiveSelectedTicketId}
            onSelectTicket={setSelectedTicketId}
            isZen={isRelaxedMode}
            isTutorial={mode === "tutorial"}
          />
        </section>

        {/* Central Workbench: Mobile stacked, Desktop side-by-side */}
        <section className="relative flex flex-1 flex-col justify-between gap-2.5 md:grid md:grid-cols-12 md:items-start md:gap-4">
          {/* Cup Preview Column */}
          <div className="md:col-span-5">
            <CupPreview
              cup={cup}
              brewingLabel={brewingLabel}
              feedbackBanner={feedbackBanner}
              particles={particles}
              shake={shake}
              hitStop={hitStop}
            />

            {/* Non-blocking wrong-drink feedback toast: beneath the cup, above the buttons */}
            <MistakeToast notice={mistakeNotice} />

            {/* Subtle shift status strip */}
            {phase === "playing" && (
              <div className="mt-2 flex items-center justify-between px-1 text-[11px] font-semibold text-[var(--cafe-muted)]">
                <span>
                  Served: <strong className="text-[var(--cafe-ink)]">{drinksServed}</strong>
                  {mode === "tutorial" && `/${TUTORIAL_GOAL}`}
                </span>
                {!isRelaxedMode ? (
                  <span>
                    Walkouts:{" "}
                    <strong
                      className={
                        walkouts >= activeConfig.walkoutLimit - 1
                          ? "text-red-600"
                          : "text-[var(--cafe-ink)]"
                      }
                    >
                      {walkouts}/{activeConfig.walkoutLimit}
                    </strong>
                  </span>
                ) : (
                  <span className="font-bold text-emerald-700">
                    {mode === "tutorial"
                      ? "Tutorial · Follow highlighted ingredients"
                      : "Zen Practice · No Walkouts"}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setProgress((p) => ({ ...p, muted: !p.muted }))}
                  className="inline-flex items-center gap-1 sm:hidden"
                >
                  {progress.muted ? (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{progress.muted ? "Muted" : "SFX"}</span>
                </button>
              </div>
            )}
          </div>

          {/* Station Deck Column */}
          <div className="mt-auto md:col-span-7 md:mt-0">
            <StationDeck
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              cup={cup}
              isBrewing={Boolean(brewingLabel)}
              canServe={
                phase === "playing" &&
                Boolean(selectedTicket) &&
                cup.size !== null &&
                cup.temp !== null
              }
              isTutorial={mode === "tutorial"}
              hintTab={diegeticHint?.tab ?? null}
              hintTarget={mode === "tutorial" ? (diegeticHint?.targetId ?? null) : null}
              hintText={diegeticHint?.hint ?? null}
              onSelectSize={handleSelectSize}
              onSelectTemp={handleSelectTemp}
              onAddEspresso={handleAddEspresso}
              onToggleDrip={handleToggleDrip}
              onToggleColdBrew={handleToggleColdBrew}
              onToggleHotWater={handleToggleHotWater}
              onSelectMilk={handleSelectMilk}
              onToggleFoam={handleToggleFoam}
              onToggleIce={handleToggleIce}
              onToggleSyrup={handleToggleSyrup}
              onAddSugar={handleAddSugar}
              onToggleWhip={handleToggleWhip}
              onServe={handleServe}
              onDump={handleDump}
            />
          </div>

          {/* 1-Tap Boot-to-Play Overlay */}
          {phase === "ready" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[var(--cafe-bg)]/82 p-4 backdrop-blur-[3px]">
              <div className="animate-pop-in w-full max-w-sm rounded-3xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-surface)] p-5 text-center shadow-xl">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--cafe-primary)] text-white shadow-md">
                  <Flame className="h-6 w-6" aria-hidden="true" />
                </div>
                {!progress.tutorialCompleted ? (
                  <>
                    <h2 className="mt-3 text-xl font-extrabold tracking-tight">
                      Welcome to Brew Rush
                    </h2>
                    <p className="mt-1 text-xs font-medium text-[var(--cafe-muted)]">
                      Make 5 guided drinks in relaxed Zen mode — every ingredient lights up as you go.
                    </p>
                    <button
                      type="button"
                      onClick={() => startShift("tutorial", 1)}
                      className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 text-base font-extrabold text-white shadow-md transition-all hover:bg-emerald-700 active:scale-[0.97]"
                    >
                      <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>Start Tutorial</span>
                    </button>
                  </>
                ) : (
                  <>
                    <h2 className="mt-3 text-xl font-extrabold tracking-tight">
                      Level {levelNum}: {getLevelConfig(levelNum).name}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-[var(--cafe-muted)]">
                      {getLevelConfig(levelNum).subtitle}
                    </p>
                    <button
                      type="button"
                      onClick={() => startShift("campaign", levelNum)}
                      className="mt-4 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cafe-primary)] px-6 text-base font-extrabold text-white shadow-md transition-all hover:brightness-110 active:scale-[0.97]"
                    >
                      <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                      <span>Open Shift</span>
                    </button>
                  </>
                )}

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startShift("daily", 0)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-3 text-xs font-extrabold hover:border-[var(--cafe-primary)]"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[var(--cafe-primary)]" aria-hidden="true" />
                    <span>Daily Shift</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startShift("zen", levelNum)}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-3 text-xs font-extrabold hover:border-emerald-600"
                  >
                    <InfinityIcon className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Zen Mode</span>
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--cafe-border)] pt-3 text-[11px] font-semibold text-[var(--cafe-muted)]">
                  <button
                    type="button"
                    onClick={() => setShowLeaderboard(true)}
                    className="inline-flex items-center gap-1 hover:text-[var(--cafe-primary)]"
                  >
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{effectiveDisplayName || "Set Barista Name"}</span>
                  </button>
                  {!signedInUser ? (
                    <Link
                      href="/auth"
                      className="inline-flex items-center gap-1 text-[var(--cafe-primary)] hover:underline"
                    >
                      <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sign in</span>
                    </Link>
                  ) : (
                    <span className="text-emerald-700 font-bold">Cloud Sync On</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Tutorial Complete Overlay (after 5 drinks) */}
          {phase === "tutorial_done" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[var(--cafe-bg)]/85 p-4 backdrop-blur-sm">
              <div className="animate-pop-in w-full max-w-sm rounded-3xl border-2 border-emerald-500/50 bg-[var(--cafe-surface)] p-6 text-center shadow-xl">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md">
                  <Flame className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="mt-3 text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  5/5 Tutorial Drinks Complete
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight">
                  Ready to put your skills to the test?
                </h2>
                <button
                  type="button"
                  onClick={() => startShift("campaign", 1)}
                  className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--cafe-primary)] px-6 text-base font-extrabold text-white shadow-md transition-all hover:brightness-110 active:scale-[0.97]"
                >
                  <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                  <span>Start campaign</span>
                </button>
                <button
                  type="button"
                  onClick={() => startShift("zen", 1)}
                  className="mt-2.5 min-h-[44px] w-full rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] text-xs font-bold text-[var(--cafe-ink)] hover:border-emerald-600"
                >
                  Keep practicing in Zen Mode
                </button>
              </div>
            </div>
          )}

          {/* Pause Overlay */}
          {phase === "paused" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[var(--cafe-bg)]/85 p-4 backdrop-blur-sm">
              <div className="animate-pop-in w-full max-w-xs rounded-3xl border border-[var(--cafe-border)] bg-[var(--cafe-surface)] p-5 text-center shadow-xl">
                <h2 className="text-lg font-extrabold">Shift Paused</h2>
                <p className="mt-1 text-xs text-[var(--cafe-muted)]">{activeConfig.name}</p>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setPhase("playing")}
                    className="min-h-[48px] rounded-xl bg-[var(--cafe-primary)] text-sm font-extrabold text-white hover:brightness-110"
                  >
                    Resume Shift
                  </button>
                  <button
                    type="button"
                    onClick={() => startShift(mode, levelNum)}
                    className="min-h-[44px] rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] text-xs font-bold"
                  >
                    Restart Shift
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLevels(true);
                    }}
                    className="min-h-[44px] rounded-xl border border-[var(--cafe-border)] bg-[var(--cafe-mat)] text-xs font-bold"
                  >
                    Change Level / Mode
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Modals & Bottom Sheets */}
      <ModalSheet
        open={showCafeMenu}
        onClose={() => setShowCafeMenu(false)}
        title="Cafe Menu"
        subtitle={
          mode === "daily"
            ? `Daily Shift · ${localDateKey}`
            : mode === "tutorial"
              ? "Barista Tutorial · Guided Zen"
              : mode === "zen"
                ? "Endless Zen Bar · Full 12-Drink Menu"
                : `Level ${levelNum} · ${activeConfig.name}`
        }
        maxWidthClass="md:max-w-sm"
      >
        <div className="space-y-2">
          {phase === "playing" && (
            <button
              type="button"
              onClick={() => {
                setShowCafeMenu(false);
                setPhase("paused");
              }}
              className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-4 py-2.5 text-left text-sm font-bold text-[var(--cafe-ink)] transition-all hover:border-[var(--cafe-primary)] active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-2.5">
                <Pause className="h-4 w-4 text-[var(--cafe-primary)]" aria-hidden="true" />
                Pause Shift
              </span>
              <span className="text-xs text-[var(--cafe-muted)]">Take a breather</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setShowCafeMenu(false);
              setShowLevels(true);
            }}
            className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-4 py-2.5 text-left text-sm font-bold text-[var(--cafe-ink)] transition-all hover:border-[var(--cafe-primary)] active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-2.5">
              <Layers className="h-4 w-4 text-[var(--cafe-primary)]" aria-hidden="true" />
              Shifts &amp; Modes
            </span>
            <span className="text-xs text-[var(--cafe-muted)]">Tutorial · Campaign · Zen</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCafeMenu(false);
              setShowShop(true);
            }}
            className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-4 py-2.5 text-left text-sm font-bold text-[var(--cafe-ink)] transition-all hover:border-[var(--cafe-primary)] active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-2.5">
              <ShoppingBag className="h-4 w-4 text-[var(--cafe-primary)]" aria-hidden="true" />
              Upgrades &amp; Themes
            </span>
            {closestUnlock?.canAfford ? (
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                Upgrade ready
              </span>
            ) : (
              <span className="text-xs font-bold text-amber-700">
                {progress.coins.toLocaleString()} coins
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCafeMenu(false);
              setLeaderboardInitialTab(mode === "daily" ? "daily" : "all_time");
              setShowLeaderboard(true);
            }}
            className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-mat)] px-4 py-2.5 text-left text-sm font-bold text-[var(--cafe-ink)] transition-all hover:border-[var(--cafe-primary)] active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Leaderboard &amp; Profile
            </span>
            <span className="text-xs text-[var(--cafe-muted)]">Daily &amp; All-Time</span>
          </button>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                setProgress((prev) => ({ ...prev, muted: !prev.muted }))
              }
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-3 text-xs font-bold text-[var(--cafe-ink)] transition-all hover:border-[var(--cafe-primary)] active:scale-[0.98]"
            >
              {progress.muted ? (
                <VolumeX className="h-4 w-4 text-[var(--cafe-muted)]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              )}
              <span>{progress.muted ? "Sound: Off" : "Sound: On"}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setProgress((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }))
              }
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-surface)] px-3 text-xs font-bold text-[var(--cafe-ink)] transition-all hover:border-[var(--cafe-primary)] active:scale-[0.98]"
            >
              <Smartphone
                className={`h-4 w-4 ${
                  progress.hapticsEnabled ? "text-emerald-600" : "text-[var(--cafe-muted)]"
                }`}
                aria-hidden="true"
              />
              <span>{progress.hapticsEnabled ? "Haptics: On" : "Haptics: Off"}</span>
            </button>
          </div>
        </div>
      </ModalSheet>

      <RecipeSheet
        open={showRecipes}
        onClose={() => setShowRecipes(false)}
        hasSpecialtyMenu={effects.hasSpecialtyMenu}
      />

      <LevelSelectModal
        open={showLevels}
        onClose={() => setShowLevels(false)}
        progress={progress}
        localDateKey={localDateKey}
        currentMode={mode}
        currentLevel={levelNum}
        onStartCampaign={(lvl) => startShift("campaign", lvl)}
        onStartTutorial={() => startShift("tutorial", 1)}
        onStartDaily={() => startShift("daily", 0)}
        onStartZen={() => startShift("zen", levelNum)}
      />

      <UpgradesModal
        open={showShop}
        onClose={() => setShowShop(false)}
        progress={progress}
        onBuyUpgrade={handleBuyUpgrade}
        onBuyOrSelectTheme={handleBuyOrSelectTheme}
      />

      <LeaderboardModal
        open={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        localDateKey={localDateKey}
        guestId={guestId}
        displayName={effectiveDisplayName}
        signedInUser={signedInUser}
        onSaveDisplayName={handleSaveDisplayName}
        initialTab={leaderboardInitialTab}
      />

      <ShiftSummaryModal
        summary={shiftSummary}
        onClose={() => {
          setShiftSummary(null);
          setPhase("ready");
        }}
        onPlayAgain={() => startShift(mode, levelNum)}
        onNextLevel={(next) => startShift("campaign", next)}
        onOpenShop={() => {
          setShiftSummary(null);
          setPhase("ready");
          setShowShop(true);
        }}
        onOpenLeaderboard={() => {
          setLeaderboardInitialTab(mode === "daily" ? "daily" : "all_time");
          setShowLeaderboard(true);
        }}
        closestUnlock={closestUnlock}
        displayName={effectiveDisplayName}
        scoreSubmitted={scoreSubmitted}
        onSubmitWithGuestName={async (name) => {
          const saved = await handleSaveDisplayName(name);
          if (saved.ok && shiftSummary) {
            await submitScoreToBoard({ summary: shiftSummary, nameToUse: name });
          }
        }}
      />
    </div>
  );
}
