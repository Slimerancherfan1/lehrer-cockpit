import {
  BookHeart,
  Coins,
  Flame,
  ShoppingBag,
  Sparkles,
  Sprout,
  Star,
  Target,
  User,
} from 'lucide-react';
import {
  COSMETIC_CATALOG,
  getRankTitleForLevel,
} from '../../data/gamificationCatalog';
import { getComboMultiplier } from '../../services/gamification/gamificationEngine';
import type {
  AvatarConfig,
  BuildingKindId,
  CockpitState,
  QuestCategory,
  RealLifeRewardCategory,
  WorldThemeId,
} from '../../types/cockpit';
import { AvatarRenderer } from './AvatarRenderer';
import { AvatarShopView } from './AvatarShopView';
import { FaithAndChronicleView } from './FaithAndChronicleView';
import { QuestBoardView } from './QuestBoardView';
import { RealLifeShopView } from './RealLifeShopView';
import { WorldIslandView } from './WorldIslandView';

export type WeltSubTab = 'world' | 'shop' | 'quests' | 'avatar' | 'faith';

export function WeltHubView({
  state,
  subTab,
  onSelectSubTab,
  onClaimQuest,
  onClaimBossChest,
  onBuildStructure,
  onUpgradeStructure,
  onRemoveStructure,
  onHarvestTile,
  onHarvestAll,
  onBuyReward,
  onRedeemVoucher,
  onAddCustomReward,
  onDeleteCustomReward,
  onPinReward,
  onUpdateChfSettings,
  onUpdateAvatar,
  onBuyCosmetic,
  onEquipCosmetic,
  onBuyTheme,
  onEquipTheme,
  onClaimDailyBlessing,
  onAddGratitude,
  onCompleteSelfcare,
  onAddCustomVerse,
  onAddCustomQuest,
  onCompleteCustomQuest,
  onDeleteCustomQuest,
  onResetDailyQuests,
  onResetWeeklyQuests,
  onResetGamification,
  onShowToast,
}: {
  state: CockpitState;
  subTab: WeltSubTab;
  onSelectSubTab: (tab: WeltSubTab) => void;
  onClaimQuest: (questId: string) => void;
  onClaimBossChest: () => void;
  onBuildStructure: (tileIndex: number, kind: BuildingKindId) => void;
  onUpgradeStructure: (tileIndex: number) => void;
  onRemoveStructure: (tileIndex: number) => void;
  onHarvestTile: (tileIndex: number) => void;
  onHarvestAll: () => void;
  onBuyReward: (rewardId: string) => void;
  onRedeemVoucher: (voucherId: string, reflectionNote?: string) => void;
  onAddCustomReward: (params: {
    title: string;
    description: string;
    emoji: string;
    category: RealLifeRewardCategory;
    coinCost: number;
    chfValue?: number;
    durationMinutes?: number;
  }) => void;
  onDeleteCustomReward: (rewardId: string) => void;
  onPinReward: (rewardId?: string) => void;
  onUpdateChfSettings: (patch: {
    enableChfTracker?: boolean;
    chfPer100Coins?: number;
  }) => void;
  onUpdateAvatar: (patch: Partial<AvatarConfig>) => void;
  onBuyCosmetic: (cosmeticId: string) => void;
  onEquipCosmetic: (cosmeticId: string) => void;
  onBuyTheme: (themeId: WorldThemeId) => void;
  onEquipTheme: (themeId: WorldThemeId) => void;
  onClaimDailyBlessing: () => void;
  onAddGratitude: (text: string, kind?: 'gratitude' | 'prayer') => void;
  onCompleteSelfcare: () => void;
  onAddCustomVerse: (reference: string, text: string) => void;
  onAddCustomQuest: (title: string, coinReward: number, category?: QuestCategory) => void;
  onCompleteCustomQuest: (questId: string) => void;
  onDeleteCustomQuest: (questId: string) => void;
  onResetDailyQuests: () => void;
  onResetWeeklyQuests: () => void;
  onResetGamification: () => void;
  onShowToast: (msg: string) => void;
}) {
  const { gamification } = state;
  const xpInLevel = gamification.xp % 150;
  const levelPct = Math.round((xpInLevel / 150) * 100);
  const comboMult = getComboMultiplier(gamification.comboCount);
  const titleDef = COSMETIC_CATALOG.find((c) => c.id === gamification.avatar.titleId);
  const rankLabel = titleDef?.name || getRankTitleForLevel(gamification.level);

  const readyHarvests = gamification.buildings.filter((b) => b.readyToHarvest).length;
  const claimableQuests = gamification.quests.filter(
    (q) => q.completed && !q.claimed
  ).length;
  const openVouchers = gamification.vouchers.filter((v) => !v.redeemedAt).length;
  const bossReady = gamification.weeklyBoss.defeated && !gamification.weeklyBoss.rewardClaimed ? 1 : 0;

  const pinnedReward = gamification.realLifeRewards.find(
    (r) => r.id === gamification.pinnedRewardId
  );
  const pinnedPct = pinnedReward
    ? Math.min(100, Math.round((gamification.coins / Math.max(1, pinnedReward.coinCost)) * 100))
    : 0;

  const chfValue = (
    (gamification.coins / 100) *
    gamification.chfPer100Coins
  ).toFixed(2);

  const subTabs: Array<{
    id: WeltSubTab;
    label: string;
    icon: typeof Sprout;
    badge?: number;
  }> = [
    {
      id: 'world',
      label: 'Meine Insel & Farm',
      icon: Sprout,
      badge: readyHarvests > 0 ? readyHarvests : undefined,
    },
    {
      id: 'shop',
      label: 'Reallife-Shop',
      icon: ShoppingBag,
      badge: openVouchers > 0 ? openVouchers : undefined,
    },
    {
      id: 'quests',
      label: 'Quests & Boss',
      icon: Target,
      badge: claimableQuests + bossReady > 0 ? claimableQuests + bossReady : undefined,
    },
    {
      id: 'avatar',
      label: 'Avatar & Stile',
      icon: User,
    },
    {
      id: 'faith',
      label: 'Glaube & Chronik',
      icon: BookHeart,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Hero Wallet & Avatar Banner */}
      <header className="relative overflow-hidden rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50 via-white to-sky-50 p-4 shadow-sm sm:p-5 dark:border-slate-700 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AvatarRenderer avatar={gamification.avatar} size="md" showCompanion />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-extrabold text-ink sm:text-xl dark:text-white">
                  {gamification.avatar.name}s Lehrer-Welt
                </h1>
                <span className="rounded-full bg-stone-900 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-amber-500 dark:text-stone-950">
                  Lv. {gamification.level}
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                  {rankLabel}
                </span>
                {comboMult > 1 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 font-mono text-[11px] font-extrabold text-white">
                    <Flame className="h-3 w-3" />
                    Combo x{comboMult}
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-slate-300">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span className="font-mono font-semibold">
                    {gamification.xp} XP ({xpInLevel}/150 bis Lv. {gamification.level + 1})
                  </span>
                </div>
                <div className="h-2 w-28 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${levelPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Wallet Pillen */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-100/80 px-3.5 py-2 dark:border-amber-700/70 dark:bg-amber-950/60">
              <Coins className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-mono text-base font-extrabold leading-none text-amber-950 dark:text-amber-200">
                  {gamification.coins}
                </p>
                <p className="text-[10px] font-semibold text-amber-800/80 dark:text-amber-300/80">
                  {gamification.enableChfTracker ? `≈ CHF ${chfValue}` : 'Coins'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-sky-300 bg-sky-100/80 px-3.5 py-2 dark:border-sky-700/70 dark:bg-sky-950/60">
              <Star className="h-5 w-5 fill-sky-500 text-sky-600 dark:fill-sky-400 dark:text-sky-300" />
              <div>
                <p className="font-mono text-base font-extrabold leading-none text-sky-950 dark:text-sky-200">
                  {gamification.stars}
                </p>
                <p className="text-[10px] font-semibold text-sky-800/80 dark:text-sky-300/80">
                  Segens-Sterne
                </p>
              </div>
            </div>

            {pinnedReward && (
              <button
                type="button"
                onClick={() => onSelectSubTab('shop')}
                className="hidden items-center gap-2 rounded-2xl border border-stone-200 bg-white/90 px-3 py-1.5 text-left transition hover:border-amber-300 sm:flex dark:border-slate-700 dark:bg-slate-800/90"
              >
                <span className="text-lg">{pinnedReward.emoji}</span>
                <div className="min-w-[110px]">
                  <p className="truncate text-[11px] font-bold text-ink dark:text-white">
                    {pinnedReward.title}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${pinnedPct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] font-bold text-stone-500 dark:text-slate-300">
                      {pinnedPct}%
                    </span>
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Sub-Navigation */}
      <nav className="flex flex-wrap gap-2" aria-label="Welt-Bereiche">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectSubTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-stone-900 text-white shadow-sm dark:bg-amber-500 dark:text-stone-950'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
              {t.badge !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold leading-none ${
                    active
                      ? 'bg-amber-400 text-stone-950 dark:bg-stone-900 dark:text-amber-300'
                      : 'bg-amber-500 text-stone-950'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Aktiver Bereich */}
      {subTab === 'world' && (
        <WorldIslandView
          state={state}
          onBuild={onBuildStructure}
          onUpgrade={onUpgradeStructure}
          onRemove={onRemoveStructure}
          onHarvestTile={onHarvestTile}
          onHarvestAll={onHarvestAll}
        />
      )}

      {subTab === 'shop' && (
        <RealLifeShopView
          state={state}
          onBuyReward={onBuyReward}
          onRedeemVoucher={onRedeemVoucher}
          onAddCustomReward={onAddCustomReward}
          onDeleteCustomReward={onDeleteCustomReward}
          onPinReward={onPinReward}
          onUpdateChfSettings={onUpdateChfSettings}
          onShowToast={onShowToast}
        />
      )}

      {subTab === 'quests' && (
        <QuestBoardView
          state={state}
          onClaimQuest={onClaimQuest}
          onClaimBossChest={onClaimBossChest}
          onClaimDailyBlessing={onClaimDailyBlessing}
          onCompleteSelfcare={onCompleteSelfcare}
          onAddCustomQuest={onAddCustomQuest}
          onCompleteCustomQuest={onCompleteCustomQuest}
          onDeleteCustomQuest={onDeleteCustomQuest}
          onResetDailyQuests={onResetDailyQuests}
          onResetWeeklyQuests={onResetWeeklyQuests}
          onGoToFaith={() => onSelectSubTab('faith')}
        />
      )}

      {subTab === 'avatar' && (
        <AvatarShopView
          state={state}
          onUpdateAvatar={onUpdateAvatar}
          onBuyCosmetic={onBuyCosmetic}
          onEquipCosmetic={onEquipCosmetic}
          onBuyTheme={onBuyTheme}
          onEquipTheme={onEquipTheme}
        />
      )}

      {subTab === 'faith' && (
        <FaithAndChronicleView
          state={state}
          onClaimDailyBlessing={onClaimDailyBlessing}
          onAddGratitude={onAddGratitude}
          onAddCustomVerse={onAddCustomVerse}
          onResetGamification={onResetGamification}
        />
      )}
    </div>
  );
}
