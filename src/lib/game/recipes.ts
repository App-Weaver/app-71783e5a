import type {
  CupSize,
  CupState,
  DrinkId,
  DrinkRecipe,
  MilkType,
  ModifierId,
  OrderTicket,
  ServeEvaluation,
  SyrupType,
} from "./types";

export const EMPTY_CUP: CupState = {
  size: null,
  temp: null,
  espressoShots: 0,
  dripCoffee: false,
  coldBrew: false,
  hotWater: false,
  milk: null,
  steamedFoam: false,
  ice: false,
  syrups: [],
  sugar: 0,
  whip: false,
};

export const RECIPES: Record<DrinkId, DrinkRecipe> = {
  black_coffee: {
    id: "black_coffee",
    name: "Black Coffee",
    shortName: "Black Coffee",
    baseCoins: 12,
    baseScore: 100,
    allowedTemps: ["hot", "iced"],
    defaultShots: 0,
    needsDrip: true,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: null,
    needsFoam: false,
    defaultSyrups: [],
    defaultWhip: false,
    summary: "Drip Coffee (add Ice if Iced)",
  },
  americano: {
    id: "americano",
    name: "Americano",
    shortName: "Americano",
    baseCoins: 15,
    baseScore: 125,
    allowedTemps: ["hot", "iced"],
    defaultShots: 1,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: true,
    defaultMilk: null,
    needsFoam: false,
    defaultSyrups: [],
    defaultWhip: false,
    summary: "Espresso + Hot Water (add Ice if Iced)",
  },
  latte: {
    id: "latte",
    name: "Cafe Latte",
    shortName: "Latte",
    baseCoins: 18,
    baseScore: 145,
    allowedTemps: ["hot", "iced"],
    defaultShots: 1,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "whole",
    needsFoam: false,
    defaultSyrups: [],
    defaultWhip: false,
    summary: "Espresso + Whole Milk (or mod milk)",
  },
  cappuccino: {
    id: "cappuccino",
    name: "Cappuccino",
    shortName: "Cappuccino",
    baseCoins: 20,
    baseScore: 165,
    allowedTemps: ["hot"],
    defaultShots: 1,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "whole",
    needsFoam: true,
    defaultSyrups: [],
    defaultWhip: false,
    summary: "Espresso + Milk + Steamed Foam",
  },
  cold_brew: {
    id: "cold_brew",
    name: "Cold Brew",
    shortName: "Cold Brew",
    baseCoins: 17,
    baseScore: 140,
    allowedTemps: ["iced"],
    defaultShots: 0,
    needsDrip: false,
    needsColdBrew: true,
    needsHotWater: false,
    defaultMilk: null,
    needsFoam: false,
    defaultSyrups: [],
    defaultWhip: false,
    summary: "Iced Cup + Cold Brew Tap + Ice",
  },
  mocha: {
    id: "mocha",
    name: "Cafe Mocha",
    shortName: "Mocha",
    baseCoins: 24,
    baseScore: 190,
    allowedTemps: ["hot", "iced"],
    defaultShots: 1,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "whole",
    needsFoam: false,
    defaultSyrups: ["mocha"],
    defaultWhip: true,
    summary: "Espresso + Milk + Mocha + Whip",
  },
  caramel_macchiato: {
    id: "caramel_macchiato",
    name: "Caramel Macchiato",
    shortName: "Macchiato",
    baseCoins: 30,
    baseScore: 235,
    allowedTemps: ["hot", "iced"],
    defaultShots: 1,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "whole",
    needsFoam: true,
    defaultSyrups: ["vanilla", "caramel"],
    defaultWhip: false,
    specialty: true,
    summary: "Espresso + Milk + Foam + Vanilla + Caramel",
  },
  hazelnut_breve: {
    id: "hazelnut_breve",
    name: "Hazelnut Breve",
    shortName: "Hazelnut Breve",
    baseCoins: 32,
    baseScore: 250,
    allowedTemps: ["hot", "iced"],
    defaultShots: 2,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "creamer",
    needsFoam: true,
    defaultSyrups: ["hazelnut"],
    defaultWhip: false,
    specialty: true,
    summary: "2× Espresso + Creamer + Foam + Hazelnut",
  },
  flat_white: {
    id: "flat_white",
    name: "Flat White",
    shortName: "Flat White",
    baseCoins: 23,
    baseScore: 185,
    allowedTemps: ["hot"],
    defaultShots: 2,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "whole",
    needsFoam: true,
    defaultSyrups: [],
    defaultWhip: false,
    summary: "2× Espresso + Whole Milk + Steamed Foam",
  },
  cafe_au_lait: {
    id: "cafe_au_lait",
    name: "Cafe au Lait",
    shortName: "Cafe au Lait",
    baseCoins: 19,
    baseScore: 155,
    allowedTemps: ["hot", "iced"],
    defaultShots: 0,
    needsDrip: true,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "whole",
    needsFoam: true,
    defaultSyrups: [],
    defaultWhip: false,
    summary: "Drip Coffee + Whole Milk + Steamed Foam",
  },
  vanilla_cold_brew: {
    id: "vanilla_cold_brew",
    name: "Vanilla Cream Cold Brew",
    shortName: "Vanilla CB",
    baseCoins: 25,
    baseScore: 200,
    allowedTemps: ["iced"],
    defaultShots: 0,
    needsDrip: false,
    needsColdBrew: true,
    needsHotWater: false,
    defaultMilk: "creamer",
    needsFoam: false,
    defaultSyrups: ["vanilla"],
    defaultWhip: false,
    summary: "Iced Cup + Cold Brew + Creamer + Vanilla + Ice",
  },
  caramel_mocha: {
    id: "caramel_mocha",
    name: "Caramel Mocha",
    shortName: "Caramel Mocha",
    baseCoins: 28,
    baseScore: 220,
    allowedTemps: ["hot", "iced"],
    defaultShots: 1,
    needsDrip: false,
    needsColdBrew: false,
    needsHotWater: false,
    defaultMilk: "whole",
    needsFoam: false,
    defaultSyrups: ["mocha", "caramel"],
    defaultWhip: true,
    summary: "Espresso + Milk + Mocha + Caramel + Whip",
  },
};

