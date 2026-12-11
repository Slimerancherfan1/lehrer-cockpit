import {
  BUILDING_CATALOG,
  COSMETIC_CATALOG,
  DEFAULT_QUESTS_FACTORY,
  DEFAULT_REAL_LIFE_REWARDS,
  FAITH_IMPULSES,
  WEEKLY_BOSSES,
  WORLD_THEMES,
  type FaithImpulse,
} from '../../data/gamificationCatalog';
import type {
  AvatarConfig,
  BuildingKindId,
  CockpitState,
  GamificationState,
  QuestCategory,
  QuestItem,
  RealLifeRewardCategory,
  RewardLogEntry,
  RewardVoucher,
  WeeklyBossState,
  WorldThemeId,
  WorldTileBuilding,
} from '../../types/cockpit';

export const GAMIFICATION_SCHEMA_VERSION = 2;
export const WORLD_TILE_COUNT = 16;
const COMBO_WINDOW_MS = 20 * 60 * 1000;

export function spawnWeeklyBoss(weekNumber: number): WeeklyBossState {
  const safeWeek = Math.max(1, weekNumber);
  const idx = safeWeek % WEEKLY_BOSSES.length;
  const tpl = WEEKLY_BOSSES[idx];
  return {
    weekNumber: safeWeek,
    bossIndex: idx,
    name: tpl.name,
    subtitle: tpl.subtitle,
    emoji: tpl.emoji,
    maxHp: tpl.maxHp,
    currentHp: tpl.maxHp,
    defeated: false,
    rewardClaimed: false,
  };
}

export function createDefaultAvatar(teacherName = 'Samuel'): AvatarConfig {
  return {
    name: teacherName || 'Samuel',
    skinTone: '#F4C9A5',
    hairStyle: 'short',
    hairColor: '#292524',
    outfitStyle: 'hoodie',
    outfitColor: '#0F766E',
    glasses: 'none',
    expression: 'smile',
    hat: 'hat-none',
    aura: 'aura-none',
    companion: 'comp-nathin',
    titleId: 'title-pionier',
  };
}

export function createFreshGamificationState(
  weekNumber = 48,
  teacherName = 'Samuel'
): GamificationState {
  return {
    gamificationVersion: GAMIFICATION_SCHEMA_VERSION,
    xp: 0,
    level: 0,
    coins: 0,
    totalCoinsEarned: 0,
    stars: 0,
    streakWeeks: 0,
    dailyStreak: 0,
    comboCount: 0,
    quests: DEFAULT_QUESTS_FACTORY(),
    worldTheme: 'morgenwiese',
    unlockedThemes: ['morgenwiese'],
    buildings: [],
    totalHarvests: 0,
    avatar: createDefaultAvatar(teacherName),
    unlockedCosmetics: ['hat-none', 'aura-none', 'comp-nathin', 'title-pionier'],
    realLifeRewards: DEFAULT_REAL_LIFE_REWARDS.map((r) => ({ ...r })),
    vouchers: [],
    chfPer100Coins: 5,
    enableChfTracker: true,
    weeklyBoss: spawnWeeklyBoss(weekNumber),
    gratitudeLog: [],
    customVerses: [],
    rewardHistory: [],
    pinnedRewardId: 'rew-coffee',
  };
}

/**
 * Stellt sicher, dass alte Demo-/v1-Spielstände (z. B. Level 4 / 480 XP)
 * sauber auf Level 0 / 0 Coins zurückgesetzt werden.
 */
export function ensureGamificationV2(state: CockpitState): CockpitState {
  const g = state.gamification;
  if (g && g.gamificationVersion === GAMIFICATION_SCHEMA_VERSION) {
    return state;
  }
  return {
    ...state,
    gamification: createFreshGamificationState(
      state.meta.currentWeekNumber,
      state.meta.teacherPrimary
    ),
  };
}

export interface WorldBonusSummary {
  printBonusPct: number;
  pendenzBonusPct: number;
  lessonBonusPct: number;
  harvestBonusPct: number;
  debriefBonusPct: number;
  examBonusPct: number;
  dailyBonusCoins: number;
  graceShield: boolean;
}

export function computeWorldBonuses(buildings: WorldTileBuilding[]): WorldBonusSummary {
  const summary: WorldBonusSummary = {
    printBonusPct: 0,
    pendenzBonusPct: 0,
    lessonBonusPct: 0,
    harvestBonusPct: 0,
    debriefBonusPct: 0,
    examBonusPct: 0,
    dailyBonusCoins: 0,
    graceShield: false,
  };

  for (const b of buildings) {
    const def = BUILDING_CATALOG[b.kind];
    if (!def) continue;
    const scale = b.level === 3 ? 2 : b.level === 2 ? 1.5 : 1;
    if (def.printBonusPct) summary.printBonusPct += Math.round(def.printBonusPct * scale);
    if (def.pendenzBonusPct) summary.pendenzBonusPct += Math.round(def.pendenzBonusPct * scale);
    if (def.lessonBonusPct) summary.lessonBonusPct += Math.round(def.lessonBonusPct * scale);
    if (def.harvestBonusPct) summary.harvestBonusPct += Math.round(def.harvestBonusPct * scale);
    if (def.debriefBonusPct) summary.debriefBonusPct += Math.round(def.debriefBonusPct * scale);
    if (def.examBonusPct) summary.examBonusPct += Math.round(def.examBonusPct * scale);
    if (def.dailyBonusCoins) summary.dailyBonusCoins += Math.round(def.dailyBonusCoins * scale);
    if (def.graceShield) summary.graceShield = true;
  }

  return summary;
}

