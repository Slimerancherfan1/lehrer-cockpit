import { useState } from 'react';
import { CheckCheck, Info, UserCog } from 'lucide-react';
import type { CockpitState, WeeklyCheckMark } from '../../types/cockpit';

const MARKS: Array<{
  value: Exclude<WeeklyCheckMark, null>;
  label: string;
  activeCls: string;
}> = [
  {
    value: 'OK',
    label: 'OK',
    activeCls: 'border-emerald-600 bg-emerald-600 text-white',
  },
  {
    value: '-',
    label: '– Fehlt',
    activeCls: 'border-red-600 bg-red-600 text-white',
  },
  {
    value: 'E',
    label: 'E (Entsch.)',
    activeCls: 'border-sky-600 bg-sky-600 text-white',
  },
  {
    value: 'Krank',
    label: 'Krank',
    activeCls: 'border-orange-600 bg-orange-600 text-white',
  },
];

export function FridayCheckView({
  state,
  onSetMark,
  onMarkAllOk,
  onOpenStudentEditor,
}: {
  state: CockpitState;
  onSetMark: (
    weekNumber: number,
    studentId: string,
    mark: WeeklyCheckMark
  ) => void;
  onMarkAllOk: (weekNumber: number) => void;
  onOpenStudentEditor: () => void;
}) {
  const [filterHc, setFilterHc] = useState<'ALL' | 'HK_A' | 'HK_B'>('ALL');
  const weekNum = state.meta.currentWeekNumber;
  const checks = state.weeklyChecks[weekNum] || {};

  const filteredStudents = state.students.filter(
    (s) => filterHc === 'ALL' || s.halfClass === filterHc
  );

  const countOk = state.students.filter((s) => checks[s.id] === 'OK').length;
  const countMissing = state.students.filter((s) => checks[s.id] === '-').length;
  const countExcused = state.students.filter((s) => checks[s.id] === 'E').length;
  const countSick = state.students.filter((s) => checks[s.id] === 'Krank').length;
  const countOpen =
    state.students.length - countOk - countMissing - countExcused - countSick;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            Freitags-Abhak-Modus (ab 11:00 Uhr · KW {weekNum})
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Schnelle Wochenblatt- & Hausaufgaben-Kontrolle für alle {state.students.length} SuS (Pseudonyme). Synchronisiert mit Tab «HA_und_Wochenblatt_Check».
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenStudentEditor}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <UserCog className="h-3.5 w-3.5" />
            Pseudonyme anpassen
          </button>
          <button
            type="button"
            onClick={() => onMarkAllOk(weekNum)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 active:scale-95"
          >
            <CheckCheck className="h-4 w-4" />
            Alle offenen auf «OK» setzen
          </button>
        </div>
      </div>

      {/* Zähler-Leiste */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        <div className="paper-card rounded-xl p-3 text-center">
          <div className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400">
            {countOk}
          </div>
          <div className="text-[11px] text-stone-500">OK</div>
        </div>
        <div className="paper-card rounded-xl p-3 text-center">
          <div className="font-mono text-lg font-bold text-red-700 dark:text-red-400">
            {countMissing}
          </div>
          <div className="text-[11px] text-stone-500">Fehlt (–)</div>
        </div>
        <div className="paper-card rounded-xl p-3 text-center">
          <div className="font-mono text-lg font-bold text-sky-700 dark:text-sky-400">
            {countExcused}
          </div>
          <div className="text-[11px] text-stone-500">Entschuldigt (E)</div>
        </div>
        <div className="paper-card rounded-xl p-3 text-center">
          <div className="font-mono text-lg font-bold text-orange-700 dark:text-orange-400">
            {countSick}
          </div>
          <div className="text-[11px] text-stone-500">Krank</div>
        </div>
        <div className="paper-card col-span-2 rounded-xl p-3 text-center sm:col-span-1">
          <div className="font-mono text-lg font-bold text-ink dark:text-white">
            {countOpen}
          </div>
          <div className="text-[11px] text-stone-500">Noch offen</div>
        </div>
      </div>

      {/* Halbklassen-Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(
            [
              { id: 'ALL', label: `Alle (${state.students.length} SuS)` },
              {
                id: 'HK_A',
                label: `Halbklasse A (${state.students.filter((s) => s.halfClass === 'HK_A').length})`,
              },
              {
                id: 'HK_B',
                label: `Halbklasse B (${state.students.filter((s) => s.halfClass === 'HK_B').length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterHc(f.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                filterHc === f.id
                  ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                  : 'border-stone-200 bg-white text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-stone-500 dark:text-slate-400">
          <Info className="h-3.5 w-3.5" />
          Datenschutz: Nur Initialen statt Klarnamen gespeichert.
        </span>
      </div>

      {/* 21-SuS Schnell-Liste */}
      <div className="grid gap-2.5 md:grid-cols-2">
        {filteredStudents.map((student) => {
          const currentMark = checks[student.id] || null;
          return (
            <div
              key={student.id}
              className="paper-card flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-stone-100 font-mono text-xs font-bold text-stone-700 dark:bg-slate-800 dark:text-slate-200">
                  {student.seatNumber}
                </span>
                <div>
                  <span className="font-mono text-sm font-bold text-ink dark:text-white">
                    {student.initials}
                  </span>
                  <span className="ml-2 text-[11px] text-stone-500 dark:text-slate-400">
                    {student.halfClass === 'HK_A' ? 'HK A' : 'HK B'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {MARKS.map((m) => {
                  const active = currentMark === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() =>
                        onSetMark(
                          weekNum,
                          student.id,
                          active ? null : m.value
                        )
                      }
                      className={`rounded-md border px-2 py-1.5 text-xs font-semibold transition active:scale-95 ${
                        active
                          ? m.activeCls
                          : 'border-stone-200 bg-paper text-stone-600 hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