export const RECIPE_LIST: DrinkRecipe[] = Object.values(RECIPES);

export const MODIFIER_META: Record<
  ModifierId,
  { label: string; shortLabel: string; category: "milk" | "brew" | "syrup" | "extra" }
> = {
  oat_milk: { label: "Oat Milk", shortLabel: "Oat", category: "milk" },
  almond_milk: { label: "Almond Milk", shortLabel: "Almond", category: "milk" },
  creamer: { label: "Creamer", shortLabel: "Creamer", category: "milk" },
  extra_shot: { label: "Extra Shot", shortLabel: "+1 Shot", category: "brew" },
  vanilla: { label: "Vanilla", shortLabel: "Vanilla", category: "syrup" },
  caramel: { label: "Caramel", shortLabel: "Caramel", category: "syrup" },
  hazelnut: { label: "Hazelnut", shortLabel: "Hazelnut", category: "syrup" },
  mocha: { label: "Mocha", shortLabel: "Mocha", category: "syrup" },
  sugar: { label: "Sugar", shortLabel: "Sugar", category: "extra" },
  whip: { label: "Whipped Cream", shortLabel: "Whip", category: "extra" },
};

export const MILK_LABELS: Record<MilkType, string> = {
  whole: "Whole Milk",
  oat: "Oat Milk",
  almond: "Almond Milk",
  creamer: "Creamer",
};

export const SYRUP_LABELS: Record<SyrupType, string> = {
  vanilla: "Vanilla",
  caramel: "Caramel",
  hazelnut: "Hazelnut",
  mocha: "Mocha",
};

export const SIZE_LABELS: Record<CupSize, string> = {
  S: "Small",
  M: "Medium",
  L: "Large",
};

export function getExpectedBuild(ticket: OrderTicket) {
  const recipe = RECIPES[ticket.drinkId];
  const mods = new Set(ticket.modifiers);

  const expectedShots =
    recipe.defaultShots + (mods.has("extra_shot") ? 1 : 0);

  let expectedMilk: MilkType | null = recipe.defaultMilk;
  if (mods.has("oat_milk")) expectedMilk = "oat";
  else if (mods.has("almond_milk")) expectedMilk = "almond";
  else if (mods.has("creamer")) expectedMilk = "creamer";

  const expectedSyrups = new Set<SyrupType>(recipe.defaultSyrups);
  if (mods.has("vanilla")) expectedSyrups.add("vanilla");
  if (mods.has("caramel")) expectedSyrups.add("caramel");
  if (mods.has("hazelnut")) expectedSyrups.add("hazelnut");
  if (mods.has("mocha")) expectedSyrups.add("mocha");

  const expectedWhip = recipe.defaultWhip || mods.has("whip");
  const expectedSugar = mods.has("sugar") ? 1 : 0;
  const expectedIce = ticket.temp === "iced";

  return {
    size: ticket.size,
    temp: ticket.temp,
    espressoShots: expectedShots,
    dripCoffee: recipe.needsDrip,
    coldBrew: recipe.needsColdBrew,
    hotWater: recipe.needsHotWater,
    milk: expectedMilk,
    steamedFoam: recipe.needsFoam,
    ice: expectedIce,
    syrups: Array.from(expectedSyrups),
    sugar: expectedSugar,
    whip: expectedWhip,
  };
}