export function getComboMultiplier(comboCount: number): number {
  if (comboCount >= 5) return 1.5;
  if (comboCount === 4) return 1.35;
  if (comboCount === 3) return 1.25;
  if (comboCount === 2) return 1.15;
  return 1;
}

export type ActivitySource =
  | 'print'
  | 'pendenz'
  | 'lesson'
  | 'debrief'
  | 'exam'
  | 'friday'
  | 'team'
  | 'week'
  | 'faith';

export interface ActivityRewardParams {
  source: ActivitySource;
  baseCoins: number;
  baseXp: number;
  baseStars?: number;
  bossDamage?: number;
  label: string;
  questUpdates?: Array<{ id: string; increment?: number; setValue?: number }>;
  growWorld?: boolean;
  nowIso?: string;
}

export interface ActivityRewardResult {
  nextState: CockpitState;
  earnedCoins: number;
  earnedXp: number;
  earnedStars: number;
  leveledUp: boolean;
  newLevel: number;
  bossJustDefeated: boolean;
  newlyReadyHarvests: number;
}

function appendRewardLog(
  history: RewardLogEntry[],
  entry: Omit<RewardLogEntry, 'id'>
): RewardLogEntry[] {
  const full: RewardLogEntry = {
    ...entry,
    id: `rlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  return [full, ...history].slice(0, 40);
}

function applyQuestUpdates(
  quests: QuestItem[],
  updates?: Array<{ id: string; increment?: number; setValue?: number }>
): QuestItem[] {
  if (!updates || updates.length === 0) return quests;
  return quests.map((q) => {
    const upd = updates.find((u) => u.id === q.id);
    if (!upd) return q;
    const nextCurrent =
      upd.setValue !== undefined
        ? Math.min(q.target, Math.max(0, upd.setValue))
        : Math.min(q.target, q.current + (upd.increment || 0));
    return {
      ...q,
      current: nextCurrent,
      completed: nextCurrent >= q.target,
    };
  });
}

function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T12:00:00Z`).getTime();
  const b = new Date(`${toIso}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function grantActivityReward(
  state: CockpitState,
  params: ActivityRewardParams
): ActivityRewardResult {
  const g = state.gamification;
  const nowIso = params.nowIso || new Date().toISOString();
  const nowMs = new Date(nowIso).getTime();
  const activeDate = state.meta.activeDemoDate;

  // Combo berechnen (innerhalb von 20 Minuten seit letzter Aktion)
  let nextCombo = 1;
  if (g.lastActionTimestamp) {
    const prevMs = new Date(g.lastActionTimestamp).getTime();
    if (!Number.isNaN(prevMs) && nowMs - prevMs <= COMBO_WINDOW_MS && nowMs >= prevMs) {
      nextCombo = Math.min(5, g.comboCount + 1);
    }
  }
  const comboMult = getComboMultiplier(nextCombo);

  // Welt-Boni je nach Aktivitäts-Typ
  const bonuses = computeWorldBonuses(g.buildings);
  let sourceBonusPct = 0;
  if (params.source === 'print') sourceBonusPct = bonuses.printBonusPct;
  else if (params.source === 'pendenz') sourceBonusPct = bonuses.pendenzBonusPct;
  else if (params.source === 'lesson') sourceBonusPct = bonuses.lessonBonusPct;
  else if (params.source === 'debrief') sourceBonusPct = bonuses.debriefBonusPct;
  else if (params.source === 'exam' || params.source === 'friday') {
    sourceBonusPct = bonuses.examBonusPct;
  }

  const earnedCoins = Math.max(
    0,
    Math.round(params.baseCoins * (1 + sourceBonusPct / 100) * comboMult)
  );
  const earnedXp = Math.max(0, Math.round(params.baseXp));
  const earnedStars = Math.max(0, params.baseStars || 0);

  const nextXp = g.xp + earnedXp;
  const nextLevel = Math.floor(nextXp / 150);
  const leveledUp = nextLevel > g.level;

  // Daily Streak aktualisieren
  let nextDailyStreak = g.dailyStreak;
  if (!g.lastActiveDate) {
    nextDailyStreak = 1;
  } else if (g.lastActiveDate !== activeDate) {
    const diff = daysBetweenIso(g.lastActiveDate, activeDate);
    if (diff === 1 || (diff > 1 && bonuses.graceShield)) {
      nextDailyStreak = g.dailyStreak + 1;
    } else if (diff > 1) {
      nextDailyStreak = 1;
    }
  }

  // Gebäude wachsen lassen
  let newlyReadyHarvests = 0;
  const shouldGrow = params.growWorld !== false;
  const nextBuildings = shouldGrow
    ? g.buildings.map((b) => {
        if (b.readyToHarvest) return b;
        const def = BUILDING_CATALOG[b.kind];
        const needed = def ? def.growthSteps : 3;
        const nextGrowth = Math.min(needed, b.growthProgress + 1);
        const nowReady = nextGrowth >= needed;
        if (nowReady && !b.readyToHarvest) {
          newlyReadyHarvests += 1;
        }
        return {
          ...b,
          growthProgress: nextGrowth,
          readyToHarvest: nowReady,
        };
      })
    : g.buildings;

  // Wochen-Boss Schaden zufügen
  const bossDamage = params.bossDamage ?? 0;
  let nextBoss = g.weeklyBoss;
  let bossJustDefeated = false;
  if (bossDamage > 0 && !nextBoss.defeated) {
    const nextHp = Math.max(0, nextBoss.currentHp - bossDamage);
    bossJustDefeated = nextHp === 0;
    nextBoss = {
      ...nextBoss,
      currentHp: nextHp,
      defeated: nextHp === 0,
    };
  }

  const nextQuests = applyQuestUpdates(g.quests, params.questUpdates);
  const nextHistory =
    earnedCoins > 0 || earnedXp > 0 || earnedStars > 0
      ? appendRewardLog(g.rewardHistory, {
          timestamp: nowIso,
          label: params.label,
          coinsDelta: earnedCoins,
          starsDelta: earnedStars || undefined,
          xpDelta: earnedXp || undefined,
        })
      : g.rewardHistory;

  const nextState: CockpitState = {
    ...state,
    gamification: {
      ...g,
      xp: nextXp,
      level: nextLevel,
      coins: g.coins + earnedCoins,
      totalCoinsEarned: g.totalCoinsEarned + earnedCoins,
      stars: g.stars + earnedStars,
      dailyStreak: nextDailyStreak,
      lastActiveDate: activeDate,
      comboCount: nextCombo,
      lastActionTimestamp: nowIso,
      buildings: nextBuildings,
      weeklyBoss: nextBoss,
      quests: nextQuests,
      rewardHistory: nextHistory,
    },
  };

  return {
    nextState,
    earnedCoins,
    earnedXp,
    earnedStars,
    leveledUp,
    newLevel: nextLevel,
    bossJustDefeated,
    newlyReadyHarvests,
  };
}

export function claimQuestReward(
  state: CockpitState,
  questId: string
): {
  nextState: CockpitState;
  claimed: boolean;
  coins: number;
  xp: number;
  stars: number;
  leveledUp: boolean;
} {
  const g = state.gamification;
  const quest = g.quests.find((q) => q.id === questId);
  if (!quest || !quest.completed || quest.claimed) {
    return { nextState: state, claimed: false, coins: 0, xp: 0, stars: 0, leveledUp: false };
  }

  const nextXp = g.xp + quest.xpReward;
  const nextLevel = Math.floor(nextXp / 150);
  const leveledUp = nextLevel > g.level;
  const stars = quest.starReward || 0;

  const nextState: CockpitState = {
    ...state,
    gamification: {
      ...g,
      xp: nextXp,
      level: nextLevel,
      coins: g.coins + quest.coinReward,
      totalCoinsEarned: g.totalCoinsEarned + quest.coinReward,
      stars: g.stars + stars,
      quests: g.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)),
      rewardHistory: appendRewardLog(g.rewardHistory, {
        timestamp: new Date().toISOString(),
        label: `Quest eingelöst: ${quest.title}`,
        coinsDelta: quest.coinReward,
        starsDelta: stars || undefined,
        xpDelta: quest.xpReward,
      }),
    },
  };

  return {
    nextState,
    claimed: true,
    coins: quest.coinReward,
    xp: quest.xpReward,
    stars,
    leveledUp,
  };
}

export function claimWeeklyBossChest(state: CockpitState): {
  nextState: CockpitState;
  claimed: boolean;
  coins: number;
  xp: number;
  stars: number;
} {
  const g = state.gamification;
  if (!g.weeklyBoss.defeated || g.weeklyBoss.rewardClaimed) {
    return { nextState: state, claimed: false, coins: 0, xp: 0, stars: 0 };
  }

  const coins = 150;
  const xp = 80;
  const stars = 2;
  const nextXp = g.xp + xp;

  return {
    claimed: true,
    coins,
    xp,
    stars,
    nextState: {
      ...state,
      gamification: {
        ...g,
        xp: nextXp,
        level: Math.floor(nextXp / 150),
        coins: g.coins + coins,
        totalCoinsEarned: g.totalCoinsEarned + coins,
        stars: g.stars + stars,
        weeklyBoss: {
          ...g.weeklyBoss,
          rewardClaimed: true,
        },
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: new Date().toISOString(),
          label: `Wochen-Boss besiegt: ${g.weeklyBoss.name}`,
          coinsDelta: coins,
          starsDelta: stars,
          xpDelta: xp,
        }),
      },
    },
  };
}

export function buildWorldStructure(
  state: CockpitState,
  tileIndex: number,
  kind: BuildingKindId
): { nextState: CockpitState; ok: boolean; reason?: string } {
  if (tileIndex < 0 || tileIndex >= WORLD_TILE_COUNT) {
    return { nextState: state, ok: false, reason: 'Ungültiges Feld.' };
  }
  const g = state.gamification;
  if (g.buildings.some((b) => b.tileIndex === tileIndex)) {
    return { nextState: state, ok: false, reason: 'Dieses Feld ist bereits bebaut.' };
  }
  const def = BUILDING_CATALOG[kind];
  if (!def) {
    return { nextState: state, ok: false, reason: 'Unbekanntes Bauwerk.' };
  }
  const starCost = def.costStars || 0;
  if (g.coins < def.costCoins || g.stars < starCost) {
    return {
      nextState: state,
      ok: false,
      reason: `Nicht genug Guthaben (benötigt ${def.costCoins} 🪙${starCost ? ` & ${starCost} ✨` : ''}).`,
    };
  }

  const newBuilding: WorldTileBuilding = {
    tileIndex,
    kind,
    level: 1,
    builtAt: new Date().toISOString(),
    growthProgress: 0,
    readyToHarvest: false,
    totalHarvestedCoins: 0,
  };

  return {
    ok: true,
    nextState: {
      ...state,
      gamification: {
        ...g,
        coins: g.coins - def.costCoins,
        stars: g.stars - starCost,
        buildings: [...g.buildings, newBuilding],
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: new Date().toISOString(),
          label: `Gebaut: ${def.name}`,
          coinsDelta: -def.costCoins,
          starsDelta: starCost ? -starCost : undefined,
        }),
      },
    },
  };
}

export function upgradeWorldStructure(
  state: CockpitState,
  tileIndex: number
): { nextState: CockpitState; ok: boolean; reason?: string } {
  const g = state.gamification;
  const target = g.buildings.find((b) => b.tileIndex === tileIndex);
  if (!target) {
    return { nextState: state, ok: false, reason: 'Kein Bauwerk auf diesem Feld.' };
  }
  if (target.level >= 3) {
    return { nextState: state, ok: false, reason: 'Bereits maximale Stufe (Lv. 3) erreicht.' };
  }
  const def = BUILDING_CATALOG[target.kind];
  const cost = target.level === 1 ? def.upgradeCostCoins[0] : def.upgradeCostCoins[1];
  if (g.coins < cost) {
    return {
      nextState: state,
      ok: false,
      reason: `Für Ausbau auf Lv. ${target.level + 1} fehlen noch ${cost - g.coins} 🪙.`,
    };
  }

  const nextLevel = (target.level + 1) as 2 | 3;

  return {
    ok: true,
    nextState: {
      ...state,
      gamification: {
        ...g,
        coins: g.coins - cost,
        buildings: g.buildings.map((b) =>
          b.tileIndex === tileIndex ? { ...b, level: nextLevel } : b
        ),
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: new Date().toISOString(),
          label: `Ausgebaut auf Lv. ${nextLevel}: ${def.name}`,
          coinsDelta: -cost,
        }),
      },
    },
  };
}

export function removeWorldStructure(
  state: CockpitState,
  tileIndex: number
): { nextState: CockpitState; ok: boolean; refundedCoins: number } {
  const g = state.gamification;
  const target = g.buildings.find((b) => b.tileIndex === tileIndex);
  if (!target) {
    return { nextState: state, ok: false, refundedCoins: 0 };
  }
  const def = BUILDING_CATALOG[target.kind];
  const refund = Math.round(def.costCoins * 0.5);
  return {
    ok: true,
    refundedCoins: refund,
    nextState: {
      ...state,
      gamification: {
        ...g,
        coins: g.coins + refund,
        buildings: g.buildings.filter((b) => b.tileIndex !== tileIndex),
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: new Date().toISOString(),
          label: `Rückbau (${def.name}) — 50% Erstattung`,
          coinsDelta: refund,
        }),
      },
    },
  };
}

function calculateTileYield(
  building: WorldTileBuilding,
  harvestBonusPct: number
): { coins: number; stars: number } {
  const def = BUILDING_CATALOG[building.kind];
  if (!def) return { coins: 0, stars: 0 };
  const levelMult = building.level === 3 ? 1.85 : building.level === 2 ? 1.4 : 1;
  const coins = Math.round(def.baseHarvestCoins * levelMult * (1 + harvestBonusPct / 100));
  const stars = def.harvestStars
    ? building.level === 3
      ? def.harvestStars + 1
      : def.harvestStars
    : 0;
  return { coins, stars };
}

export function harvestTile(
  state: CockpitState,
  tileIndex: number
): { nextState: CockpitState; coins: number; stars: number; harvested: boolean } {
  const g = state.gamification;
  const target = g.buildings.find((b) => b.tileIndex === tileIndex);
  if (!target || !target.readyToHarvest) {
    return { nextState: state, coins: 0, stars: 0, harvested: false };
  }

  const bonuses = computeWorldBonuses(g.buildings);
  const { coins, stars } = calculateTileYield(target, bonuses.harvestBonusPct);
  const def = BUILDING_CATALOG[target.kind];

  return {
    harvested: true,
    coins,
    stars,
    nextState: {
      ...state,
      gamification: {
        ...g,
        coins: g.coins + coins,
        totalCoinsEarned: g.totalCoinsEarned + coins,
        stars: g.stars + stars,
        totalHarvests: g.totalHarvests + 1,
        buildings: g.buildings.map((b) =>
          b.tileIndex === tileIndex
            ? {
                ...b,
                growthProgress: 0,
                readyToHarvest: false,
                totalHarvestedCoins: b.totalHarvestedCoins + coins,
              }
            : b
        ),
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: new Date().toISOString(),
          label: `Geerntet: ${def.name}`,
          coinsDelta: coins,
          starsDelta: stars || undefined,
        }),
      },
    },
  };
}

export function harvestAllTiles(state: CockpitState): {
  nextState: CockpitState;
  totalCoins: number;
  totalStars: number;
  count: number;
} {
  const g = state.gamification;
  const ready = g.buildings.filter((b) => b.readyToHarvest);
  if (ready.length === 0) {
    return { nextState: state, totalCoins: 0, totalStars: 0, count: 0 };
  }

  const bonuses = computeWorldBonuses(g.buildings);
  let totalCoins = 0;
  let totalStars = 0;

  const nextBuildings = g.buildings.map((b) => {
    if (!b.readyToHarvest) return b;
    const y = calculateTileYield(b, bonuses.harvestBonusPct);
    totalCoins += y.coins;
    totalStars += y.stars;
    return {
      ...b,
      growthProgress: 0,
      readyToHarvest: false,
      totalHarvestedCoins: b.totalHarvestedCoins + y.coins,
    };
  });

  return {
    count: ready.length,
    totalCoins,
    totalStars,
    nextState: {
      ...state,
      gamification: {
        ...g,
        coins: g.coins + totalCoins,
        totalCoinsEarned: g.totalCoinsEarned + totalCoins,
        stars: g.stars + totalStars,
        totalHarvests: g.totalHarvests + ready.length,
        buildings: nextBuildings,
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: new Date().toISOString(),
          label: `Sammel-Ernte (${ready.length} Bauwerke)`,
          coinsDelta: totalCoins,
          starsDelta: totalStars || undefined,
        }),
      },
    },
  };
}

export function buyRealLifeReward(
  state: CockpitState,
  rewardId: string
): { nextState: CockpitState; ok: boolean; voucher?: RewardVoucher; reason?: string } {
  const g = state.gamification;
  const item = g.realLifeRewards.find((r) => r.id === rewardId);
  if (!item) {
    return { nextState: state, ok: false, reason: 'Belohnung nicht gefunden.' };
  }
  const starCost = item.starCost || 0;
  if (g.coins < item.coinCost || g.stars < starCost) {
    return {
      nextState: state,
      ok: false,
      reason: `Noch nicht genug Coins/Sterne (benötigt ${item.coinCost} 🪙${starCost ? ` & ${starCost} ✨` : ''}).`,
    };
  }

  const voucher: RewardVoucher = {
    id: `vch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    rewardId: item.id,
    title: item.title,
    emoji: item.emoji,
    category: item.category,
    coinCost: item.coinCost,
    chfValue: item.chfValue,
    durationMinutes: item.durationMinutes,
    purchasedAt: new Date().toISOString(),
  };

  const bonusStars = item.bonusStarsOnRedeem || 0;

  return {
    ok: true,
    voucher,
    nextState: {
      ...state,
      gamification: {
        ...g,
        coins: g.coins - item.coinCost,
        stars: g.stars - starCost + bonusStars,
        vouchers: [voucher, ...g.vouchers],
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: voucher.purchasedAt,
          label: `Gutschein geholt: ${item.title}`,
          coinsDelta: -item.coinCost,
          starsDelta: bonusStars - starCost || undefined,
        }),
      },
    },
  };
}

