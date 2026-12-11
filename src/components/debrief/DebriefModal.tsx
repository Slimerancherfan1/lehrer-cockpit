import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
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
import {
  buildGeminiMicroDebriefPrompt,
  getGeminiDebriefUrl,
} from '../../services/debrief/geminiBridge';
import { PENDING_CATEGORIES, SUBJECTS } from '../../data/constants';
import { SubjectBadge } from '../common/SubjectBadge';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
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
  onShowToast,
}: {
  open: boolean;
  state: CockpitState;
  onClose: () => void;
  onConfirmDebrief: (parsed: ParsedDebriefResult) => void;
  onQuickToggleLesson: (lessonId: string, status: LessonStatus) => void;
  onShowToast?: (msg: string) => void;
}) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const [copiedForGemini, setCopiedForGemini] = useState(false);
  const [deselectedIds, setDeselectedIds] = useState<Record<string, boolean>>({});
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef('');
  const hasRetriedLangRef = useRef(false);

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
      setMicStatus(null);
      setMicError(null);
      setCopiedForGemini(false);
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignorieren
      }
    }
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignorieren
      }
    };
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

  const startRecognition = (lang: 'de-CH' | 'de-DE') => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onstart = () => {
      setListening(true);
      setMicError(null);
      setMicStatus(`Mikrofon aktiv (${lang}) – sprich einfach drauf los, klicke zum Stoppen.`);
    };

    rec.onresult = (ev) => {
      let sessionTranscript = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        sessionTranscript += ev.results[i][0].transcript;
      }
      const prefix = baseTextRef.current;
      const combined = prefix
        ? `${prefix} ${sessionTranscript.trim()}`.trim()
        : sessionTranscript.trim();
      setText(combined);
    };

    rec.onerror = (ev) => {
      const code = ev?.error || '';
      if (
        code === 'language-not-supported' &&
        lang === 'de-CH' &&
        !hasRetriedLangRef.current
      ) {
        hasRetriedLangRef.current = true;
        startRecognition('de-DE');
        return;
      }

      const errorMessages: Record<string, string> = {
        'not-allowed':
          'Mikrofon-Zugriff wurde blockiert. Bitte klicke links oben in der Browser-Adressleiste auf das Schloss/Einstellungs-Symbol und erlaube das Mikrofon.',
        'service-not-allowed':
          'Spracherkennung wurde vom Browser/System blockiert. Tipp: Nutze Win + H (Windows-Diktat) direkt im Textfeld.',
        'audio-capture':
          'Kein Mikrofon gefunden. Prüfe dein Eingabegerät in den Systemeinstellungen.',
        'no-speech':
          'Keine Sprache erkannt – bitte näher ans Mikrofon sprechen oder nochmals starten.',
        network:
          'Die Browser-Spracherkennung benötigt eine aktive Verbindung zum Google-Sprachdienst (funktioniert in Chrome/Edge). Tipp: Mit Win + H (Windows) oder der Handy-Tastatur kannst du jederzeit direkt ins Feld diktieren.',
        aborted: 'Sprachaufnahme beendet.',
      };

      setListening(false);
      setMicStatus(null);
      if (code !== 'aborted') {
        setMicError(
          errorMessages[code] ||
            `Spracherkennung fehlgeschlagen (${code || 'unbekannt'}). Tipp: Nutze Win + H direkt im Textfeld.`
        );
      }
    };

    rec.onend = () => {
      setListening(false);
      setMicStatus(null);
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch (err) {
      setListening(false);
      setMicStatus(null);
      setMicError(
        err instanceof Error
          ? `Mikrofon konnte nicht gestartet werden: ${err.message}`
          : 'Mikrofon konnte nicht gestartet werden.'
      );
    }
  };

  const toggleVoice = () => {
    setMicError(null);

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignorieren
      }
      setListening(false);
      setMicStatus(null);
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setMicError('Mikrofon benötigt HTTPS oder localhost.');
      return;
    }

    if (!speechSupported) {
      setMicError(
        'Dieser Browser unterstützt keine direkte Web-Spracherkennung (funktioniert in Chrome, Edge oder Safari). Tipp: Mit Win + H (Windows) oder dem Handy-Tastatur-Mikrofon kannst du direkt ins Textfeld diktieren.'
      );
      return;
    }

    baseTextRef.current = text.trim();
    hasRetriedLangRef.current = false;
    startRecognition('de-CH');
  };

  const geminiUrl = getGeminiDebriefUrl(state);

  const handleOpenGeminiMicroDebrief = async () => {
    const prompt = buildGeminiMicroDebriefPrompt(state, text);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(prompt);
        copied = true;
      }
    } catch {
      copied = false;
    }

    setCopiedForGemini(copied);
    if (copied) {
      onShowToast?.('Micro-Debrief kopiert – in Gemini mit Strg+V einfügen!');
    } else {
      onShowToast?.('Gemini geöffnet – füge dein Micro-Debrief dort direkt ein.');
    }
    window.open(geminiUrl, '_blank', 'noopener,noreferrer');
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
              title={
                speechSupported
                  ? 'Browser-Spracheingabe (de-CH / de-DE) starten/stoppen'
                  : 'Spracheingabe-Hinweise anzeigen'
              }
              className={`absolute right-2.5 bottom-2.5 rounded-lg p-2 transition ${
                listening
                  ? 'animate-pulse bg-red-600 text-white'
                  : speechSupported
                    ? 'bg-stone-200 text-stone-700 hover:bg-stone-300 dark:bg-slate-800 dark:text-slate-200'
                    : 'bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          </div>

          {micStatus && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-red-600" />
              <span>{micStatus}</span>
            </div>
          )}

          {micError && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
              <span>{micError}</span>
            </div>
          )}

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

        {/* Gemini Micro-Debrief Brücke */}
        <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-800/70 dark:bg-sky-950/30">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-md">
              <p className="flex items-center gap-1.5 text-xs font-bold text-sky-950 dark:text-sky-100">
                <Sparkles className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" />
                Feinplanungen mit Gemini anpassen (Micro-Debrief)
              </p>
              <p className="mt-0.5 text-[11px] text-sky-900/80 dark:text-sky-200/80">
                Der Cockpit-Debrief speichert Status, Beobachtungen & Pendenzen. Für automatische Anpassungen deiner Feinplanungen in Google Drive übergibst du das Micro-Debrief direkt an Gemini Tasks / deinen Gem.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleOpenGeminiMicroDebrief}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-800 active:scale-95"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Micro-Debrief kopieren & Gemini öffnen</span>
              </button>
              <a
                href={geminiUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-sky-900 transition hover:bg-sky-100 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200"
              >
                <span>Direkt zu Gemini</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          {copiedForGemini && (
            <p className="mt-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              Prompt mit Datum, KW und Lektionsstand kopiert – in Gemini einfach mit Strg+V einfügen!
            </p>
          )}
        </div>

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