export function evaluateCup(
  cup: CupState,
  ticket: OrderTicket,
  combo: number,
  options: {
    tipMultiplier: number;
    comboBonusMultiplier: number;
    modifierSpeedBonus: number;
  },
): ServeEvaluation {
  const expected = getExpectedBuild(ticket);
  const recipe = RECIPES[ticket.drinkId];

  let totalWeight = 0;
  let earnedWeight = 0;
  const mistakes: string[] = [];

  const check = (ok: boolean, weight: number, errorMsg: string) => {
    totalWeight += weight;
    if (ok) {
      earnedWeight += weight;
    } else {
      mistakes.push(errorMsg);
    }
  };

  // Cup size & temp
  check(
    cup.size === expected.size,
    18,
    cup.size ? `Wrong size (wanted ${expected.size})` : `Pick ${expected.size} cup`,
  );
  check(
    cup.temp === expected.temp,
    16,
    cup.temp
      ? `Wrong temp (wanted ${expected.temp === "hot" ? "Hot" : "Iced"})`
      : `Pick ${expected.temp === "hot" ? "Hot" : "Iced"} cup`,
  );

  // Base brewers
  if (expected.espressoShots > 0) {
    check(
      cup.espressoShots === expected.espressoShots,
      22,
      cup.espressoShots < expected.espressoShots
        ? `Need ${expected.espressoShots}× Espresso (had ${cup.espressoShots})`
        : `Too many shots (wanted ${expected.espressoShots})`,
    );
  } else if (cup.espressoShots > 0) {
    check(false, 12, "Unrequested Espresso shot");
  }

  if (expected.dripCoffee) {
    check(cup.dripCoffee, 22, "Missing Drip Coffee");
  } else if (cup.dripCoffee) {
    check(false, 12, "Wrong base (Drip Coffee)");
  }

  if (expected.coldBrew) {
    check(cup.coldBrew, 22, "Missing Cold Brew");
  } else if (cup.coldBrew) {
    check(false, 12, "Wrong base (Cold Brew)");
  }

  if (expected.hotWater) {
    check(cup.hotWater, 14, "Missing Hot Water");
  } else if (cup.hotWater) {
    check(false, 8, "Unrequested Hot Water");
  }

  // Milk & Foam & Ice
  if (expected.milk !== null) {
    check(
      cup.milk === expected.milk,
      18,
      cup.milk
        ? `Wrong milk (wanted ${MILK_LABELS[expected.milk]})`
        : `Missing ${MILK_LABELS[expected.milk]}`,
    );
  } else if (cup.milk !== null) {
    check(false, 10, `No milk requested (${MILK_LABELS[cup.milk]})`);
  }

  if (expected.steamedFoam) {
    check(cup.steamedFoam, 12, "Missing Steamed Foam");
  } else if (cup.steamedFoam) {
    check(false, 6, "Unrequested Foam");
  }

  if (expected.ice) {
    check(cup.ice, 12, "Missing Ice Scoop");
  } else if (cup.ice) {
    check(false, 10, "Ice in a Hot drink");
  }

  // Syrups
  const cupSyrupSet = new Set(cup.syrups);
  for (const s of expected.syrups) {
    check(cupSyrupSet.has(s), 12, `Missing ${SYRUP_LABELS[s]}`);
  }
  for (const s of cupSyrupSet) {
    if (!expected.syrups.includes(s)) {
      check(false, 8, `Extra ${SYRUP_LABELS[s]} not ordered`);
    }
  }

  // Sugar & Whip
  if (expected.sugar > 0) {
    check(cup.sugar >= 1, 10, "Missing Sugar");
  } else if (cup.sugar > 0) {
    check(false, 7, "Unrequested Sugar");
  }

  if (expected.whip) {
    check(cup.whip, 10, "Missing Whipped Cream");
  } else if (cup.whip) {
    check(false, 7, "Unrequested Whip");
  }

  const accuracy = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;
  const isPerfect = accuracy === 100 && mistakes.length === 0;
  const isPass = accuracy >= 70;

  if (!isPass) {
    return {
      accuracy,
      isPerfect: false,
      isPass: false,
      mistakes,
      pointsEarned: 0,
      coinsEarned: 0,
      speedBonus: 0,
      comboBonus: 0,
    };
  }

  const sizeMult = ticket.size === "L" ? 1.25 : ticket.size === "M" ? 1.1 : 1.0;
  const modCount = ticket.modifiers.length;
  const modScoreBonus = modCount * 22 * (1 + options.modifierSpeedBonus);
  const patienceRatio = Math.max(0, Math.min(1, ticket.patience / ticket.maxPatience));
  const speedBonus = Math.round(patienceRatio * 65);
  const nextCombo = isPerfect ? combo + 1 : 0;
  const comboBonus =
    isPerfect && nextCombo > 1
      ? Math.round((nextCombo - 1) * 30 * options.comboBonusMultiplier)
      : 0;

  const basePoints = Math.round((recipe.baseScore * sizeMult + modScoreBonus) * (accuracy / 100));
  const rushBonus = ticket.isRushBonus ? 40 : 0;
  const pointsEarned = basePoints + speedBonus + comboBonus + rushBonus;

  const rawCoins =
    (recipe.baseCoins * sizeMult + modCount * 4 + Math.round(patienceRatio * 8)) *
    (accuracy / 100) *
    (isPerfect ? 1.2 : 0.85) *
    options.tipMultiplier;
  const coinsEarned = Math.max(4, Math.round(rawCoins + (nextCombo >= 3 ? Math.min(12, nextCombo * 2) : 0)));

  return {
    accuracy,
    isPerfect,
    isPass,
    mistakes,
    pointsEarned,
    coinsEarned,
    speedBonus,
    comboBonus,
  };
}