export function redeemVoucher(
  state: CockpitState,
  voucherId: string,
  reflectionNote?: string
): { nextState: CockpitState; ok: boolean } {
  const g = state.gamification;
  const voucher = g.vouchers.find((v) => v.id === voucherId);
  if (!voucher || voucher.redeemedAt) {
    return { nextState: state, ok: false };
  }

  const nowIso = new Date().toISOString();
  const cleanNote = reflectionNote?.trim();
  const nextLog = cleanNote
    ? [
        {
          id: `grat-${Date.now()}`,
          date: state.meta.activeDemoDate,
          text: `${voucher.emoji} ${voucher.title}: ${cleanNote}`,
          kind: 'milestone' as const,
        },
        ...g.gratitudeLog,
      ]
    : g.gratitudeLog;

  return {
    ok: true,
    nextState: {
      ...state,
      gamification: {
        ...g,
        vouchers: g.vouchers.map((v) =>
          v.id === voucherId
            ? { ...v, redeemedAt: nowIso, reflectionNote: cleanNote || undefined }
            : v
        ),
        gratitudeLog: nextLog,
      },
    },
  };
}

export function buyCosmeticItem(
  state: CockpitState,
  cosmeticId: string
): { nextState: CockpitState; ok: boolean; reason?: string } {
  const g = state.gamification;
  const def = COSMETIC_CATALOG.find((c) => c.id === cosmeticId);
  if (!def) return { nextState: state, ok: false, reason: 'Item nicht gefunden.' };

  if (g.unlockedCosmetics.includes(cosmeticId)) {
    return { nextState: equipCosmeticItem(state, cosmeticId), ok: true };
  }

  const starCost = def.costStars || 0;
  if (g.coins < def.costCoins || g.stars < starCost) {
    return {
      nextState: state,
      ok: false,
      reason: `Zu wenig Coins/Sterne (benötigt ${def.costCoins} 🪙${starCost ? ` & ${starCost} ✨` : ''}).`,
    };
  }

  const boughtState: CockpitState = {
    ...state,
    gamification: {
      ...g,
      coins: g.coins - def.costCoins,
      stars: g.stars - starCost,
      unlockedCosmetics: [...g.unlockedCosmetics, cosmeticId],
      rewardHistory: appendRewardLog(g.rewardHistory, {
        timestamp: new Date().toISOString(),
        label: `Avatar-Stil freigeschaltet: ${def.name}`,
        coinsDelta: -def.costCoins,
        starsDelta: starCost ? -starCost : undefined,
      }),
    },
  };

  return { nextState: equipCosmeticItem(boughtState, cosmeticId), ok: true };
}

