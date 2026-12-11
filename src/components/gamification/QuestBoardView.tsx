import { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Plus,
  RotateCcw,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { CockpitState, QuestCategory, QuestItem } from '../../types/cockpit';

export function QuestBoardView({
  state,
  onClaimQuest,
  onClaimBossChest,
  onClaimDailyBlessing,
  onCompleteSelfcare,
  onAddCustomQuest,
  onCompleteCustomQuest,
  onDeleteCustomQuest,
  onResetDailyQuests,
  onResetWeeklyQuests,
  onGoToFaith,
}: {
  state: CockpitState;
  onClaimQuest: (questId: string) => void;
  onClaimBossChest: () => void;
  onClaimDailyBlessing: () => void;
  onCompleteSelfcare: () => void;
  onAddCustomQuest: (title: string, coinReward: number, category?: QuestCategory) => void;
  onCompleteCustomQuest: (questId: string) => void;
  onDeleteCustomQuest: (questId: string) => void;
  onResetDailyQuests: () => void;
  onResetWeeklyQuests: () => void;
  onGoToFaith: () => void;
}) {
  const { gamification } = state;
  const boss = gamification.weeklyBoss;
  const bossPct = Math.round((boss.currentHp / Math.max(1, boss.maxHp)) * 100);

  const [customTitle, setCustomTitle] = useState('');
  const [customCoins, setCustomCoins] = useState(40);

  const printQuests = gamification.quests.filter((q) => q.category === 'print');
  const teachingQuests = gamification.quests.filter((q) => q.category === 'teaching');
  const faithQuests = gamification.quests.filter((q) => q.category === 'faith');
  const customQuests = gamification.quests.filter((q) => q.kind === 'custom');

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    onAddCustomQuest(customTitle.trim(), customCoins, 'custom');
    setCustomTitle('');
  };

  const renderQuestCard = (q: QuestItem) => {
    const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
    const canClaim = q.completed && !q.claimed;

    return (
      <div
        key={q.id}
        className={`paper-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5 transition ${
          canClaim
            ? 'animate-shimmer-glow border-amber-400 bg-amber-50/50 dark:border-amber-500/70 dark:bg-amber-950/25'
            : q.claimed
              ? 'opacity-65'
              : ''
        }`}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base">{q.icon || '🎯'}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                q.kind === 'daily'
                  ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                  : q.kind === 'weekly'
                    ? 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              }`}
            >
              {q.kind === 'daily' ? 'Täglich' : q.kind === 'weekly' ? 'Woche' : 'Eigen'}
            </span>
            <h3
              className={`font-display text-sm font-bold ${
                q.claimed
                  ? 'text-stone-500 line-through dark:text-slate-400'
                  : 'text-ink dark:text-white'
              }`}
            >
              {q.title}
            </h3>
          </div>
          {q.description && (
            <p className="text-xs text-stone-500 dark:text-slate-400">{q.description}</p>
          )}
          <div className="flex items-center gap-2.5">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  q.completed ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] font-semibold text-stone-500 dark:text-slate-400">
              {q.current}/{q.target}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex flex-col items-end font-mono text-xs font-bold">
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
              <Coins className="h-3.5 w-3.5" />+{q.coinReward}
            </span>
            <span className="text-[11px] text-stone-500 dark:text-slate-400">
              +{q.xpReward} XP{q.starReward ? ` · +${q.starReward} ✨` : ''}
            </span>
          </div>

          {canClaim ? (
            <button
              type="button"
              onClick={() => onClaimQuest(q.id)}
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-stone-950 shadow transition hover:bg-amber-400 active:scale-95"
            >
              Loot abholen!
            </button>
          ) : q.claimed ? (
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Abgeholt
            </span>
          ) : (
            <>
              {q.id === 'q-daily-blessing' && (
                <button
                  type="button"
                  onClick={onClaimDailyBlessing}
                  className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
                >
                  Jetzt empfangen
                </button>
              )}
              {q.id === 'q-daily-gratitude' && (
                <button
                  type="button"
                  onClick={onGoToFaith}
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                >
                  Eintragen →
                </button>
              )}
              {q.id === 'q-daily-selfcare' && (
                <button
                  type="button"
                  onClick={onCompleteSelfcare}
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                >
                  Pause genossen!
                </button>
              )}
              {q.kind === 'custom' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onCompleteCustomQuest(q.id)}
                    className="rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
                  >
                    Erledigt
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomQuest(q.id)}
                    aria-label={`Quest ${q.title} löschen`}
                    className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Wochen-Boss-Arena */}
      <section className="relative overflow-hidden rounded-3xl border border-rose-300/70 bg-gradient-to-br from-rose-950 via-slate-900 to-indigo-950 p-5 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="animate-float-slow flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-4xl shadow-inner">
              {boss.emoji}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/30 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-rose-200">
                  <Swords className="h-3 w-3" />
                  Wochen-Boss · KW {boss.weekNumber}
                </span>
                {boss.defeated && (
                  <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[11px] font-bold text-stone-950">
                    BESIEGT!
                  </span>
                )}
              </div>
              <h2 className="font-display mt-1 text-lg font-extrabold text-white">
                {boss.name}
              </h2>
              <p className="text-xs text-slate-300">{boss.subtitle}</p>
            </div>
          </div>

          {boss.defeated && !boss.rewardClaimed ? (
            <button
              type="button"
              onClick={onClaimBossChest}
              className="animate-shimmer-glow inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-stone-950 shadow-lg transition hover:bg-amber-300 active:scale-95"
            >
              <Trophy className="h-4 w-4" />
              Schatztruhe öffnen (+150 🪙 · +2 ✨)
            </button>
          ) : boss.rewardClaimed ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-300">
              <Star className="h-4 w-4 fill-current" />
              Truhe diese Woche abgeholt!
            </span>
          ) : (
            <div className="text-right font-mono">
              <p className="text-xs text-slate-300">Boss-Schatz bei 0 HP</p>
              <p className="text-sm font-bold text-amber-300">+150 🪙 · +2 ✨ · +80 XP</p>
            </div>
          )}
        </div>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="text-rose-200">Boss-HP</span>
            <span className="font-bold">
              {boss.currentHp} / {boss.maxHp} HP ({bossPct}%)
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                boss.defeated
                  ? 'bg-emerald-400'
                  : 'bg-gradient-to-r from-rose-500 via-orange-400 to-amber-400'
              }`}
              style={{ width: `${bossPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Aktionen zum Zurücksetzen */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-stone-500 dark:text-slate-400">
          Viele Quests füllen sich automatisch durch deine Arbeit im Druck-Batch, Cockpit, Debrief & Freitags-Check!
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onResetDailyQuests}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Tages-Quests neu starten
          </button>
          <button
            type="button"
            onClick={onResetWeeklyQuests}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Wochen-Quests neu starten
          </button>
        </div>
      </div>

      {/* Kategorie: Druck & Vorbereitung */}
      <section className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-ink dark:text-white">
          🖨️ Druck- &amp; Vorbereitungs-Quests
        </h3>
        <div className="space-y-2.5">{printQuests.map(renderQuestCard)}</div>
      </section>

      {/* Kategorie: Unterricht & Cockpit */}
      <section className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-ink dark:text-white">
          🏫 Unterrichts- &amp; Klassen-Quests
        </h3>
        <div className="space-y-2.5">{teachingQuests.map(renderQuestCard)}</div>
      </section>

      {/* Kategorie: Glaube & Herz */}
      <section className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-ink dark:text-white">
          🕊️ Glaube, Dankbarkeit &amp; Auftanken
        </h3>
        <div className="space-y-2.5">{faithQuests.map(renderQuestCard)}</div>
      </section>

      {/* Eigene Quests */}
      <section className="space-y-3">
        <h3 className="font-display flex items-center gap-1.5 text-sm font-bold text-ink dark:text-white">
          <Sparkles className="h-4 w-4 text-amber-500" />
          Eigene Quests (z. B. Kopierer, Korrekturen, Elternmail)
        </h3>

        <form onSubmit={handleAddCustom} className="paper-card flex flex-wrap gap-2 rounded-2xl p-3">
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Neue eigene Quest (z. B. Bastelmaterial fürs NMG zuschneiden)"
            className="min-w-[220px] flex-1 rounded-xl border border-stone-200 bg-paper px-3 py-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <select
            value={customCoins}
            onChange={(e) => setCustomCoins(Number(e.target.value))}
            className="rounded-xl border border-stone-200 bg-paper px-3 py-2 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value={20}>+20 🪙 Klein</option>
            <option value={40}>+40 🪙 Mittel</option>
            <option value={75}>+75 🪙 Gross</option>
            <option value={120}>+120 🪙 Mega</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
          >
            <Plus className="h-3.5 w-3.5" />
            Quest erstellen
          </button>
        </form>

        {customQuests.length > 0 && (
          <div className="space-y-2.5">{customQuests.map(renderQuestCard)}</div>
        )}
      </section>
    </div>
  );
}
