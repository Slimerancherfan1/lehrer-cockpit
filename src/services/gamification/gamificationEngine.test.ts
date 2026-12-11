import { describe, expect, it } from 'vitest';
import { createDemoState } from '../../data/demoState';
import {
  addGratitudeEntry,
  buildRewardCalendarUrl,
  buildRewardIcsContent,
  buildWorldStructure,
  buyCosmeticItem,
  buyRealLifeReward,
  buyWorldTheme,
  claimDailyBlessing,
  claimQuestReward,
  claimWeeklyBossChest,
  createFreshGamificationState,
  ensureGamificationV2,
  grantActivityReward,
  harvestAllTiles,
  harvestTile,
  redeemVoucher,
  removeWorldStructure,
  upgradeWorldStructure,
} from './gamificationEngine';

describe('gamificationEngine', () => {
  it('startet strikt bei Level 0, 0 XP, 0 Coins, 0 Sternen und leerer Welt', () => {
    const state = createDemoState();
    expect(state.gamification.gamificationVersion).toBe(2);
    expect(state.gamification.level).toBe(0);
    expect(state.gamification.xp).toBe(0);
    expect(state.gamification.coins).toBe(0);
    expect(state.gamification.stars).toBe(0);
    expect(state.gamification.streakWeeks).toBe(0);
    expect(state.gamification.buildings).toEqual([]);
    expect(state.gamification.vouchers).toEqual([]);
    expect(state.gamification.quests.every((q) => q.current === 0 && !q.completed)).toBe(
      true
    );
  });

  it('setzt alte v1-Spielstände (z. B. Level 4 / 480 XP) sauber auf Null zurück, ohne Schuldaten anzutasten', () => {
    const legacy = createDemoState();
    const lessonCount = legacy.lessons.length;
    const legacyPatched = {
      ...legacy,
      gamification: {
        ...createFreshGamificationState(48),
        gamificationVersion: 1,
        xp: 480,
        level: 4,
        streakWeeks: 5,
        coins: 999,
      },
    };

    const migrated = ensureGamificationV2(legacyPatched);
    expect(migrated.gamification.gamificationVersion).toBe(2);
    expect(migrated.gamification.level).toBe(0);
    expect(migrated.gamification.xp).toBe(0);
    expect(migrated.gamification.coins).toBe(0);
    expect(migrated.gamification.streakWeeks).toBe(0);
    expect(migrated.lessons.length).toBe(lessonCount);
  });

  it('wendet Combo-Multiplikator & Turbo-Druck-Schmiede (+50%) an, lässt Gebäude wachsen & beschädigt den Boss', () => {
    let state = createDemoState();
    state = {
      ...state,
      gamification: {
        ...state.gamification,
        coins: 200,
      },
    };

    const built = buildWorldStructure(state, 0, 'drucker_werkstatt');
    expect(built.ok).toBe(true);
    state = built.nextState;

    const r1 = grantActivityReward(state, {
      source: 'print',
      baseCoins: 20,
      baseXp: 15,
      bossDamage: 60,
      label: 'Druck 1',
      questUpdates: [{ id: 'q-daily-print-one', increment: 1 }],
      nowIso: '2026-12-11T10:00:00.000Z',
    });
    // +50% Druck-Schmiede => 30 Coins, Combo 1 (x1) => 30 Coins
    expect(r1.earnedCoins).toBe(30);
    expect(r1.nextState.gamification.comboCount).toBe(1);
    expect(r1.nextState.gamification.quests.find((q) => q.id === 'q-daily-print-one')?.completed).toBe(true);

    // Zweite Aktion innerhalb von 20 Minuten -> Combo 2 (x1.15)
    const r2 = grantActivityReward(r1.nextState, {
      source: 'print',
      baseCoins: 20,
      baseXp: 15,
      bossDamage: 60,
      label: 'Druck 2',
      nowIso: '2026-12-11T10:05:00.000Z',
    });
    expect(r2.nextState.gamification.comboCount).toBe(2);
    expect(r2.earnedCoins).toBe(Math.round(20 * 1.5 * 1.15));
    expect(r2.bossJustDefeated).toBe(true);
    expect(r2.nextState.gamification.weeklyBoss.defeated).toBe(true);

    // Dritte Aktion lässt drucker_werkstatt (growthSteps=3) erntereif werden
    const r3 = grantActivityReward(r2.nextState, {
      source: 'lesson',
      baseCoins: 20,
      baseXp: 20,
      label: 'Lektion',
      nowIso: '2026-12-11T10:10:00.000Z',
    });
    expect(r3.newlyReadyHarvests).toBe(1);
    expect(r3.nextState.gamification.buildings[0].readyToHarvest).toBe(true);

    const bossClaim = claimWeeklyBossChest(r3.nextState);
    expect(bossClaim.claimed).toBe(true);
    expect(bossClaim.coins).toBe(150);
    expect(bossClaim.stars).toBe(2);

    const questClaim = claimQuestReward(bossClaim.nextState, 'q-daily-print-one');
    expect(questClaim.claimed).toBe(true);
    expect(questClaim.coins).toBe(25);
  });

  it('unterstützt Bauen, Ausbau, Ernten (inkl. Windmühlen-Boost & Kapellen-Stern) und Rückbau', () => {
    let state = createDemoState();
    state = {
      ...state,
      gamification: { ...state.gamification, coins: 900, stars: 5 },
    };

    state = buildWorldStructure(state, 1, 'windmuehle').nextState;
    state = buildWorldStructure(state, 2, 'gebetskapelle').nextState;

    const upg = upgradeWorldStructure(state, 2);
    expect(upg.ok).toBe(true);
    state = upg.nextState;
    expect(state.gamification.buildings.find((b) => b.tileIndex === 2)?.level).toBe(2);

    // Beide Gebäude erntereif machen
    state = {
      ...state,
      gamification: {
        ...state.gamification,
        buildings: state.gamification.buildings.map((b) => ({
          ...b,
          readyToHarvest: true,
        })),
      },
    };

    const single = harvestTile(state, 2);
    expect(single.harvested).toBe(true);
    expect(single.stars).toBe(1); // Kapelle liefert 1 Segens-Stern
    expect(single.coins).toBeGreaterThan(40); // Lv2 + 25% Windmühle

    const all = harvestAllTiles(single.nextState);
    expect(all.count).toBe(1); // Nur noch Windmühle ready
    expect(all.totalCoins).toBeGreaterThan(100);

    const rem = removeWorldStructure(all.nextState, 1);
    expect(rem.ok).toBe(true);
    expect(rem.refundedCoins).toBe(120); // 50% von 240
  });

  it('ermöglicht Reallife-Belohnungen inkl. Gutschein-Einlösung, Kalender-URL, .ics und Segen/Dankbarkeit', () => {
    let state = createDemoState();
    state = {
      ...state,
      gamification: { ...state.gamification, coins: 800, stars: 5 },
    };

    // Glaube-Belohnung kaufen
    const bought = buyRealLifeReward(state, 'rew-faith-give');
    expect(bought.ok).toBe(true);
    expect(bought.voucher).toBeDefined();
    // rew-faith-give kostet 180 Coins und gibt +2 bonusStarsOnRedeem
    expect(bought.nextState.gamification.coins).toBe(620);
    expect(bought.nextState.gamification.stars).toBe(7);

    if (bought.voucher) {
      const calUrl = buildRewardCalendarUrl(bought.voucher);
      expect(calUrl).toContain('calendar.google.com/calendar/render');
      const ics = buildRewardIcsContent(bought.voucher);
      expect(ics).toContain('BEGIN:VCALENDAR');
      expect(ics).toContain('BEGIN:VEVENT');

      const redeemed = redeemVoucher(
        bought.nextState,
        bought.voucher.id,
        'Kaffee fürs Kollegium mitgebracht!'
      );
      expect(redeemed.ok).toBe(true);
      expect(redeemed.nextState.gamification.gratitudeLog[0].kind).toBe('milestone');
      state = redeemed.nextState;
    }

    // Kosmetik & Welt-Thema kaufen
    const cosm = buyCosmeticItem(state, 'hat-crown');
    expect(cosm.ok).toBe(true);
    expect(cosm.nextState.gamification.avatar.hat).toBe('hat-crown');

    const theme = buyWorldTheme(cosm.nextState, 'goldener_herbst');
    expect(theme.ok).toBe(true);
    expect(theme.nextState.gamification.worldTheme).toBe('goldener_herbst');

    // Täglicher Segen & Dankbarkeits-Eintrag
    const bless = claimDailyBlessing(theme.nextState, '2026-12-11');
    expect(bless.alreadyClaimed).toBe(false);
    expect(bless.stars).toBe(1);

    const blessAgain = claimDailyBlessing(bless.nextState, '2026-12-11');
    expect(blessAgain.alreadyClaimed).toBe(true);

    const grat = addGratitudeEntry(
      bless.nextState,
      'Ruhiger Freitags-Start mit der Klasse',
      '2026-12-11'
    );
    expect(grat.earnedCoins).toBeGreaterThan(0);
    expect(grat.nextState.gamification.quests.find((q) => q.id === 'q-daily-gratitude')?.completed).toBe(true);
  });
});