export function equipCosmeticItem(state: CockpitState, cosmeticId: string): CockpitState {
  const g = state.gamification;
  if (!g.unlockedCosmetics.includes(cosmeticId)) return state;
  const def = COSMETIC_CATALOG.find((c) => c.id === cosmeticId);
  if (!def) return state;

  const patch: Partial<AvatarConfig> = {};
  if (def.slot === 'hat') patch.hat = def.id;
  else if (def.slot === 'aura') patch.aura = def.id;
  else if (def.slot === 'companion') patch.companion = def.id;
  else if (def.slot === 'title') patch.titleId = def.id;

  return {
    ...state,
    gamification: {
      ...g,
      avatar: { ...g.avatar, ...patch },
    },
  };
}

export function buyWorldTheme(
  state: CockpitState,
  themeId: WorldThemeId
): { nextState: CockpitState; ok: boolean; reason?: string } {
  const g = state.gamification;
  if (g.unlockedThemes.includes(themeId)) {
    return { nextState: equipWorldTheme(state, themeId), ok: true };
  }
  const def = WORLD_THEMES[themeId];
  if (!def) return { nextState: state, ok: false, reason: 'Welt-Thema unbekannt.' };

  const starCost = def.costStars || 0;
  if (g.coins < def.costCoins || g.stars < starCost) {
    return {
      nextState: state,
      ok: false,
      reason: `Benötigt ${def.costCoins} 🪙${starCost ? ` & ${starCost} ✨` : ''}.`,
    };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      gamification: {
        ...g,
        coins: g.coins - def.costCoins,
        stars: g.stars - starCost,
        unlockedThemes: [...g.unlockedThemes, themeId],
        worldTheme: themeId,
        rewardHistory: appendRewardLog(g.rewardHistory, {
          timestamp: new Date().toISOString(),
          label: `Welt-Thema freigeschaltet: ${def.name}`,
          coinsDelta: -def.costCoins,
          starsDelta: starCost ? -starCost : undefined,
        }),
      },
    },
  };
}

