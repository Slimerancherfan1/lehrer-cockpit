import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Mic,
  MicOff,
  Sparkles,
  X,
} from 'lucide-react';
import type { CockpitState, LessonStatus } from '../../types/cockpit';
import {
  parseDebriefInput,
  type ParsedDebriefResult,
} from '../../services/debrief/debriefParser';
import { PENDING_CATEGORIES, SUBJECTS } from '../../data/constants';
import { SubjectBadge } from '../common/SubjectBadge';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const EXAMPLE_PROMPTS = [
  'Französisch GA fertig, EA nur halb, bei L.M. super Mitarbeit notieren, 3 Blätter für HK A nachdrucken',
  'M&I HK A erledigt, Deutsch teilweise geschafft, Sabina noch die Notenübersicht schicken, bei M.K. krank notieren',
];

export function DebriefModal({
  open,
  state,
  onClose,
  onConfirmDebrief,
  onQuickToggleLesson,
}: {
  open: boolean;
  state: CockpitState;
  onClose: () => void;
  onConfirmDebrief: (parsed: ParsedDebriefResult) => void;
  onQuickToggleLesson: (lessonId: string, status: LessonStatus) => void;
}) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [deselectedIds, setDeselectedIds] = useState<Record<string, boolean>>({});
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    if (!open) {
      setListening(false);
      recognitionRef.current?.stop();
    }
  }, [open]);

  const parsedBase = useMemo(
    () => parseDebriefInput(text, state),
    [text, state]
  );

  const parsedWithSelections: ParsedDebriefResult = useMemo(
    () => ({
      ...parsedBase,
      statusUpdates: parsedBase.statusUpdates.map((u) => ({
        ...u,
        selected: !deselectedIds[u.id],
      })),
      observations: parsedBase.observations.map((o) => ({
        ...o,
        selected: !deselectedIds[o.id],
      })),
      newTasks: parsedBase.newTasks.map((t) => ({
        ...t,
        selected: !deselectedIds[t.id],
      })),
    }),
    [parsedBase, deselectedIds]
  );

  if (!open) return null;

  const toggleItem = (id: string) => {
    setDeselectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleVoice = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = 'de-CH';
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let transcript = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        transcript += ev.results[i][0].transcript;
      }
      setText(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const currentWeekLessons = state.lessons.filter(
    (l) => l.weekNumber === state.meta.currentWeekNumber
  );

  const totalSelected =
    parsedWithSelections.statusUpdates.filter((u) => u.selected).length +
    parsedWithSelections.observations.filter((o) => o.selected).length +
    parsedWithSelections.newTasks.filter((t) => t.selected).length;

  const handleConfirm = () => {
    if (totalSelected === 0) return;
    onConfirmDebrief(parsedWithSelections);
    setText('');
    setDeselectedIds({});
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debrief-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-stone-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="debrief-title"
              className="font-display flex items-center gap-2 text-lg font-bold text-ink dark:text-white"
            >
              <Sparkles className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              30-Sekunden-Sprach- & Freitext-Debrief
            </h2>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
              Kurz diktieren oder eintippen – das System zerlegt alles automatisch in Status, Schülerbeobachtung und Pendenzen.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Debrief schliessen"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Einziges Eingabefeld + Mikrofon */}
        <div className="mt-4 space-y-2">
          <div className="relative">
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="z. B. Französisch GA fertig, EA nur halb, bei L.M. super Mitarbeit notieren, 3 Blätter für HK A nachdrucken..."
              className="w-full rounded-xl border border-stone-300 bg-paper p-3.5 pr-12 text-sm text-ink focus:border-stone-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-amber-500"
            />
            <button
              type="button"
              onClick={toggleVoice}
              disabled={!speechSupported}
              title={
                speechSupported
                  ? 'Browser-Spracheingabe (de-CH) starten/stoppen'
                  : 'Spracheingabe in diesem Browser nicht verfügbar'
              }
              className={`absolute right-2.5 bottom-2.5 rounded-lg p-2 transition ${
                listening
                  ? 'bg-red-600 text-white'
                  : speechSupported
                    ? 'bg-stone-200 text-stone-700 hover:bg-stone-300 dark:bg-slate-800 dark:text-slate-200'
                    : 'cursor-not-allowed bg-stone-100 text-stone-400 dark:bg-slate-800/50 dark:text-slate-600'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
              Beispiel einfügen:
            </span>
            {EXAMPLE_PROMPTS.map((ex, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setText(ex);
                  setDeselectedIds({});
                }}
                className="rounded-md border border-stone-200 bg-paper px-2 py-1 text-[11px] text-stone-700 transition hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Beispiel {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Strukturierte Live-Vorschau (3 Bereiche) */}
        {text.trim().length > 0 && (
          <div className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-paper p-3.5 dark:border-slate-700 dark:bg-slate-950">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
              Erkannte Vorschläge (1-Klick-Bestätigung)
            </p>

            {/* 1. Status-Updates */}
            {parsedWithSelections.statusUpdates.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-ink dark:text-slate-200">
                  1. Status-Updates (✅ / ⏳ / ⭕)
                </p>
                {parsedWithSelections.statusUpdates.map((u) => {
                  const icon =
                    u.newStatus === 'done'
                      ? '✅'
                      : u.newStatus === 'partial'
                        ? '⏳'
                        : '⭕';
                  return (
                    <label
                      key={u.id}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={u.selected}
                          onChange={() => toggleItem(u.id)}
                          className="h-4 w-4 accent-stone-900"
                        />
                        <SubjectBadge subject={u.subject} halfClass={u.halfClass} />
                        <span className="font-semibold text-ink dark:text-white">
                          {u.scope !== 'ALL' ? `${u.scope} · ` : ''}
                          {u.lessonTitle}
                        </span>
                      </span>
                      <span className="font-mono font-semibold">
                        {icon}{' '}
                        {u.newStatus === 'done'
                          ? 'Erledigt'
                          : u.newStatus === 'partial'
                            ? 'Teilweise'
                            : 'Offen'}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {/* 2. Beobachtungen */}
            {parsedWithSelections.observations.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-ink dark:text-slate-200">
                  2. 1-Zeilen-Schülerbeobachtungen (Tab «Kurzbeobachtungen_Eltern»)
                </p>
                {parsedWithSelections.observations.map((o) => (
                  <label
                    key={o.id}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={o.selected}
                        onChange={() => toggleItem(o.id)}
                        className="h-4 w-4 accent-stone-900"
                      />
                      <span className="rounded bg-stone-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-slate-700">
                        {o.studentInitials}
                      </span>
                      <span className="text-ink dark:text-slate-100">{o.text}</span>
                    </span>
                    {o.subject && (
                      <span className="text-[11px] text-stone-500 dark:text-slate-400">
                        {SUBJECTS[o.subject].shortName}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            )}

            {/* 3. Neue Pendenzen */}
            {parsedWithSelections.newTasks.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-ink dark:text-slate-200">
                  3. Neue Pendenzen
                </p>
                {parsedWithSelections.newTasks.map((t) => (
                  <label
                    key={t.id}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={t.selected}
                        onChange={() => toggleItem(t.id)}
                        className="h-4 w-4 accent-stone-900"
                      />
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                        {PENDING_CATEGORIES[t.category].shortLabel}
                      </span>
                      <span className="font-medium text-ink dark:text-slate-100">
                        {t.title}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}

            {totalSelected === 0 && (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Tipp: Nenne ein Fach (z. B. Deutsch, Französisch, NMG, M&I), eine Schüler-Initiale (z. B. L.M.) oder ein Verb wie «nachdrucken» / «korrigieren».
              </p>
            )}
          </div>
        )}

        {/* Direkte Schnell-Toggles zum Antippen */}
        <div className="mt-4 border-t border-stone-200 pt-4 dark:border-slate-800">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
            Direkte Schnell-Toggles (KW {state.meta.currentWeekNumber})
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {currentWeekLessons.map((lesson) => (
              <div
                key={lesson.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-paper px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-ink dark:text-slate-100">
                    {lesson.weekday} · {SUBJECTS[lesson.subject].shortName}{' '}
                    {lesson.halfClass !== 'ALL'
                      ? `(${lesson.halfClass === 'HK_A' ? 'HK A' : 'HK B'})`
                      : ''}
                  </div>
                  <div className="truncate text-[11px] text-stone-500 dark:text-slate-400">
                    {lesson.title}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  {(['done', 'partial', 'open'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onQuickToggleLesson(lesson.id, st)}
                      className={`rounded px-1.5 py-1 text-xs transition ${
                        lesson.status === st
                          ? 'bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950'
                          : 'bg-white text-stone-600 hover:bg-stone-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {st === 'done' ? '✅' : st === 'partial' ? '⏳' : '⭕'}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-stone-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Schliessen
          </button>
          <button
            type="button"
            disabled={totalSelected === 0}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-amber-500 dark:text-stone-950"
          >
            <Check className="h-4 w-4" />
            1-Klick-Bestätigung ({totalSelected}) & Automationen starten
          </button>
        </div>
      </div>
    </div>
  );
}
