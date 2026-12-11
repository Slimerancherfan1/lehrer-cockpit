import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Laptop,
  Package,
  PlayCircle,
} from 'lucide-react';
import type { LessonSlot, LessonStatus } from '../../types/cockpit';
import { SubjectBadge } from '../common/SubjectBadge';

export function LessonCard({
  lesson,
  onSetStatus,
  onOpenInLiveMode,
  onOpenResourceHint,
}: {
  lesson: LessonSlot;
  onSetStatus: (lessonId: string, status: LessonStatus) => void;
  onOpenInLiveMode?: (lessonId: string) => void;
  onOpenResourceHint?: (label: string, url: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const statusButtons: Array<{
    value: LessonStatus;
    icon: string;
    label: string;
    activeCls: string;
  }> = [
    {
      value: 'done',
      icon: '✅',
      label: 'Erledigt',
      activeCls:
        'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    {
      value: 'partial',
      icon: '⏳',
      label: 'Teilweise',
      activeCls:
        'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
    {
      value: 'open',
      icon: '⭕',
      label: 'Offen',
      activeCls:
        'border-stone-300 bg-stone-100 text-stone-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200',
    },
  ];

  return (
    <article className="paper-card rounded-xl p-4 transition">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-stone-600 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5 text-stone-400" />
              {lesson.startTime}–{lesson.endTime}
            </span>
            <SubjectBadge subject={lesson.subject} halfClass={lesson.halfClass} />
            {lesson.review?.reviewed ? (
              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Durchdacht
              </span>
            ) : (
              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                Noch prüfen
              </span>
            )}
            {lesson.hkASyncedToHkB && (
              <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[11px] font-medium text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                HK A ↔ HK B synchron
              </span>
            )}
          </div>
          <h3 className="font-display text-base font-bold text-ink dark:text-white">
            {lesson.title}
          </h3>
        </div>

        {/* 3-Stufen-Status-Umschalter */}
        <div className="flex items-center gap-1" role="group" aria-label="Lektions-Status">
          {statusButtons.map((btn) => {
            const active = lesson.status === btn.value;
            return (
              <button
                key={btn.value}
                type="button"
                onClick={() => onSetStatus(lesson.id, btn.value)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition active:scale-95 ${
                  active
                    ? btn.activeCls
                    : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                <span>{btn.icon}</span>
                <span className="hidden sm:inline">{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Stufen-Differenzierung kompakt */}
      <div className="mt-3 grid gap-2 border-t border-stone-100 pt-3 text-xs dark:border-slate-800 sm:grid-cols-3">
        <div>
          <span className="font-semibold text-stone-500 dark:text-slate-400">
            ○ Basis:
          </span>{' '}
          <span className="text-stone-700 dark:text-slate-200">{lesson.basisTask}</span>
        </div>
        <div>
          <span className="font-semibold text-ink dark:text-white">● GA:</span>{' '}
          <span className="text-stone-800 dark:text-slate-100">{lesson.gaTask}</span>
        </div>
        <div>
          <span className="font-semibold text-stone-500 dark:text-slate-400">
            ★ EA:
          </span>{' '}
          <span className="text-stone-700 dark:text-slate-200">{lesson.eaTask}</span>
        </div>
      </div>

      {/* Material, Reservationen & Notizen */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-stone-600 dark:text-slate-300">
        {lesson.materials.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <Package className="h-3.5 w-3.5 text-stone-400" />
            <span>{lesson.materials.join(' · ')}</span>
          </span>
        )}
        {lesson.reservations.length > 0 && (
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-800 dark:text-amber-300">
            <Laptop className="h-3.5 w-3.5" />
            <span>{lesson.reservations.join(' · ')}</span>
          </span>
        )}
      </div>

      {lesson.notes && (
        <p className="mt-2 rounded-lg bg-paper px-3 py-1.5 text-xs text-stone-700 dark:bg-slate-800/70 dark:text-slate-300">
          {lesson.notes}
        </p>
      )}

      {/* 1-Klick-Links & 4-Takt-Toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {lesson.links.map((lnk) => {
            const isDemoHash = lnk.url.startsWith('#');
            return isDemoHash ? (
              <button
                key={lnk.id}
                type="button"
                onClick={() => onOpenResourceHint?.(lnk.label, lnk.url)}
                className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-paper px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ExternalLink className="h-3 w-3 text-stone-400" />
                {lnk.label}
              </button>
            ) : (
              <a
                key={lnk.id}
                href={lnk.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-paper px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ExternalLink className="h-3 w-3 text-stone-400" />
                {lnk.label}
              </a>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {onOpenInLiveMode && (
            <button
              type="button"
              onClick={() => onOpenInLiveMode(lesson.id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Live-Modus</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-ink dark:text-slate-400 dark:hover:text-white"
          >
            <span>4-Takt-Ablauf</span>
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 grid gap-2 rounded-lg bg-paper p-3 text-xs dark:bg-slate-900 sm:grid-cols-2">
          <div>
            <p className="font-semibold text-stone-500 dark:text-slate-400">
              1. Stille-Start (3 Min.)
            </p>
            <p className="mt-0.5 text-ink dark:text-slate-200">
              {lesson.fourTakt.stilleStart}
            </p>
          </div>
          <div>
            <p className="font-semibold text-stone-500 dark:text-slate-400">
              2. Ich-Wir-Du & 4-Punkte-Folie (8–10 Min.)
            </p>
            <p className="mt-0.5 text-ink dark:text-slate-200">
              {lesson.fourTakt.ichWirDu}
            </p>
          </div>
          <div>
            <p className="font-semibold text-stone-500 dark:text-slate-400">
              3. Selbstständiges Arbeiten (○ / ● / ★)
            </p>
            <p className="mt-0.5 text-ink dark:text-slate-200">
              {lesson.fourTakt.selbststaendig}
            </p>
          </div>
          <div>
            <p className="font-semibold text-stone-500 dark:text-slate-400">
              4. Blitz-Abschluss / Zero-Prep-Spiel (5–8 Min.)
            </p>
            <p className="mt-0.5 text-ink dark:text-slate-200">
              {lesson.fourTakt.blitzAbschluss}
            </p>
          </div>
        </div>
      )}
    </article>
  );
}
