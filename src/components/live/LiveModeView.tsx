import { useEffect, useState } from 'react';
import {
  ExternalLink,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
} from 'lucide-react';
import { STILLE_START_BANK, ZERO_PREP_GAMES } from '../../data/classroomBanks';
import { SUBJECT_LIST, SUBJECTS } from '../../data/constants';
import type { CockpitState, SubjectId } from '../../types/cockpit';
import { getNextSchoolDay } from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

const PRESET_TIMERS = [
  { label: 'Takt 1: Stille-Start', seconds: 3 * 60 },
  { label: 'Takt 2: Ich-Wir-Du', seconds: 9 * 60 },
  { label: 'Takt 3: Selbstständig', seconds: 20 * 60 },
  { label: 'Takt 4: Blitz-Abschluss', seconds: 6 * 60 },
  { label: 'Lektion (45 Min.)', seconds: 45 * 60 },
];

export function LiveModeView({
  state,
  onShowToast,
}: {
  state: CockpitState;
  onShowToast: (msg: string) => void;
}) {
  const nextDay = getNextSchoolDay(state.meta.activeDemoDate);
  const dayLessons = state.lessons
    .filter((l) => l.date === nextDay.date)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const [selectedLessonId, setSelectedLessonId] = useState(
    dayLessons[0]?.id || state.lessons[0]?.id || ''
  );
  const activeLesson =
    state.lessons.find((l) => l.id === selectedLessonId) || dayLessons[0];

  // Stille-Start Bank
  const [ssFilter, setSsFilter] = useState<SubjectId | 'ALL'>(
    activeLesson?.subject || 'ALL'
  );
  const [ssIndex, setSsIndex] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  const filteredStilleStarts = STILLE_START_BANK.filter(
    (s) => ssFilter === 'ALL' || s.subject === ssFilter
  );
  const currentStilleStart =
    filteredStilleStarts[ssIndex % filteredStilleStarts.length] ||
    STILLE_START_BANK[0];

  // Zero-Prep-Spiel
  const [onlyQuickGames, setOnlyQuickGames] = useState(false);
  const [gameIndex, setGameIndex] = useState(0);

  const filteredGames = ZERO_PREP_GAMES.filter(
    (g) => !onlyQuickGames || g.durationMin <= 5
  );
  const currentGame =
    filteredGames[gameIndex % filteredGames.length] || ZERO_PREP_GAMES[0];

  // Lektions-/Phasen-Countdown
  const [durationSec, setDurationSec] = useState(3 * 60);
  const [remainingSec, setRemainingSec] = useState(3 * 60);
  const [running, setRunning] = useState(false);
  const [activePhaseLabel, setActivePhaseLabel] = useState('Takt 1: Stille-Start');

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onShowToast(`Timer beendet: ${activePhaseLabel}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activePhaseLabel, onShowToast]);

  const pickRandomStilleStart = () => {
    const len = filteredStilleStarts.length;
    if (len <= 1) return;
    const next = (ssIndex + 1 + Math.floor(Math.random() * (len - 1))) % len;
    setSsIndex(next);
    setShowSolution(false);
  };

  const pickRandomGame = () => {
    const len = filteredGames.length;
    if (len <= 1) return;
    const next = (gameIndex + 1 + Math.floor(Math.random() * (len - 1))) % len;
    setGameIndex(next);
  };

  const selectPreset = (label: string, sec: number) => {
    setRunning(false);
    setActivePhaseLabel(label);
    setDurationSec(sec);
    setRemainingSec(sec);
  };

  const mm = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const ss = String(remainingSec % 60).padStart(2, '0');
  const timerPct = durationSec > 0 ? Math.round((remainingSec / durationSec) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            «Live-Modus» fürs Klassenzimmer
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            1-Klick-Steuerung während der Lektion: Google-Slides-Link, Stille-Start-Bank, Zero-Prep-Spiele & Phasen-Timer.
          </p>
        </div>

        {/* Lektions-Schnellwahl + 1-Klick Slides */}
        {activeLesson && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeLesson.id}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              aria-label="Aktive Lektion wählen"
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {(dayLessons.length > 0 ? dayLessons : state.lessons).map((l) => (
                <option key={l.id} value={l.id}>
                  {l.weekday} {l.startTime} · {SUBJECTS[l.subject].shortName}: {l.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const slides = activeLesson.links.find((x) => x.kind === 'slides');
                if (slides && !slides.url.startsWith('#')) {
                  window.open(slides.url, '_blank', 'noopener,noreferrer');
                } else {
                  onShowToast(
                    `4-Takt-Slides für «${activeLesson.title}» bereit (im Live-Modus öffnet sich Google Slides).`
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              4-Takt-Slides öffnen
            </button>
          </div>
        )}
      </div>

      {/* Phasen-Countdown */}
      <section className="paper-card rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
              <Timer className="h-3.5 w-3.5" />
              Lektions- & Phasen-Countdown
            </p>
            <p className="font-display text-sm font-bold text-ink dark:text-white">
              {activePhaseLabel}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PRESET_TIMERS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => selectPreset(p.label, p.seconds)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    activePhaseLabel === p.label
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-paper text-stone-700 hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {p.label} ({p.seconds / 60}’)
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div
                className={`font-mono text-3xl font-bold tabular-nums ${
                  remainingSec <= 30 && running
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-ink dark:text-white'
                }`}
              >
                {mm}:{ss}
              </div>
              <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDurationSec((d) => d + 60);
                  setRemainingSec((r) => r + 60);
                }}
                className="rounded-lg border border-stone-200 bg-paper px-2.5 py-2 font-mono text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                +1’
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setRemainingSec(durationSec);
                }}
                aria-label="Timer zurücksetzen"
                className="rounded-lg border border-stone-200 bg-paper p-2 text-stone-600 hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Zwei Klassenzimmer-Werkzeuge: Stille-Start & Zero-Prep-Spiel */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. Stille-Start-Bank */}
        <section className="paper-card flex flex-col justify-between space-y-4 rounded-xl p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Stille-Start-Bank (3 Min.)
              </h2>
              <button
                type="button"
                onClick={pickRandomStilleStart}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 active:scale-95 dark:bg-amber-500 dark:text-stone-950"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Zufälliger Stille-Start
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSsFilter('ALL');
                  setSsIndex(0);
                  setShowSolution(false);
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                  ssFilter === 'ALL'
                    ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                    : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Alle Fächer
              </button>
              {SUBJECT_LIST.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSsFilter(s.id);
                    setSsIndex(0);
                    setShowSolution(false);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    ssFilter === s.id
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                      : 'border-stone-200 bg-paper text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {s.shortName}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-slate-700 dark:bg-slate-950">
              <div className="mb-2 flex items-center justify-between gap-2">
                <SubjectBadge subject={currentStilleStart.subject} />
                <span className="font-mono text-xs text-stone-500">
                  {currentStilleStart.title}
                </span>
              </div>
              <p className="text-sm font-semibold leading-relaxed text-ink dark:text-white">
                {currentStilleStart.prompt}
              </p>
              {showSolution && (
                <div className="mt-3 border-t border-stone-200 pt-2.5 text-xs font-medium text-emerald-800 dark:border-slate-800 dark:text-emerald-300">
                  Lösung / Check: {currentStilleStart.solution}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowSolution((s) => !s)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {showSolution ? 'Lösung ausblenden' : 'Kurzlösung zeigen'}
            </button>
            <button
              type="button"
              onClick={() => selectPreset('Takt 1: Stille-Start', 3 * 60)}
              className="text-xs font-semibold text-stone-600 hover:underline dark:text-slate-400"
            >
              3-Min.-Timer laden
            </button>
          </div>
        </section>

        {/* 2. Zero-Prep-Spiel-Toolbox */}
        <section className="paper-card flex flex-col justify-between space-y-4 rounded-xl p-4 sm:p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-ink dark:text-white">
                <Gamepad2 className="h-4 w-4 text-teal-600" />
                Zero-Prep-Spiel-Toolbox
              </h2>
              <button
                type="button"
                onClick={pickRandomGame}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800 active:scale-95"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Zufälliges Spiel
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyQuickGames}
                onChange={(e) => {
                  setOnlyQuickGames(e.target.checked);
                  setGameIndex(0);
                }}
                className="h-4 w-4 accent-teal-700"
              />
              Nur 5-Minuten-Blitzspiele (Restzeit am Lektionsende)
            </label>

            <div className="rounded-xl border border-stone-200 bg-paper p-4 dark:border-slate-700 dark:bg-slate-950">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded bg-stone-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-slate-700">
                  {currentGame.durationMin} Min.
                </span>
                <span className="rounded border border-stone-200 bg-white px-2 py-0.5 text-xs font-medium text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  Energie: {currentGame.energy}
                </span>
                <span className="text-xs text-stone-500 dark:text-slate-400">
                  {currentGame.setting}
                </span>
              </div>
              <h3 className="font-display text-sm font-bold text-ink dark:text-white">
                {currentGame.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-700 dark:text-slate-300">
                {currentGame.rules}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex flex-wrap gap-1">
              {currentGame.subjects.map((s) => (
                <span
                  key={s}
                  className="rounded bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {SUBJECTS[s].shortName}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                selectPreset(
                  `Spiel: ${currentGame.title}`,
                  currentGame.durationMin * 60
                )
              }
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {currentGame.durationMin}-Min.-Timer laden
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
