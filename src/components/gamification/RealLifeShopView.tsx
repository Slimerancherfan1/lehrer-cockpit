import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Coins,
  Download,
  Pin,
  Plus,
  Share2,
  Star,
  Ticket,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  buildRewardCalendarUrl,
  buildRewardIcsContent,
} from '../../services/gamification/gamificationEngine';
import type {
  CockpitState,
  RealLifeRewardCategory,
  RewardVoucher,
} from '../../types/cockpit';

const CATEGORY_TABS: Array<{ id: 'all' | RealLifeRewardCategory; label: string }> = [
  { id: 'all', label: 'Alle Belohnungen' },
  { id: 'glaube', label: '✝️ Glaube & Stille' },
  { id: 'genuss', label: '☕ Genuss & Pause' },
  { id: 'freizeit', label: '🎮 Freizeit' },
  { id: 'wunsch', label: '🎁 Grosse Wünsche' },
];

export function RealLifeShopView({
  state,
  onBuyReward,
  onRedeemVoucher,
  onAddCustomReward,
  onDeleteCustomReward,
  onPinReward,
  onUpdateChfSettings,
  onShowToast,
}: {
  state: CockpitState;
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
  onShowToast: (msg: string) => void;
}) {
  const { gamification } = state;
  const [cat, setCat] = useState<'all' | RealLifeRewardCategory>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newEmoji, setNewEmoji] = useState('🎁');
  const [newCat, setNewCat] = useState<RealLifeRewardCategory>('glaube');
  const [newCost, setNewCost] = useState(120);
  const [newChf, setNewChf] = useState('');
  const [newMinutes, setNewMinutes] = useState('30');

  const [redeemNotes, setRedeemNotes] = useState<Record<string, string>>({});

  const filteredRewards = useMemo(
    () =>
      gamification.realLifeRewards.filter(
        (r) => cat === 'all' || r.category === cat
      ),
    [gamification.realLifeRewards, cat]
  );

  const openVouchers = gamification.vouchers.filter((v) => !v.redeemedAt);
  const redeemedVouchers = gamification.vouchers.filter((v) => Boolean(v.redeemedAt));

  const chfBudget = (
    (gamification.coins / 100) *
    gamification.chfPer100Coins
  ).toFixed(2);

  const handleDownloadIcs = (v: RewardVoucher) => {
    const ics = buildRewardIcsContent(v);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `belohnung-${v.id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Kalender-Datei (.ics) heruntergeladen!');
  };

  const handleShareVoucher = async (v: RewardVoucher) => {
    const text = `${v.emoji} Verdiente Lehrer-Belohnung: «${v.title}» (${v.coinCost} Coins im Cockpit erspielt)!`;
    try {
      await navigator.clipboard.writeText(text);
      onShowToast('Belohnungs-Text in die Zwischenablage kopiert!');
    } catch {
      onShowToast(text);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddCustomReward({
      title: newTitle.trim(),
      description: newDesc.trim(),
      emoji: newEmoji.trim() || '🎁',
      category: newCat,
      coinCost: newCost,
      chfValue: newChf ? Number(newChf) : undefined,
      durationMinutes: newMinutes ? Number(newMinutes) : undefined,
    });
    setNewTitle('');
    setNewDesc('');
    setNewChf('');
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Real-Life Belohnungs-Kässeli Bar */}
      <div className="paper-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-sm font-bold text-ink dark:text-white">
              Dein Reallife-Belohnungs-Kässeli
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              {gamification.enableChfTracker
                ? `Aktuelles Gönn-Budget: CHF ${chfBudget} (${gamification.chfPer100Coins} CHF pro 100 Coins)`
                : 'CHF-Umrechnung pausiert — sammle rein nach Coins & Segens-Sternen.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-ink dark:text-slate-200">
            <input
              type="checkbox"
              checked={gamification.enableChfTracker}
              onChange={(e) =>
                onUpdateChfSettings({ enableChfTracker: e.target.checked })
              }
              className="h-4 w-4 accent-emerald-600"
            />
            CHF-Kässeli anzeigen
          </label>
          {gamification.enableChfTracker && (
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800">
              <span className="text-stone-500 dark:text-slate-400">100 🪙 =</span>
              <input
                type="number"
                min={1}
                max={50}
                value={gamification.chfPer100Coins}
                onChange={(e) =>
                  onUpdateChfSettings({ chfPer100Coins: Number(e.target.value) || 5 })
                }
                aria-label="CHF pro 100 Coins"
                className="w-12 bg-transparent font-mono font-bold text-ink focus:outline-none dark:text-white"
              />
              <span className="font-mono font-semibold">CHF</span>
            </label>
          )}
        </div>
      </div>

      {/* Meine Gutscheine (Bereit zum Einlösen im echten Leben) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
            <Ticket className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            Meine Reallife-Gutscheine ({openVouchers.length} einlösbar)
          </h2>
          {redeemedVouchers.length > 0 && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Bereits {redeemedVouchers.length}× im echten Leben eingelöst! 🎉
            </span>
          )}
        </div>

        {openVouchers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-paper/70 px-4 py-5 text-center text-xs text-stone-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
            Noch kein offener Gutschein. Sammle Coins beim Unterrichten & Drucken und schalte dir unten eine echte Belohnung frei!
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {openVouchers.map((v) => (
              <div
                key={v.id}
                className="paper-card relative overflow-hidden rounded-2xl border-l-4 border-l-amber-500 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">{v.emoji}</span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-ink dark:text-white">
                        {v.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] text-stone-500 dark:text-slate-400">
                        Freigeschaltet für {v.coinCost} 🪙
                        {v.chfValue ? ` · ca. ${v.chfValue} CHF` : ''}
                        {v.durationMinutes ? ` · ${v.durationMinutes} Min.` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <input
                    type="text"
                    value={redeemNotes[v.id] || ''}
                    onChange={(e) =>
                      setRedeemNotes((prev) => ({ ...prev, [v.id]: e.target.value }))
                    }
                    placeholder="Optional: kurzer Dankbarkeits- oder Genuss-Gedanke..."
                    className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRedeemVoucher(v.id, redeemNotes[v.id]);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-95"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Im echten Leben einlösen
                    </button>
                    <a
                      href={buildRewardCalendarUrl(v)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Google Kalender
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDownloadIcs(v)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      .ics
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareVoucher(v)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Teilen
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Shop Filter + Eigene Belohnung */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCat(t.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  cat === t.id
                    ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                    : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Eigene Belohnung hinzufügen
          </button>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="paper-card grid gap-3 rounded-2xl p-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <input
              type="text"
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              placeholder="🎁"
              className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-center text-base dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Titel (z. B. Lobpreis-Konzert oder Buch)"
              className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-xs text-ink sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as RealLifeRewardCategory)}
              className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="glaube">✝️ Glaube & Stille</option>
              <option value="genuss">☕ Genuss & Pause</option>
              <option value="freizeit">🎮 Freizeit</option>
              <option value="wunsch">🎁 Wunsch</option>
            </select>
            <input
              type="number"
              min={20}
              step={10}
              value={newCost}
              onChange={(e) => setNewCost(Number(e.target.value))}
              placeholder="Coins"
              className="rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-lg bg-stone-900 px-3 py-2 text-xs font-bold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              Speichern
            </button>
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Kurze Beschreibung (optional)"
              className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-xs text-ink sm:col-span-2 lg:col-span-4 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              min={0}
              value={newChf}
              onChange={(e) => setNewChf(e.target.value)}
              placeholder="CHF-Wert (optional)"
              className="rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              min={5}
              value={newMinutes}
              onChange={(e) => setNewMinutes(e.target.value)}
              placeholder="Minuten (für Kalender)"
              className="rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </form>
        )}

        {/* Belohnungs-Karten */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRewards.map((item) => {
            const starCost = item.starCost || 0;
            const affordable =
              gamification.coins >= item.coinCost && gamification.stars >= starCost;
            const pct = Math.min(
              100,
              Math.round((gamification.coins / Math.max(1, item.coinCost)) * 100)
            );
            const isPinned = gamification.pinnedRewardId === item.id;

            return (
              <div
                key={item.id}
                className={`paper-card flex flex-col justify-between rounded-2xl p-4 transition ${
                  isPinned ? 'ring-2 ring-amber-400 dark:ring-amber-500' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-2xl dark:bg-slate-800">
                      {item.emoji}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPinReward(isPinned ? undefined : item.id)}
                        title={isPinned ? 'Pin entfernen' : 'Als Sparziel im Cockpit anpinnen'}
                        className={`rounded-lg p-1.5 text-xs transition ${
                          isPinned
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'text-stone-400 hover:bg-stone-100 hover:text-ink dark:hover:bg-slate-800'
                        }`}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      {item.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomReward(item.id)}
                          aria-label={`Belohnung ${item.title} löschen`}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="font-display mt-3 text-sm font-bold text-ink dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-stone-500 dark:text-slate-400">
                    <span>
                      {item.chfValue ? `ca. ${item.chfValue} CHF` : ''}
                      {item.chfValue && item.durationMinutes ? ' · ' : ''}
                      {item.durationMinutes ? `${item.durationMinutes} Min.` : ''}
                    </span>
                    <span className="font-mono font-bold">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        affordable ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2 font-mono text-xs font-bold">
                      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                        <Coins className="h-3.5 w-3.5" />
                        {item.coinCost}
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
                      onClick={() => onBuyReward(item.id)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                        affordable
                          ? 'bg-stone-900 text-white hover:bg-stone-800 active:scale-95 dark:bg-amber-500 dark:text-stone-950'
                          : 'cursor-not-allowed bg-stone-100 text-stone-400 dark:bg-slate-800 dark:text-slate-500'
                      }`}
                    >
                      {affordable
                        ? 'Freischalten'
                        : `Noch ${Math.max(0, item.coinCost - gamification.coins)} 🪙`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
