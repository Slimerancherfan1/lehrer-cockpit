import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  UserCheck,
  UserX,
} from 'lucide-react';
import type { CockpitState, PendingCategory, SubjectId } from '../../types/cockpit';
import { evaluateExamStoffGarantie } from '../../services/automations/automationEngine';
import { diffDays, formatSwissDate } from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

export function ExamsView({
  state,
  onToggleMilestone,
  onToggleSignature,
  onAddOrUpdateMakeup,
  onRemoveMakeup,
  onAddPendingTask,
  onShowToast,
}: {
  state: CockpitState;
  onToggleMilestone: (examId: string, step: number) => void;
  onToggleSignature: (examId: string, studentId: string) => void;
  onAddOrUpdateMakeup: (
    examId: string,
    studentId: string,
    status: 'open' | 'scheduled' | 'completed',
    scheduledDate?: string,
    note?: string
  ) => void;
  onRemoveMakeup: (examId: string, studentId: string) => void;
  onAddPendingTask: (task: {
    title: string;
    category: PendingCategory;
    dueDate: string;
    subject?: SubjectId;
    notes?: string;
  }) => void;
  onShowToast: (msg: string) => void;
}) {
  const [expandedSignatures, setExpandedSignatures] = useState<Record<string, boolean>>({
    'exam-vok1': true,
  });
  const [onlyMissingSignatures, setOnlyMissingSignatures] = useState(false);
  const [makeupSelection, setMakeupSelection] = useState<Record<string, string>>({});

  const sortedExams = [...state.exams].sort((a, b) => a.date.localeCompare(b.date));
  const activeDate = state.meta.activeDemoDate;

  const createSignatureReminder = (examId: string) => {
    const exam = state.exams.find((e) => e.id === examId);
    if (!exam) return;
    const missing = state.students
      .filter((s) => !exam.signatures[s.id])
      .map((s) => s.initials);
    if (missing.length === 0) {
      onShowToast('Alle 21 Unterschriften sind bereits zurück.');
      return;
    }
    onAddPendingTask({
      title: `Fehlende Unterschriften nachfassen (${exam.title}): ${missing.join(', ')}`,
      category: 'eltern_admin',
      dueDate: activeDate,
      subject: exam.subject,
    });
    onShowToast(`Nachfass-Pendenz für ${missing.length} fehlende Unterschrift(en) angelegt.`);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-ink dark:text-white">
          Prüfungs-Vorlauf-Radar, Nachhol-Tracker & Unterschriften
        </h1>
        <p className="text-xs text-stone-500 dark:text-slate-400">
          Alle Prüfungen, LZKs, Vokabulartests (0.5×) und Produktbeurteilungen mit 6-Schritte-Meilensteinen, Stoff-Garantie & 21-SuS-Rücklauf.
        </p>
      </div>

      <div className="space-y-4">
        {sortedExams.map((exam) => {
          const daysLeft = diffDays(activeDate, exam.date);
          const guarantee = evaluateExamStoffGarantie(exam, state.lessons);
          const sigCount = state.students.filter((s) => exam.signatures[s.id]).length;
          const isSigOpen = Boolean(expandedSignatures[exam.id]);
          const selectedStudentId =
            makeupSelection[exam.id] || state.students[0]?.id || 'S01';

          const countdownText =
            daysLeft < 0
              ? `Vor ${Math.abs(daysLeft)} Tagen`
              : daysLeft === 0
                ? 'Heute'
                : `In ${daysLeft} Tagen`;

          return (
            <article key={exam.id} className="paper-card rounded-xl p-4 sm:p-5">
              {/* Kopfzeile */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                        daysLeft >= 0 && daysLeft <= 14
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                          : daysLeft < 0
                            ? 'bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-300'
                            : 'bg-stone-100 text-stone-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {formatSwissDate(exam.date)} · KW {exam.weekNumber} · {countdownText}
                    </span>
                    <SubjectBadge subject={exam.subject} />
                    {exam.weight === 0.5 && (
                      <span className="rounded-md border border-sky-300 bg-sky-50 px-2 py-0.5 font-mono text-xs font-bold text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                        0.5× Gewichtung
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-stone-500 dark:text-slate-400">
                      {exam.durationLabel} · {exam.lp21Codes.join(', ')}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-ink dark:text-white">
                    {exam.title}
                  </h2>
                  {exam.specialCheckNote && (
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      Hinweis: {exam.specialCheckNote}
                    </p>
                  )}
                </div>

                {/* Stoff-Garantie-Ampel */}
                <div
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    guarantee.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200'
                  }`}
                >
                  {guarantee.ok ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Stoff-Garantie ✅
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4" />
                      {guarantee.pendingLessons.length} Thema/Themen noch nicht ✅
                    </>
                  )}
                </div>
              </div>

              {/* 6-Schritte-Meilensteinleiste */}
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-stone-500 dark:text-slate-400">
                  6-Schritte-Vorbereitung & Nachbereitung
                </p>
                <div className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
                  {exam.milestones.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onToggleMilestone(exam.id, m.step)}
                      className={`flex items-start gap-2 rounded-lg border p-2 text-left text-[11px] transition active:scale-95 ${
                        m.done
                          ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-stone-200 bg-paper text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                          m.done
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-stone-300 bg-white text-stone-400 dark:border-slate-600 dark:bg-slate-800'
                        }`}
                      >
                        {m.done ? <Check className="h-3 w-3" /> : m.step}
                      </span>
                      <span className="leading-tight font-medium">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Absenzen- & Nachhol-Tracker + Unterschriften-Button */}
              <div className="mt-4 grid gap-4 border-t border-stone-100 pt-4 dark:border-slate-800 lg:grid-cols-2">
                {/* Nachhol-Tracker */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink dark:text-slate-200">
                      <UserX className="h-3.5 w-3.5 text-orange-600" />
                      Absenzen- & Nachhol-Tracker
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={selectedStudentId}
                        onChange={(e) =>
                          setMakeupSelection((prev) => ({
                            ...prev,
                            [exam.id]: e.target.value,
                          }))
                        }
                        aria-label="Kind für Nachhol-Tracker wählen"
                        className="rounded border border-stone-200 bg-paper px-2 py-1 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {state.students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.initials} ({s.halfClass === 'HK_A' ? 'HK A' : 'HK B'})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onAddOrUpdateMakeup(
                            exam.id,
                            selectedStudentId,
                            'open',
                            undefined,
                            'Krank / Nachholen markiert'
                          )
                        }
                        className="inline-flex items-center gap-1 rounded bg-orange-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-700"
                      >
                        <Plus className="h-3 w-3" />
                        Krank / Nachholen
                      </button>
                    </div>
                  </div>

                  {exam.absences.length === 0 ? (
                    <p className="text-xs text-stone-500 dark:text-slate-400">
                      Keine offenen Nachholtermine für diese Prüfung.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {exam.absences.map((ab) => {
                        const student = state.students.find(
                          (s) => s.id === ab.studentId
                        );
                        return (
                          <div
                            key={ab.studentId}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                              ab.status === 'completed'
                                ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/30'
                                : 'border-orange-200 bg-orange-50/80 dark:border-orange-900 dark:bg-orange-950/35'
                            }`}
                          >
                            <div>
                              <span className="font-mono font-bold text-ink dark:text-white">
                                {student?.initials || ab.studentId}
                              </span>{' '}
                              <span className="text-stone-600 dark:text-slate-300">
                                —{' '}
                                {ab.status === 'completed'
                                  ? 'Nachgeholt ✅'
                                  : ab.scheduledDate
                                    ? `Termin: ${formatSwissDate(ab.scheduledDate)}`
                                    : 'Nachholen offen'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              {ab.status !== 'completed' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAddOrUpdateMakeup(
                                      exam.id,
                                      ab.studentId,
                                      'completed',
                                      ab.scheduledDate,
                                      ab.note
                                    )
                                  }
                                  className="rounded bg-emerald-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                                >
                                  Nachgeholt
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onRemoveMakeup(exam.id, ab.studentId)}
                                className="rounded border border-stone-200 bg-white px-2 py-1 text-[11px] text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              >
                                Entfernen
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Unterschriften-Rücklauf Zusammenfassung */}
                <div className="flex flex-col justify-between space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-bold text-ink dark:text-slate-200">
                      <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Unterschriften-Rücklauf ({sigCount} / {state.students.length} zurück)
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSignatures((prev) => ({
                          ...prev,
                          [exam.id]: !prev[exam.id],
                        }))
                      }
                      className="rounded-md border border-stone-200 bg-paper px-2.5 py-1 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {isSigOpen ? 'Liste schliessen' : '21 SuS abhaken'}
                    </button>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                      style={{
                        width: `${Math.round((sigCount / state.students.length) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* 21-SuS Unterschriften-Checkliste */}
              {isSigOpen && (
                <div className="mt-4 rounded-xl border border-stone-200 bg-paper p-3.5 dark:border-slate-700 dark:bg-slate-950">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-stone-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={onlyMissingSignatures}
                        onChange={(e) => setOnlyMissingSignatures(e.target.checked)}
                        className="h-4 w-4 accent-stone-900"
                      />
                      Nur ausstehende anzeigen ({state.students.length - sigCount})
                    </label>
                    <button
                      type="button"
                      onClick={() => createSignatureReminder(exam.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Nachfass-Pendenz erstellen
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-7">
                    {state.students
                      .filter((s) => !onlyMissingSignatures || !exam.signatures[s.id])
                      .map((s) => {
                        const signed = Boolean(exam.signatures[s.id]);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onToggleSignature(exam.id, s.id)}
                            className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-mono text-xs font-semibold transition active:scale-95 ${
                              signed
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                          >
                            <span>{s.initials}</span>
                            <span>{signed ? '✅' : '○'}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
