import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Heart,
  History,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { FAITH_IMPULSES } from '../../data/gamificationCatalog';
import { getDailyFaithImpulse } from '../../services/gamification/gamificationEngine';
import type { CockpitState } from '../../types/cockpit';
import { formatSwissDate } from '../../utils/swissDate';

export function FaithAndChronicleView({
  state,
  onClaimDailyBlessing,
  onAddGratitude,
  onAddCustomVerse,
  onResetGamification,
}: {
  state: CockpitState;
  onClaimDailyBlessing: () => void;
  onAddGratitude: (text: string, kind?: 'gratitude' | 'prayer') => void;
  onAddCustomVerse: (reference: string, text: string) => void;
  onResetGamification: () => void;
}) {
  const { gamification, meta } = state;
  const activeDate = meta.activeDemoDate;
  const dailyImpulse = getDailyFaithImpulse(state, activeDate);
  const blessingClaimedToday = gamification.lastDailyBlessingDate === activeDate;

  const [gratitudeText, setGratitudeText] = useState('');
  const [gratitudeKind, setGratitudeKind] = useState<'gratitude' | 'prayer'>('gratitude');

  const [verseRef, setVerseRef] = useState('');
  const [verseText, setVerseText] = useState('');
  const [showVerseForm, setShowVerseForm] = useState(false);

  const [confirmReset, setConfirmReset] = useState(false);

  const handleGratitudeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gratitudeText.trim()) return;
    onAddGratitude(gratitudeText.trim(), gratitudeKind);
    setGratitudeText('');
  };

  const handleVerseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verseRef.trim() || !verseText.trim()) return;
    onAddCustomVerse(verseRef.trim(), verseText.trim());
    setVerseRef('');
    setVerseText('');
    setShowVerseForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Täglicher Glaubens-Impuls & Segen */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-amber-50 p-5 shadow-md sm:p-6 dark:border-sky-900/60 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/60">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-900 dark:bg-sky-950/70 dark:text-sky-200">
              <BookOpen className="h-3.5 w-3.5" />
              Impuls für deinen Schultag · {dailyImpulse.reference}
            </span>
            <blockquote className="font-display text-base font-bold leading-relaxed text-ink sm:text-lg dark:text-white">
              «{dailyImpulse.text}»
            </blockquote>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300">
              {dailyImpulse.teacherEncouragement}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            {blessingClaimedToday ? (
              <span className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-100 px-4 py-2.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Heutigen Segen abgeholt!
              </span>
            ) : (
              <button
                type="button"
                onClick={onClaimDailyBlessing}
                className="animate-shimmer-glow inline-flex items-center gap-2 rounded-2xl bg-sky-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-sky-800 active:scale-95"
              >
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>Segen &amp; Kraft abholen (+20 🪙 · +1 ✨)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowVerseForm((v) => !v)}
              className="text-xs font-semibold text-sky-800 underline-offset-4 hover:underline dark:text-sky-300"
            >
              + Eigenen Lieblingsvers hinzufügen
            </button>
          </div>
        </div>

        {showVerseForm && (
          <form
            onSubmit={handleVerseSubmit}
            className="mt-4 grid gap-2.5 rounded-2xl border border-sky-200 bg-white/80 p-3.5 sm:grid-cols-4 dark:border-slate-700 dark:bg-slate-900/80"
          >
            <input
              type="text"
              required
              value={verseRef}
              onChange={(e) => setVerseRef(e.target.value)}
              placeholder="Stelle (z. B. Psalm 28,7)"
              className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              required
              value={verseText}
              onChange={(e) => setVerseText(e.target.value)}
              placeholder="Bibelvers oder Gebets-Satz..."
              className="rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-700 px-3 py-2 text-xs font-bold text-white hover:bg-sky-800"
            >
              Vers speichern
            </button>
          </form>
        )}
      </section>

      {/* Dankbarkeits- & Gebets-Tagebuch */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="paper-card space-y-4 rounded-2xl p-4 sm:p-5 lg:col-span-7">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
              <Heart className="h-4 w-4 text-rose-500" />
              Dankbarkeits-, Gebets- &amp; Erfolgs-Tagebuch
            </h2>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Der erste Eintrag pro Tag schenkt dir +15 🪙 &amp; +1 ✨ Segens-Stern!
            </p>
          </div>

          <form onSubmit={handleGratitudeSubmit} className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setGratitudeKind('gratitude')}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  gratitudeKind === 'gratitude'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                🙏 Dankbarkeit
              </button>
              <button
                type="button"
                onClick={() => setGratitudeKind('prayer')}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  gratitudeKind === 'prayer'
                    ? 'bg-sky-600 text-white'
                    : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                🕊️ Gebetsanliegen / Segen für Klasse
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={gratitudeText}
                onChange={(e) => setGratitudeText(e.target.value)}
                placeholder={
                  gratitudeKind === 'gratitude'
                    ? 'Wofür bist du heute als Lehrer dankbar? (z. B. Tolles Gespräch mit einem Kind...)'
                    : 'Was legst du heute vor Gott ab? (z. B. Ruhe für die 5. Klasse...)'
                }
                className="flex-1 rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
              >
                <Plus className="h-3.5 w-3.5" />
                Eintragen
              </button>
            </div>
          </form>

          {gamification.gratitudeLog.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-200 px-4 py-6 text-center text-xs text-stone-400 dark:border-slate-700">
              Noch keine Einträge — starte heute mit einem kurzen Dankbarkeits-Satz!
            </div>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {gamification.gratitudeLog.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-xl border border-stone-100 bg-paper px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                    <span className="font-semibold">
                      {entry.kind === 'prayer'
                        ? '🕊️ Gebet'
                        : entry.kind === 'milestone'
                          ? '🎉 Belohnung eingelöst'
                          : '🙏 Dankbarkeit'}
                    </span>
                    <span className="font-mono">{formatSwissDate(entry.date)}</span>
                  </div>
                  <p className="mt-1 font-medium text-ink dark:text-slate-100">{entry.text}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Chronik & Statistik + Reallife-System-Tipps */}
        <section className="space-y-4 lg:col-span-5">
          <div className="paper-card space-y-3 rounded-2xl p-4 sm:p-5">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
              <History className="h-4 w-4 text-amber-500" />
              Letzte Verdienste &amp; Chronik
            </h2>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-paper p-2.5 dark:bg-slate-800/70">
                <p className="font-mono text-sm font-extrabold text-amber-600 dark:text-amber-300">
                  {gamification.totalCoinsEarned}
                </p>
                <p className="text-[10px] font-medium text-stone-500 dark:text-slate-400">
                  Coins gefarmt
                </p>
              </div>
              <div className="rounded-xl bg-paper p-2.5 dark:bg-slate-800/70">
                <p className="font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-300">
                  {gamification.totalHarvests}
                </p>
                <p className="text-[10px] font-medium text-stone-500 dark:text-slate-400">
                  Insel-Ernten
                </p>
              </div>
              <div className="rounded-xl bg-paper p-2.5 dark:bg-slate-800/70">
                <p className="font-mono text-sm font-extrabold text-sky-600 dark:text-sky-300">
                  {gamification.vouchers.filter((v) => v.redeemedAt).length}
                </p>
                <p className="text-[10px] font-medium text-stone-500 dark:text-slate-400">
                  Eingelöst
                </p>
              </div>
            </div>

            {gamification.rewardHistory.length === 0 ? (
              <p className="text-xs text-stone-400">
                Noch keine Transaktionen — hake im Cockpit eine Pendenz, Lektion oder einen Druckauftrag ab!
              </p>
            ) : (
              <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {gamification.rewardHistory.slice(0, 12).map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-paper px-2.5 py-1.5 text-[11px] dark:bg-slate-900/60"
                  >
                    <span className="truncate font-medium text-ink dark:text-slate-200">
                      {log.label}
                    </span>
                    <span className="shrink-0 font-mono font-bold">
                      {log.coinsDelta !== 0 && (
                        <span
                          className={
                            log.coinsDelta > 0
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {log.coinsDelta > 0 ? `+${log.coinsDelta}` : log.coinsDelta} 🪙
                        </span>
                      )}
                      {log.starsDelta ? (
                        <span className="ml-1 text-sky-600 dark:text-sky-300">
                          {log.starsDelta > 0 ? `+${log.starsDelta}` : log.starsDelta} ✨
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Reallife-System-Brücken */}
          <div className="paper-card space-y-2.5 rounded-2xl p-4 sm:p-5">
            <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-ink dark:text-white">
              <Star className="h-4 w-4 text-amber-500" />
              Reallife-Verknüpfungen aktiv
            </h3>
            <ul className="space-y-1.5 text-xs text-stone-600 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <Coins className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <span>
                  <strong>CHF-Belohnungs-Kässeli:</strong> Rechnet deine verdienten Coins transparent in ein reales Genuss- &amp; Wunsch-Budget um.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
                <span>
                  <strong>Google Kalender &amp; .ics:</strong> Jeden Gutschein im Shop mit 1 Klick als echte Auszeit in deinen Kalender eintragen.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>
                  <strong>Drive &amp; Push-Mail:</strong> Dein Welt-, Coin- &amp; Quest-Stand wird mit <code className="font-mono">00_Cockpit_State.json</code> gesichert und erscheint in deiner Donnerstags-/Sonntags-Push-Mail.
                </span>
              </li>
            </ul>
          </div>

          {/* Vers-Bibliothek Preview */}
          <div className="paper-card space-y-2 rounded-2xl p-4">
            <p className="text-xs font-bold text-ink dark:text-white">
              Weitere Bibel-Impulse ({FAITH_IMPULSES.length + gamification.customVerses.length})
            </p>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              Jeden Tag erscheint automatisch ein neuer Vers als Rückenwind für deinen Unterricht.
            </p>
          </div>

          {/* Sauberer Reset auf Null */}
          <div className="rounded-2xl border border-stone-200 bg-paper p-4 dark:border-slate-800 dark:bg-slate-900/40">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-red-600 dark:text-slate-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Abenteuer-Stand komplett auf Null zurücksetzen (Level 0 · 0 Coins)
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                  Wirklich Level, Coins, Gebäude &amp; Quests auf 0 zurücksetzen? (Unterrichtsdaten bleiben erhalten!)
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetGamification();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                  >
                    Ja, auf Null starten
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