export function equipWorldTheme(state: CockpitState, themeId: WorldThemeId): CockpitState {
  if (!state.gamification.unlockedThemes.includes(themeId)) return state;
  return {
    ...state,
    gamification: {
      ...state.gamification,
      worldTheme: themeId,
    },
  };
}

export function claimDailyBlessing(
  state: CockpitState,
  dateIso: string
): { nextState: CockpitState; alreadyClaimed: boolean; coins: number; stars: number } {
  const g = state.gamification;
  if (g.lastDailyBlessingDate === dateIso) {
    return { nextState: state, alreadyClaimed: true, coins: 0, stars: 0 };
  }
  const bonuses = computeWorldBonuses(g.buildings);
  const res = grantActivityReward(
    {
      ...state,
      gamification: {
        ...g,
        lastDailyBlessingDate: dateIso,
      },
    },
    {
      source: 'faith',
      baseCoins: 20 + bonuses.dailyBonusCoins,
      baseXp: 15,
      baseStars: 1,
      bossDamage: 10,
      label: 'Täglicher Morgen-Segen & Impuls',
      questUpdates: [{ id: 'q-daily-blessing', setValue: 1 }],
    }
  );
  return {
    nextState: res.nextState,
    alreadyClaimed: false,
    coins: res.earnedCoins,
    stars: res.earnedStars,
  };
}

