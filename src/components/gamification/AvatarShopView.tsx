import { Check, Coins, Sparkles, Star } from 'lucide-react';
import {
  AVATAR_HAIR_COLORS,
  AVATAR_OUTFIT_COLORS,
  AVATAR_SKIN_TONES,
  COSMETIC_CATALOG,
  WORLD_THEME_LIST,
  getRankTitleForLevel,
} from '../../data/gamificationCatalog';
import type { AvatarConfig, CockpitState, WorldThemeId } from '../../types/cockpit';
import { AvatarRenderer } from './AvatarRenderer';

export function AvatarShopView({
  state,
  onUpdateAvatar,
  onBuyCosmetic,
  onEquipCosmetic,
  onBuyTheme,
  onEquipTheme,
}: {
  state: CockpitState;
  onUpdateAvatar: (patch: Partial<AvatarConfig>) => void;
  onBuyCosmetic: (id: string) => void;
  onEquipCosmetic: (id: string) => void;
  onBuyTheme: (id: WorldThemeId) => void;
  onEquipTheme: (id: WorldThemeId) => void;
}) {
  const { gamification } = state;
  const { avatar } = gamification;

  const activeTitleDef = COSMETIC_CATALOG.find((c) => c.id === avatar.titleId);
  const displayTitle = activeTitleDef?.name || getRankTitleForLevel(gamification.level);

  const isEquipped = (id: string) =>
    avatar.hat === id ||
    avatar.aura === id ||
    avatar.companion === id ||
    avatar.titleId === id;

  const cosmeticGroups: Array<{
    slot: 'hat' | 'aura' | 'companion' | 'title';
    title: string;
  }> = [
    { slot: 'hat', title: '🎩 Hüte & Kopfbedeckungen' },
    { slot: 'aura', title: '✨ Auren & Effekte' },
    { slot: 'companion', title: '🐾 Treue Begleiter' },
    { slot: 'title', title: '🏷️ Ehren-Titel' },
  ];

  return (
    <div className="space-y-6">
      {/* Live Avatar Studio */}
      <section className="paper-card grid gap-6 rounded-3xl p-5 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-amber-50 via-stone-50 to-sky-50 p-6 text-center lg:col-span-4 dark:from-slate-900 dark:via-slate-800 dark:to-indigo-950/60">
          <AvatarRenderer avatar={avatar} size="xl" showCompanion />
          <h2 className="font-display mt-4 text-lg font-extrabold text-ink dark:text-white">
            {avatar.name}
          </h2>
          <span className="mt-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
            {displayTitle} · Lv. {gamification.level}
          </span>
          <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
            Rang: {getRankTitleForLevel(gamification.level)}
          </p>
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Dein Helden-Name
              </label>
              <input
                type="text"
                value={avatar.name}
                onChange={(e) => onUpdateAvatar({ name: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs font-semibold text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Gesichtsausdruck
              </label>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'smile', label: '😊 Freundlich' },
                    { id: 'joy', label: '😄 Strahlen' },
                    { id: 'focus', label: '🧐 Fokus' },
                  ] as const
                ).map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onUpdateAvatar({ expression: exp.id })}
                    className={`flex-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                      avatar.expression === exp.id
                        ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                        : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {exp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Frisur
              </label>
              <select
                value={avatar.hairStyle}
                onChange={(e) =>
                  onUpdateAvatar({
                    hairStyle: e.target.value as AvatarConfig['hairStyle'],
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="short">Kurz &amp; modern</option>
                <option value="parted">Seitenscheitel</option>
                <option value="curly">Lockig</option>
                <option value="spiky">Wuschelig</option>
                <option value="long">Lang</option>
                <option value="bun">Dutt / Bun</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Outfit-Stil
              </label>
              <select
                value={avatar.outfitStyle}
                onChange={(e) =>
                  onUpdateAvatar({
                    outfitStyle: e.target.value as AvatarConfig['outfitStyle'],
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="hoodie">Gemütlicher Hoodie</option>
                <option value="shirt">Hemd &amp; Krawatte</option>
                <option value="jacket">Lehrer-Sakko</option>
                <option value="cosmic">Kosmos-Anzug</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Brille
              </label>
              <select
                value={avatar.glasses}
                onChange={(e) =>
                  onUpdateAvatar({
                    glasses: e.target.value as AvatarConfig['glasses'],
                  })
                }
                className="w-full rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="none">Keine Brille</option>
                <option value="classic">Klassische Brille</option>
                <option value="sunglasses">Coole Sonnenbrille</option>
              </select>
            </div>
          </div>

          {/* Farbpaletten */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Hautton
              </span>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_SKIN_TONES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateAvatar({ skinTone: t.id })}
                    title={t.label}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      avatar.skinTone === t.id
                        ? 'scale-110 border-amber-500 ring-2 ring-amber-300'
                        : 'border-white dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: t.id }}
                  />
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Haarfarbe
              </span>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_HAIR_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateAvatar({ hairColor: c.id })}
                    title={c.label}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      avatar.hairColor === c.id
                        ? 'scale-110 border-amber-500 ring-2 ring-amber-300'
                        : 'border-white dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: c.id }}
                  />
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-stone-600 dark:text-slate-300">
                Outfit-Farbe
              </span>
              <div className="flex flex-wrap gap-1.5">
                {AVATAR_OUTFIT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateAvatar({ outfitColor: c.id })}
                    title={c.label}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      avatar.outfitColor === c.id
                        ? 'scale-110 border-amber-500 ring-2 ring-amber-300'
                        : 'border-white dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: c.id }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Welt-Themen Shop */}
      <section className="space-y-3">
        <h3 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
          <Sparkles className="h-4 w-4 text-amber-500" />
          Insel- &amp; Kosmos-Themen
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {WORLD_THEME_LIST.map((theme) => {
            const owned = gamification.unlockedThemes.includes(theme.id);
            const active = gamification.worldTheme === theme.id;
            const starCost = theme.costStars || 0;
            const affordable =
              gamification.coins >= theme.costCoins && gamification.stars >= starCost;

            return (
              <div
                key={theme.id}
                className={`paper-card flex flex-col justify-between rounded-2xl p-4 ${
                  active ? 'ring-2 ring-amber-500' : ''
                }`}
              >
                <div>
                  <div
                    className={`mb-3 flex h-14 items-center justify-between rounded-xl bg-gradient-to-r ${theme.skyClass} px-3.5`}
                  >
                    <span className="text-2xl">{theme.emoji}</span>
                    {active && (
                      <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-stone-900">
                        Aktiv
                      </span>
                    )}
                  </div>
                  <h4 className="font-display text-sm font-bold text-ink dark:text-white">
                    {theme.name}
                  </h4>
                  <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                    {theme.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  {owned ? (
                    <button
                      type="button"
                      disabled={active}
                      onClick={() => onEquipTheme(theme.id)}
                      className={`w-full rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950'
                      }`}
                    >
                      {active ? 'Ausgewählt ✓' : 'Aktivieren'}
                    </button>
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 font-mono text-xs font-bold">
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                          <Coins className="h-3.5 w-3.5" />
                          {theme.costCoins}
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
                        onClick={() => onBuyTheme(theme.id)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          affordable
                            ? 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950'
                            : 'cursor-not-allowed bg-stone-100 text-stone-400 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        Freischalten
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Kosmetik-Gruppen */}
      {cosmeticGroups.map((group) => {
        const items = COSMETIC_CATALOG.filter((c) => c.slot === group.slot);
        return (
          <section key={group.slot} className="space-y-3">
            <h3 className="font-display text-sm font-bold text-ink dark:text-white">
              {group.title}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const owned = gamification.unlockedCosmetics.includes(item.id);
                const equipped = isEquipped(item.id);
                const starCost = item.costStars || 0;
                const affordable =
                  gamification.coins >= item.costCoins && gamification.stars >= starCost;

                return (
                  <div
                    key={item.id}
                    className={`paper-card flex items-center justify-between gap-3 rounded-2xl p-3.5 ${
                      equipped ? 'ring-2 ring-amber-500' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-xl dark:bg-slate-800">
                        {item.emoji}
                      </span>
                      <div>
                        <h4 className="font-display text-xs font-bold text-ink dark:text-white">
                          {item.name}
                        </h4>
                        <p className="text-[11px] text-stone-500 dark:text-slate-400">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => onEquipCosmetic(item.id)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          equipped
                            ? 'inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-stone-900 text-white hover:bg-stone-800 dark:bg-slate-700'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Aktiv
                          </>
                        ) : (
                          'Tragen'
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => onBuyCosmetic(item.id)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 font-mono text-xs font-bold transition ${
                          affordable
                            ? 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                            : 'cursor-not-allowed bg-stone-100 text-stone-400 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        {item.costCoins} 🪙{starCost ? ` · ${starCost} ✨` : ''}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