export function getNextDiegeticHint(
  cup: CupState,
  ticket: OrderTicket | null,
): {
  tab: "cups" | "brewers" | "milk_ice" | "syrups" | "serve";
  targetId: string;
  hint: string;
} | null {
  if (!ticket) return null;
  const exp = getExpectedBuild(ticket);

  if (cup.size !== exp.size) {
    return {
      tab: "cups",
      targetId: `size:${exp.size}`,
      hint: `Pick ${SIZE_LABELS[exp.size]} cup`,
    };
  }
  if (cup.temp !== exp.temp) {
    return {
      tab: "cups",
      targetId: `temp:${exp.temp}`,
      hint: `Pick ${exp.temp === "hot" ? "Hot" : "Iced"} cup`,
    };
  }
  if (exp.dripCoffee && !cup.dripCoffee) {
    return { tab: "brewers", targetId: "brew:drip", hint: "Tap Drip Coffee" };
  }
  if (exp.coldBrew && !cup.coldBrew) {
    return { tab: "brewers", targetId: "brew:cold_brew", hint: "Tap Cold Brew Tap" };
  }
  if (cup.espressoShots < exp.espressoShots) {
    return {
      tab: "brewers",
      targetId: "brew:espresso",
      hint: `Pull Espresso (${exp.espressoShots}×)`,
    };
  }
  if (exp.hotWater && !cup.hotWater) {
    return { tab: "brewers", targetId: "brew:hot_water", hint: "Add Hot Water" };
  }
  if (exp.milk && cup.milk !== exp.milk) {
    return {
      tab: "milk_ice",
      targetId: `milk:${exp.milk}`,
      hint: `Pour ${MILK_LABELS[exp.milk]}`,
    };
  }
  if (exp.steamedFoam && !cup.steamedFoam) {
    return { tab: "milk_ice", targetId: "extra:foam", hint: "Add Steamed Foam" };
  }
  if (exp.ice && !cup.ice) {
    return { tab: "milk_ice", targetId: "extra:ice", hint: "Add Ice Scoop" };
  }
  for (const s of exp.syrups) {
    if (!cup.syrups.includes(s)) {
      return { tab: "syrups", targetId: `syrup:${s}`, hint: `Pump ${SYRUP_LABELS[s]}` };
    }
  }
  if (exp.sugar > 0 && cup.sugar < 1) {
    return { tab: "syrups", targetId: "extra:sugar", hint: "Add Sugar" };
  }
  if (exp.whip && !cup.whip) {
    return { tab: "syrups", targetId: "extra:whip", hint: "Top with Whip" };
  }
  return { tab: "serve", targetId: "serve", hint: "Ready — Tap Serve!" };
}