export function addGratitudeEntry(
  state: CockpitState,
  text: string,
  dateIso: string,
  kind: 'gratitude' | 'prayer' = 'gratitude'
): { nextState: CockpitState; earnedCoins: number; earnedStars: number } {
  const trimmed = text.trim();
  if (!trimmed) return { nextState: state, earnedCoins: 0, earnedStars: 0 };

  const entry = {
    id: `grat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    date: dateIso,
    text: trimmed,
    kind,
  };

  const withEntry: CockpitState = {
    ...state,
    gamification: {
      ...state.gamification,
      gratitudeLog: [entry, ...state.gamification.gratitudeLog].slice(0, 60),
    },
  };

  const alreadyRecordedToday = state.gamification.gratitudeLog.some(
    (e) => e.date === dateIso && e.kind !== 'milestone'
  );

  if (alreadyRecordedToday) {
    return { nextState: withEntry, earnedCoins: 0, earnedStars: 0 };
  }

  const res = grantActivityReward(withEntry, {
    source: 'faith',
    baseCoins: 15,
    baseXp: 15,
    baseStars: 1,
    bossDamage: 8,
    label: 'Dankbarkeits-Moment festgehalten',
    questUpdates: [{ id: 'q-daily-gratitude', setValue: 1 }],
  });

  return {
    nextState: res.nextState,
    earnedCoins: res.earnedCoins,
    earnedStars: res.earnedStars,
  };
}

export function completeSelfcareQuest(state: CockpitState): ActivityRewardResult {
  return grantActivityReward(state, {
    source: 'faith',
    baseCoins: 20,
    baseXp: 15,
    bossDamage: 8,
    label: 'Bewusste Pause ohne Bildschirm',
    questUpdates: [{ id: 'q-daily-selfcare', setValue: 1 }],
  });
}

export function addCustomQuest(
  state: CockpitState,
  title: string,
  coinReward: number,
  category: QuestCategory = 'custom'
): CockpitState {
  const cleanTitle = title.trim();
  if (!cleanTitle) return state;
  const safeCoins = Math.max(10, Math.min(300, Math.round(coinReward)));
  const newQuest: QuestItem = {
    id: `q-custom-${Date.now()}`,
    title: cleanTitle,
    description: 'Deine eigene persönliche Quest',
    kind: 'custom',
    category,
    xpReward: Math.max(10, Math.round(safeCoins * 0.75)),
    coinReward: safeCoins,
    current: 0,
    target: 1,
    completed: false,
    claimed: false,
    icon: '⭐',
  };
  return {
    ...state,
    gamification: {
      ...state.gamification,
      quests: [newQuest, ...state.gamification.quests],
    },
  };
}

export function completeCustomQuest(
  state: CockpitState,
  questId: string
): ActivityRewardResult {
  const q = state.gamification.quests.find((item) => item.id === questId);
  if (!q || q.completed) {
    return {
      nextState: state,
      earnedCoins: 0,
      earnedXp: 0,
      earnedStars: 0,
      leveledUp: false,
      newLevel: state.gamification.level,
      bossJustDefeated: false,
      newlyReadyHarvests: 0,
    };
  }
  const updated: CockpitState = {
    ...state,
    gamification: {
      ...state.gamification,
      quests: state.gamification.quests.map((item) =>
        item.id === questId ? { ...item, current: item.target, completed: true } : item
      ),
    },
  };
  return grantActivityReward(updated, {
    source: 'lesson',
    baseCoins: 5,
    baseXp: 5,
    bossDamage: 10,
    label: `Eigene Quest abgeschlossen: ${q.title}`,
  });
}

export function deleteCustomQuest(state: CockpitState, questId: string): CockpitState {
  return {
    ...state,
    gamification: {
      ...state.gamification,
      quests: state.gamification.quests.filter(
        (q) => !(q.id === questId && q.kind === 'custom')
      ),
    },
  };
}

export function resetDailyQuests(state: CockpitState): CockpitState {
  return {
    ...state,
    gamification: {
      ...state.gamification,
      quests: state.gamification.quests.map((q) =>
        q.kind === 'daily' ? { ...q, current: 0, completed: false, claimed: false } : q
      ),
    },
  };
}

export function resetWeeklyQuests(state: CockpitState): CockpitState {
  return {
    ...state,
    gamification: {
      ...state.gamification,
      quests: state.gamification.quests.map((q) =>
        q.kind === 'weekly' ? { ...q, current: 0, completed: false, claimed: false } : q
      ),
    },
  };
}

export function addCustomRealLifeReward(
  state: CockpitState,
  params: {
    title: string;
    description: string;
    emoji: string;
    category: RealLifeRewardCategory;
    coinCost: number;
    chfValue?: number;
    durationMinutes?: number;
  }
): CockpitState {
  const cleanTitle = params.title.trim();
  if (!cleanTitle) return state;
  const item = {
    id: `rew-custom-${Date.now()}`,
    title: cleanTitle,
    description: params.description.trim() || 'Persönliche Belohnung im echten Leben.',
    emoji: params.emoji || '🎁',
    category: params.category,
    coinCost: Math.max(20, Math.round(params.coinCost)),
    chfValue: params.chfValue,
    durationMinutes: params.durationMinutes,
    isCustom: true,
  };
  return {
    ...state,
    gamification: {
      ...state.gamification,
      realLifeRewards: [item, ...state.gamification.realLifeRewards],
    },
  };
}

export function deleteCustomRealLifeReward(
  state: CockpitState,
  rewardId: string
): CockpitState {
  return {
    ...state,
    gamification: {
      ...state.gamification,
      realLifeRewards: state.gamification.realLifeRewards.filter(
        (r) => !(r.id === rewardId && r.isCustom)
      ),
      pinnedRewardId:
        state.gamification.pinnedRewardId === rewardId
          ? undefined
          : state.gamification.pinnedRewardId,
    },
  };
}

export function setPinnedReward(state: CockpitState, rewardId?: string): CockpitState {
  return {
    ...state,
    gamification: {
      ...state.gamification,
      pinnedRewardId: rewardId,
    },
  };
}

export function updateChfTrackerSettings(
  state: CockpitState,
  patch: { enableChfTracker?: boolean; chfPer100Coins?: number }
): CockpitState {
  return {
    ...state,
    gamification: {
      ...state.gamification,
      enableChfTracker:
        patch.enableChfTracker !== undefined
          ? patch.enableChfTracker
          : state.gamification.enableChfTracker,
      chfPer100Coins:
        patch.chfPer100Coins !== undefined
          ? Math.max(1, Math.min(50, patch.chfPer100Coins))
          : state.gamification.chfPer100Coins,
    },
  };
}

export function getDailyFaithImpulse(
  state: CockpitState,
  dateIso: string
): FaithImpulse {
  const all: FaithImpulse[] = [
    ...FAITH_IMPULSES,
    ...state.gamification.customVerses.map((v) => ({
      id: v.id,
      reference: v.reference,
      text: v.text,
      teacherEncouragement: 'Dein persönlicher Lieblingsvers für deinen Schulalltag.',
    })),
  ];
  let hash = 0;
  for (let i = 0; i < dateIso.length; i += 1) {
    hash = (hash * 31 + dateIso.charCodeAt(i)) >>> 0;
  }
  return all[hash % all.length] || FAITH_IMPULSES[0];
}

export function buildRewardCalendarUrl(voucher: RewardVoucher): string {
  const title = `${voucher.emoji} Belohnung einlösen: ${voucher.title}`;
  const details =
    `Verdient im Lehrer-Cockpit (${voucher.coinCost} Coins` +
    (voucher.chfValue ? ` · ca. ${voucher.chfValue} CHF` : '') +
    '). Nimm dir diese Zeit bewusst und geniesse sie ohne schlechtes Gewissen!';
  const now = new Date();
  const start = new Date(now.getTime() + 60 * 60 * 1000);
  const end = new Date(start.getTime() + (voucher.durationMinutes || 45) * 60 * 1000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details,
    dates: `${fmt(start)}/${fmt(end)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildRewardIcsContent(voucher: RewardVoucher): string {
  const now = new Date();
  const start = new Date(now.getTime() + 60 * 60 * 1000);
  const end = new Date(start.getTime() + (voucher.durationMinutes || 45) * 60 * 1000);
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const summary = `${voucher.emoji} Belohnung: ${voucher.title}`.replace(/\r?\n/g, ' ');
  const description = `Verdient im Lehrer-Cockpit (${voucher.coinCost} Coins). Gönn dir diese Pause von Herzen!`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LehrerCockpit//Belohnung//DE',
    'BEGIN:VEVENT',
    `UID:${voucher.id}@lehrer-cockpit.local`,
    `DTSTAMP:${fmt(now)}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function countActionableWorldBadges(g: GamificationState): number {
  const claimableQuests = g.quests.filter((q) => q.completed && !q.claimed).length;
  const readyHarvests = g.buildings.filter((b) => b.readyToHarvest).length;
  const bossChest = g.weeklyBoss.defeated && !g.weeklyBoss.rewardClaimed ? 1 : 0;
  return claimableQuests + readyHarvests + bossChest;
}
