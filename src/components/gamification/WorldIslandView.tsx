import { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Coins,
  Hammer,
  Sparkles,
  Sprout,
  Star,
  Trash2,
} from 'lucide-react';
import {
  BUILDING_CATALOG,
  BUILDING_LIST,
  WORLD_THEMES,
} from '../../data/gamificationCatalog';
import {
  computeWorldBonuses,
  WORLD_TILE_COUNT,
} from '../../services/gamification/gamificationEngine';
import type {
  BuildingCategory,
  BuildingKindId,
  CockpitState,
} from '../../types/cockpit';
import { AvatarRenderer } from './AvatarRenderer';
import { WorldBuildingSvg } from './WorldBuildingSvg';

const CATEGORY_TABS: Array<{ id: 'all' | BuildingCategory; label: string }> = [
  { id: 'all', label: 'Alle Bauwerke' },
  { id: 'bauernhof', label: '🌾 Bauernhof' },
  { id: 'glaube', label: '🕊️ Glaube & Oase' },
  { id: 'abgespaced', label: '🚀 Abgespaced & Druck' },
];

export function WorldIslandView({
  state,
  onBuild,
  onUpgrade,
  onRemove,
  onHarvestTile,
  onHarvestAll,
}: {
  state: CockpitState;
  onBuild: (tileIndex: number, kind: BuildingKindId) => void;
  onUpgrade: (tileIndex: number) => void;
  onRemove: (tileIndex: number) => void;
  onHarvestTile: (tileIndex: number) => void;
  onHarvestAll: () => void;
}) {
  const { gamification } = state;
  const [selectedTile, setSelectedTile] = useState<number>(0);
  const [categoryFilter, setCategoryFilter] = useState<'all' | BuildingCategory>('all');

  const theme = WORLD_THEMES[gamification.worldTheme] || WORLD_THEMES.morgenwiese;
  const bonuses = useMemo(
    () => computeWorldBonuses(gamification.buildings),
    [gamification.buildings]
  );

  const readyCount = gamification.buildings.filter((b) => b.readyToHarvest).length;
  const estimatedHarvestCoins = useMemo(() => {
    return gamification.buildings.reduce((sum, b) => {
      if (!b.readyToHarvest) return sum;
      const def = BUILDING_CATALOG[b.kind];
      if (!def) return sum;
      const levelMult = b.level === 3 ? 1.85 : b.level === 2 ? 1.4 : 1;
      return (
        sum +
        Math.round(def.baseHarvestCoins * levelMult * (1 + bonuses.harvestBonusPct / 100))
      );
    }, 0);
  }, [gamification.buildings, bonuses.harvestBonusPct]);

  const selectedBuilding = gamification.buildings.find(
    (b) => b.tileIndex === selectedTile
  );
  const selectedDef = selectedBuilding ? BUILDING_CATALOG[selectedBuilding.kind] : null;

  const filteredCatalog = useMemo(
    () =>
      BUILDING_LIST.filter(
        (b) => categoryFilter === 'all' || b.category === categoryFilter
      ),
    [categoryFilter]
  );

  const activeBonusChips = useMemo(() => {
    const chips: string[] = [];
    if (bonuses.printBonusPct > 0) chips.push(`+${bonuses.printBonusPct}% Druck-Coins`);
    if (bonuses.lessonBonusPct > 0) chips.push(`+${bonuses.lessonBonusPct}% Lektions-Coins`);
    if (bonuses.pendenzBonusPct > 0) chips.push(`+${bonuses.pendenzBonusPct}% Pendenzen-Coins`);
    if (bonuses.harvestBonusPct > 0) chips.push(`+${bonuses.harvestBonusPct}% Ernte-Ertrag`);
    if (bonuses.debriefBonusPct > 0) chips.push(`+${bonuses.debriefBonusPct}% Debrief-Coins`);
    if (bonuses.examBonusPct > 0) chips.push(`+${bonuses.examBonusPct}% Prüfungs-Coins`);
    if (bonuses.dailyBonusCoins > 0) chips.push(`+${bonuses.dailyBonusCoins} 🪙 Morgen-Segen`);
    if (bonuses.graceShield) chips.push('🛡️ Streak-Schutzschild');
    return chips;
  }, [bonuses]);

  return (
    <div className="space-y-5">
      {/* Schwebende Insel Bühne */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-stone-200/80 bg-gradient-to-b ${theme.skyClass} p-4 shadow-xl sm:p-6 dark:border-slate-700/80`}
      >
        {/* Deko Himmel */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {theme.celestialMode === 'stars' || theme.celestialMode === 'aurora' ? (
            <>
              <div className="absolute top-6 left-10 h-2 w-2 rounded-full bg-white/80" />
              <div className="absolute top-12 left-1/3 h-1.5 w-1.5 rounded-full bg-amber-200/90" />
              <div className="absolute top-8 right-1/4 h-2 w-2 rounded-full bg-cyan-200/90" />
              <div className="absolute top-16 right-12 h-1.5 w-1.5 rounded-full bg-white/70" />
              <div className="absolute -top-12 right-12 h-36 w-36 rounded-full bg-violet-400/20 blur-2xl" />
            </>
          ) : (
            <>
              <div className="animate-float-slow absolute top-5 right-8 h-14 w-14 rounded-full bg-amber-300/80 shadow-[0_0_40px_rgba(251,191,36,0.7)]" />
              <div className="absolute top-8 left-8 h-6 w-20 rounded-full bg-white/60 blur-[1px]" />
              <div className="absolute top-14 left-1/3 h-5 w-16 rounded-full bg-white/45 blur-[1px]" />
            </>
          )}
        </div>

        {/* Kopfzeile auf der Insel */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-white/50 bg-white/75 px-3.5 py-2 backdrop-blur dark:border-slate-700 dark:bg-slate-900/80">
            <AvatarRenderer avatar={gamification.avatar} size="sm" showCompanion />
            <div>
              <p className="font-display text-sm font-bold text-ink dark:text-white">
                {gamification.avatar.name}s Himmels-Hof · {theme.name}
              </p>
              <p className="text-[11px] text-stone-600 dark:text-slate-300">
                {gamification.buildings.length === 0
                  ? 'Klicke auf ein leeres Feld unten & baue dein erstes Gebäude!'
                  : `${gamification.buildings.length}/${WORLD_TILE_COUNT} Felder bebaut · Jede Lehrer-Aktion lässt deine Welt wachsen`}
              </p>
            </div>
          </div>

          {readyCount > 0 && (
            <button
              type="button"
              onClick={onHarvestAll}
              className="animate-shimmer-glow inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-stone-950 shadow-lg transition hover:bg-amber-400 active:scale-95"
            >
              <Sprout className="h-4 w-4" />
              <span>
                Alles ernten ({readyCount}× · +{estimatedHarvestCoins} 🪙)
              </span>
            </button>
          )}
        </div>

        {/* 4x4 Schwebendes Insel-Raster */}
        <div className="relative z-10 mt-5">
          <div
            className={`rounded-3xl border-2 border-white/60 bg-gradient-to-br ${theme.islandTopClass} p-3 shadow-[0_18px_0_rgba(120,53,15,0.28)] sm:p-4 dark:border-slate-700/70`}
          >
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {Array.from({ length: WORLD_TILE_COUNT }, (_, idx) => {
                const building = gamification.buildings.find((b) => b.tileIndex === idx);
                const def = building ? BUILDING_CATALOG[building.kind] : null;
                const isSelected = selectedTile === idx;
                const growthNeeded = def?.growthSteps ?? 3;
                const growthPct = building
                  ? Math.min(100, Math.round((building.growthProgress / growthNeeded) * 100))
                  : 0;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      if (building?.readyToHarvest) {
                        onHarvestTile(idx);
                      }
                      setSelectedTile(idx);
                    }}
                    aria-label={
                      building && def
                        ? `Feld ${idx + 1}: ${def.name} Stufe ${building.level}`
                        : `Leeres Baufeld ${idx + 1}`
                    }
                    className={`group relative flex aspect-square flex-col items-center justify-center rounded-2xl border p-1.5 transition active:scale-95 ${
                      theme.tileBgClass
                    } ${
                      isSelected
                        ? 'ring-3 ring-amber-500 ring-offset-2 ring-offset-transparent'
                        : ''
                    }`}
                  >
                    {building && def ? (
                      <>
                        {building.readyToHarvest && (
                          <span className="animate-bounce absolute -top-2 right-1 z-10 inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-stone-950 shadow">
                            🪙 Ernte!
                          </span>
                        )}
                        <WorldBuildingSvg
                          kind={building.kind}
                          level={building.level}
                          className="h-11 w-11 transition group-hover:scale-110 sm:h-14 sm:w-14"
                        />
                        <span className="mt-0.5 hidden max-w-full truncate text-[10px] font-bold sm:block">
                          {def.name.split(' ').slice(-1)[0]}
                        </span>
                        {/* Wachstums-Balken */}
                        <div className="mt-1 h-1 w-4/5 overflow-hidden rounded-full bg-black/15">
                          <div
                            className={`h-full rounded-full transition-all ${
                              building.readyToHarvest ? 'bg-amber-400' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${growthPct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center opacity-55 transition group-hover:opacity-100">
                        <span className="text-lg sm:text-xl">🌱</span>
                        <span className="mt-0.5 text-[10px] font-semibold">
                          Feld {idx + 1}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Aktive Welt-Boni Leiste */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-bold text-ink dark:bg-slate-900/80 dark:text-white">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Aktive Welt-Boni:
          </span>
          {activeBonusChips.length === 0 ? (
            <span className="rounded-full bg-white/60 px-2.5 py-1 text-[11px] text-stone-700 dark:bg-slate-900/60 dark:text-slate-300">
              Noch keine — baue z. B. das Weizenfeld (40 🪙) oder die Turbo-Druck-Schmiede!
            </span>
          ) : (
            activeBonusChips.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-emerald-300/70 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/70 dark:text-emerald-200"
              >
                {chip}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Bau- & Inspektions-Panel für gewähltes Feld */}
      {selectedBuilding && selectedDef ? (
        <div className="paper-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="rounded-2xl border border-stone-200 bg-paper p-2 dark:border-slate-700 dark:bg-slate-800">
                <WorldBuildingSvg
                  kind={selectedBuilding.kind}
                  level={selectedBuilding.level}
                  className="h-14 w-14"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-ink dark:text-white">
                    {selectedDef.name}
                  </h3>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                    Stufe {selectedBuilding.level} / 3
                  </span>
                  <span className="text-xs text-stone-500 dark:text-slate-400">
                    Feld #{selectedTile + 1}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-stone-600 dark:text-slate-300">
                  {selectedDef.bonusLabel}
                </p>
                <p className="mt-1 font-mono text-[11px] text-stone-500 dark:text-slate-400">
                  Wachstum: {selectedBuilding.growthProgress}/{selectedDef.growthSteps} Lehrer-Aktionen · Bisher geerntet: {selectedBuilding.totalHarvestedCoins} 🪙
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedBuilding.readyToHarvest && (
                <button
                  type="button"
                  onClick={() => onHarvestTile(selectedTile)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-stone-950 shadow transition hover:bg-amber-400"
                >
                  <Sprout className="h-4 w-4" />
                  Jetzt ernten!
                </button>
              )}

              {selectedBuilding.level < 3 && (
                <button
                  type="button"
                  onClick={() => onUpgrade(selectedTile)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-sky-600 dark:hover:bg-sky-500"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Ausbauen (
                  {selectedBuilding.level === 1
                    ? selectedDef.upgradeCostCoins[0]
                    : selectedDef.upgradeCostCoins[1]}{' '}
                  🪙)
                </button>
              )}

              <button
                type="button"
                onClick={() => onRemove(selectedTile)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Rückbau (50%)
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="paper-card space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
                <Hammer className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Bau-Katalog für Feld #{selectedTile + 1}
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Kombiniere Bauernhof, Glaubens-Oase & abgespacete Lehrer-Gebäude für echte Bonus-Multiplikatoren!
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    categoryFilter === tab.id
                      ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                      : 'border border-stone-200 bg-paper text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((b) => {
              const starCost = b.costStars || 0;
              const affordable =
                gamification.coins >= b.costCoins && gamification.stars >= starCost;

              return (
                <div
                  key={b.id}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-paper p-3.5 transition hover:border-amber-300 dark:border-slate-700 dark:bg-slate-900/70"
                >
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 rounded-xl bg-white p-1.5 shadow-xs dark:bg-slate-800">
                      <WorldBuildingSvg kind={b.id} className="h-12 w-12" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-bold text-ink dark:text-white">
                        {b.name}
                      </h4>
                      <p className="mt-0.5 text-[11px] leading-snug text-stone-500 dark:text-slate-400">
                        {b.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="rounded-lg bg-amber-50/80 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      {b.bonusLabel}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-mono text-xs font-bold">
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                          <Coins className="h-3.5 w-3.5" />
                          {b.costCoins}
                        </span>
                        {starCost > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {starCost}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onBuild(selectedTile, b.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          affordable
                            ? 'bg-stone-900 text-white hover:bg-stone-800 active:scale-95 dark:bg-amber-500 dark:text-stone-950'
                            : 'cursor-not-allowed bg-stone-200 text-stone-400 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        {affordable ? 'Bauen' : `Noch ${Math.max(0, b.costCoins - gamification.coins)} 🪙`}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
