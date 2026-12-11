import { useMemo, useState } from 'react';
import { Calculator, CloudUpload, Download } from 'lucide-react';
import type { CockpitState } from '../../types/cockpit';
import {
  buildGradesCsv,
  buildGradeScaleTable,
  calculateClassGradeStats,
  calculateSwissExactGrade,
  calculateWeightedSubjectAverages,
  getGradePredicate,
  roundToHalfGrade,
} from '../../services/grades/swissGrade';
import { SUBJECTS } from '../../data/constants';
import { formatSwissDate } from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

export function GradeCalculatorView({
  state,
  isSyncing,
  onUpdateMaxPoints,
  onSetStudentPoints,
  onExportGradesToDrive,
  onShowToast,
}: {
  state: CockpitState;
  isSyncing: boolean;
  onUpdateMaxPoints: (examId: string, maxPoints: number) => void;
  onSetStudentPoints: (
    examId: string,
    studentId: string,
    points: number | null,
    absent?: boolean
  ) => void;
  onExportGradesToDrive: (examId: string) => void;
  onShowToast: (msg: string) => void;
}) {
  const [selectedExamId, setSelectedExamId] = useState(
    state.exams[0]?.id || 'exam-vok1'
  );
  const [showScaleTable, setShowScaleTable] = useState(false);

  const exam =
    state.exams.find((e) => e.id === selectedExamId) || state.exams[0];
  const sheet = state.gradeSheets[exam.id] || {
    examId: exam.id,
    maxPoints: 20,
    entries: {},
  };

  const stats = useMemo(
    () => calculateClassGradeStats(sheet, exam.weight),
    [sheet, exam.weight]
  );

  const weightedSubjects = useMemo(
    () => calculateWeightedSubjectAverages(state.exams, state.gradeSheets),
    [state.exams, state.gradeSheets]
  );

  const scaleTable = useMemo(
    () => buildGradeScaleTable(sheet.maxPoints),
    [sheet.maxPoints]
  );

  const handleDownloadCsv = () => {
    const csv = buildGradesCsv(exam, sheet, state.students);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Noten_${exam.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast(`CSV-Export für «${exam.title}» heruntergeladen.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-xl font-bold text-ink dark:text-white">
            <Calculator className="h-5 w-5 text-amber-600" />
            Schweizer Notenrechner (1 bis 6 · Halbe Noten)
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Formel: <code className="font-mono">Note = (Erreichte Punkte / Max. Punkte) × 5 + 1</code> · Automatische <code className="font-mono">0.5×</code>-Gewichtung bei Französisch-Vokabulartests.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowScaleTable((v) => !v)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {showScaleTable ? 'Notenskala ausblenden' : 'Notenskala-Tabelle zeigen'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            CSV-Export
          </button>
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => onExportGradesToDrive(exam.id)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50 dark:bg-amber-500 dark:text-stone-950"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            In Tab «Pruefungen_und_Noten» exportieren
          </button>
        </div>
      </div>

      {/* Gewichtete Fächer-Schnitte (Überblick) */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {weightedSubjects.map((ws) => (
          <div key={ws.subject} className="paper-card rounded-xl p-3.5">
            <SubjectBadge subject={ws.subject} />
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-lg font-bold text-ink dark:text-white">
                {ws.weightedClassAvg !== null ? ws.weightedClassAvg.toFixed(2) : '—'}
              </span>
              <span className="text-xs text-stone-500 dark:text-slate-400">
                {ws.examCountWithGrades} beurteilt
              </span>
            </div>
            <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
              {ws.subject === 'franzoesisch'
                ? 'Inkl. 0.5× Vokabulartest-Gewichtung'
                : 'Gewichteter Klassenschnitt'}
            </p>
          </div>
        ))}
      </section>

      {/* Prüfungs-Auswahl & Kennzahlen */}
      <section className="paper-card space-y-4 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-500 dark:text-slate-400">
                Prüfung / Beurteilungsanlass
              </label>
              <select
                value={exam.id}
                onChange={(e) => setSelectedExamId(e.target.value)}
                aria-label="Prüfung für Notenrechner auswählen"
                className="rounded-lg border border-stone-200 bg-paper px-3 py-2 text-xs font-semibold text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {state.exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {formatSwissDate(ex.date)} · {SUBJECTS[ex.subject].shortName}: {ex.title}{' '}
                    {ex.weight === 0.5 ? '(0.5×)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-500 dark:text-slate-400">
                Max. Punkte
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={sheet.maxPoints}
                onChange={(e) =>
                  onUpdateMaxPoints(exam.id, Number(e.target.value || 1))
                }
                className="w-24 rounded-lg border border-stone-200 bg-paper px-3 py-2 font-mono text-xs font-bold text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {exam.weight === 0.5 && (
              <div className="mt-4 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 font-mono text-xs font-bold text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                0.5× Gewichtung aktiv (Vokabulartest)
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3 text-right">
            <div className="rounded-lg bg-paper px-3 py-2 dark:bg-slate-800">
              <div className="text-xs text-stone-500 dark:text-slate-400">
                Klassenschnitt
              </div>
              <div className="font-mono text-base font-bold text-ink dark:text-white">
                {stats.averageExact !== null
                  ? `Ø ${stats.averageExact.toFixed(2)} (${stats.averageRounded?.toFixed(1)})`
                  : '—'}
              </div>
            </div>
            <div className="rounded-lg bg-paper px-3 py-2 dark:bg-slate-800">
              <div className="text-xs text-stone-500 dark:text-slate-400">
                Genügend (≥ 4.0)
              </div>
              <div className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400">
                {stats.passingCount} / {stats.gradedCount}
              </div>
            </div>
          </div>
        </div>

        {/* Optionale Notenskala-Tabelle */}
        {showScaleTable && (
          <div className="max-h-56 overflow-auto rounded-lg border border-stone-200 dark:border-slate-700">
            <table className="w-full text-left text-xs">
              <thead className="bg-paper font-bold text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2">Punkte</th>
                  <th className="px-3 py-2">Erreicht %</th>
                  <th className="px-3 py-2">Exakte Note</th>
                  <th className="px-3 py-2">Gerundet (0.5)</th>
                  <th className="px-3 py-2">Prädikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                {scaleTable.map((row) => (
                  <tr key={row.points}>
                    <td className="px-3 py-1.5 font-mono font-bold">{row.points}</td>
                    <td className="px-3 py-1.5 font-mono">{row.percent}%</td>
                    <td className="px-3 py-1.5 font-mono">{row.exactGrade.toFixed(2)}</td>
                    <td
                      className={`px-3 py-1.5 font-mono font-bold ${
                        row.roundedGrade >= 4 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600'
                      }`}
                    >
                      {row.roundedGrade.toFixed(1)}
                    </td>
                    <td className="px-3 py-1.5">{row.predicate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 21-SuS Punkteliste */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-200 text-stone-500 dark:border-slate-700 dark:text-slate-400">
              <tr>
                <th className="py-2 pr-3">Nr.</th>
                <th className="py-2 pr-3">SuS</th>
                <th className="py-2 pr-3">Punkte (max. {sheet.maxPoints})</th>
                <th className="py-2 pr-3">Abwesend</th>
                <th className="py-2 pr-3">Exakt</th>
                <th className="py-2 pr-3">Note (0.5)</th>
                <th className="py-2">Prädikat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
              {state.students.map((s) => {
                const entry = sheet.entries[s.id] || {
                  studentId: s.id,
                  achievedPoints: null,
                };
                const isAbsent = Boolean(entry.absent);
                const valid =
                  entry.achievedPoints !== null &&
                  entry.achievedPoints !== undefined &&
                  !isAbsent;
                const exact = valid
                  ? calculateSwissExactGrade(entry.achievedPoints!, sheet.maxPoints)
                  : null;
                const rounded = exact !== null ? roundToHalfGrade(exact) : null;
                return (
                  <tr key={s.id}>
                    <td className="py-2 pr-3 font-mono text-stone-500">
                      {s.seatNumber}
                    </td>
                    <td className="py-2 pr-3 font-mono font-bold text-ink dark:text-white">
                      {s.initials}
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={sheet.maxPoints}
                        disabled={isAbsent}
                        value={
                          entry.achievedPoints === null || isAbsent
                            ? ''
                            : entry.achievedPoints
                        }
                        onChange={(e) => {
                          const raw = e.target.value;
                          onSetStudentPoints(
                            exam.id,
                            s.id,
                            raw === '' ? null : Number(raw),
                            false
                          );
                        }}
                        placeholder="—"
                        className="w-20 rounded border border-stone-200 bg-paper px-2 py-1 font-mono text-xs text-ink disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input
                        type="checkbox"
                        checked={isAbsent}
                        onChange={(e) =>
                          onSetStudentPoints(
                            exam.id,
                            s.id,
                            entry.achievedPoints,
                            e.target.checked
                          )
                        }
                        aria-label={`${s.initials} abwesend`}
                        className="h-4 w-4 accent-orange-600"
                      />
                    </td>
                    <td className="py-2 pr-3 font-mono text-stone-600 dark:text-slate-300">
                      {exact !== null ? exact.toFixed(2) : '—'}
                    </td>
                    <td
                      className={`py-2 pr-3 font-mono font-bold ${
                        rounded === null
                          ? 'text-stone-400'
                          : rounded >= 4
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {rounded !== null ? rounded.toFixed(1) : '—'}
                    </td>
                    <td className="py-2 text-stone-600 dark:text-slate-300">
                      {isAbsent
                        ? 'Abwesend / Nachholen'
                        : rounded !== null
                          ? getGradePredicate(rounded)
                          : 'Offen'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
