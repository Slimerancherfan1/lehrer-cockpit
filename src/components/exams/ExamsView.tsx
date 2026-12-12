import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Plus,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { SUBJECT_LIST } from '../../data/constants';
import type {
  CockpitState,
  ExamItem,
  PendingCategory,
  SubjectId,
} from '../../types/cockpit';
import { evaluateExamStoffGarantie } from '../../services/automations/automationEngine';
import {
  buildSabinaExamAndTopicMessage,
  evaluateTeachingReadiness,
} from '../../services/planning/readinessEngine';
import { diffDays, formatSwissDate, getIsoWeekNumber } from '../../utils/swissDate';
import { SubjectBadge } from '../common/SubjectBadge';

export function ExamsView({
  state,
  onToggleMilestone,
  onToggleSignature,
  onAddOrUpdateMakeup,
  onRemoveMakeup,
  onAddPendingTask,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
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
  onAddExam?: (
    exam: Omit<ExamItem, 'id' | 'milestones' | 'absences' | 'signatures'>
  ) => void;
  onUpdateExam?: (
    examId: string,
    patch: Partial<
      Pick<
        ExamItem,
        | 'title'
        | 'date'
        | 'weekNumber'
        | 'subject'
        | 'kind'
        | 'weight'
        | 'durationLabel'
        | 'specialCheckNote'
        | 'dateStatus'
        | 'reportedToPartner'
      >
    >
  ) => void;
  onDeleteExam?: (examId: string) => void;
  onShowToast: (msg: string) => void;
}) {
  const [expandedSignatures, setExpandedSignatures] = useState<Record<string, boolean>>({
    'exam-vok1': true,
  });
  const [onlyMissingSignatures, setOnlyMissingSignatures] = useState(false);
  const [makeupSelection, setMakeupSelection] = useState<Record<string, string>>({});

  // Neue Prüfung anlegen
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState<SubjectId>('deutsch');
  const [newKind, setNewKind] = useState<ExamItem['kind']>('lzk');
  const [newWeight, setNewWeight] = useState<0.5 | 1.0>(1.0);
  const [newDate, setNewDate] = useState(state.meta.activeDemoDate);
  const [newDateStatus, setNewDateStatus] = useState<'confirmed' | 'tentative'>('tentative');
  const [newNote, setNewNote] = useState('');

  const readiness = useMemo(() => evaluateTeachingReadiness(state), [state]);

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

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !onAddExam) return;
    onAddExam({
      title: newTitle.trim(),
      subject: newSubject,
      date: newDate,
      weekNumber: getIsoWeekNumber(newDate),
      kind: newKind,
      weight: newWeight,
      lp21Codes: [],
      durationLabel: newKind === 'vokabulartest' ? '15 Min.' : '30 Min.',
      requiredLessonIds: [],
      specialCheckNote: newNote.trim() || undefined,
      dateStatus: newDateStatus,
      reportedToPartner: false,
    });
    setNewTitle('');
    setNewNote('');
    setShowNewForm(false);
  };

  const handleCopySabinaOverview = async () => {
    const msg = buildSabinaExamAndTopicMessage(state);
    try {
      await navigator.clipboard.writeText(msg);
      onShowToast(
        `Prüfungs- & Themen-Übersicht für ${state.meta.teacherPartner} kopiert!`
      );
    } catch {
      onShowToast('Übersicht bereit — bitte im Sabina-Hub prüfen.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            Prüfungs-Vorlauf-Radar, Termin-Klarheit &amp; Unterschriften
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Alle 4 Fächer im Blick: Termine auf «Definitiv» setzen, an {state.meta.teacherPartner} melden &amp; 6-Schritte-Meilensteine verfolgen.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopySabinaOverview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
          >
            <Copy className="h-3.5 w-3.5" />
            Übersicht für Sabina kopieren
          </button>
          {onAddExam && (
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              <Plus className="h-3.5 w-3.5" />
              Neue Prüfung planen
            </button>
          )}
        </div>
      </div>

      {/* 4-Fach Prüfungs-Ampel */}
      <section className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {SUBJECT_LIST.map((subj) => {
          const cov = readiness.examReadiness.subjectCoverage[subj.id];
          const cls =
            cov.status === 'ok'
              ? 'border-emerald-200 bg-emerald-50/75 dark:border-emerald-800/60 dark:bg-emerald-950/25'
              : cov.status === 'tentative'
                ? 'border-amber-300 bg-amber-50/80 dark:border-amber-800/60 dark:bg-amber-950/30'
                : 'border-red-300 bg-red-50/80 dark:border-red-800/60 dark:bg-red-950/30';
          return (
            <div key={subj.id} className={`rounded-xl border p-3 text-xs ${cls}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-ink dark:text-white">{subj.name}</span>
                <span>
                  {cov.status === 'ok'
                    ? '✅ Klar'
                    : cov.status === 'tentative'
                      ? '🟠 Ungefähr'
                      : '🔴 Offen'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-stone-700 dark:text-slate-300">
                {cov.upcomingCount === 0
                  ? 'Noch kein kommender Test festgelegt.'
                  : `${cov.confirmedCount} definitiv · ${cov.tentativeCount} ungefähr`}
              </p>
              {cov.unreportedCount > 0 && (
                <p className="mt-0.5 text-[11px] font-semibold text-sky-800 dark:text-sky-300">
                  {cov.unreportedCount}× noch an Sabina melden
                </p>
              )}
            </div>
          );
        })}
      </section>

      {/* Formular: Neue Prüfung planen */}
      {showNewForm && onAddExam && (
        <form
          onSubmit={handleCreateExam}
          className="paper-card space-y-3 rounded-xl border border-stone-300 p-4 text-xs dark:border-slate-700"
        >
          <p className="font-display text-sm font-bold text-ink dark:text-white">
            Neuen Test / LZK / Produktbeurteilung festlegen
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                Titel / Thema der Prüfung
              </label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="z. B. Deutsch · Wortarten-LZK 2 oder NMG · Stoffe-Check"
                className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                Fach
              </label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value as SubjectId)}
                className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {SUBJECT_LIST.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                Datum
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                Termin-Status
              </label>
              <select
                value={newDateStatus}
                onChange={(e) =>
                  setNewDateStatus(e.target.value as 'confirmed' | 'tentative')
                }
                className="w-full rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="tentative">Ungefähr (noch prüfen)</option>
                <option value="confirmed">Definitiv ✅</option>
              </select>
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                  Art
                </label>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as ExamItem['kind'])}
                  className="w-full rounded-lg border border-stone-200 bg-paper px-2 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="lzk">LZK</option>
                  <option value="vokabulartest">Vokabulartest</option>
                  <option value="evaluation">Evaluation</option>
                  <option value="produkt">Produkt / Projekt</option>
                </select>
              </div>
              <div className="w-24">
                <label className="mb-1 block font-semibold text-stone-600 dark:text-slate-300">
                  Gewicht
                </label>
                <select
                  value={newWeight}
                  onChange={(e) => setNewWeight(Number(e.target.value) as 0.5 | 1.0)}
                  className="w-full rounded-lg border border-stone-200 bg-paper px-2 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value={1.0}>1.0×</option>
                  <option value={0.5}>0.5×</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Hinweis (z. B. Lernzielblatt-Themen, Material, Spezialcheck...)"
                className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-semibold text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={!newTitle.trim()}
              className="rounded-lg bg-stone-900 px-3.5 py-1.5 font-semibold text-white disabled:opacity-40 dark:bg-amber-500 dark:text-stone-950"
            >
              Prüfung speichern
            </button>
          </div>
        </form>
      )}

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
                  {onUpdateExam && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="date"
                        aria-label={`Datum für ${exam.title}`}
                        value={exam.date}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          onUpdateExam(exam.id, {
                            date: e.target.value,
                            weekNumber: getIsoWeekNumber(e.target.value),
                          });
                        }}
                        className="rounded border border-stone-200 bg-paper px-2 py-0.5 font-mono text-[11px] text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateExam(exam.id, {
                            dateStatus:
                              exam.dateStatus === 'tentative' ||
                              exam.dateStatus === 'unscheduled'
                                ? 'confirmed'
                                : 'tentative',
                          })
                        }
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                          exam.dateStatus === 'tentative' ||
                          exam.dateStatus === 'unscheduled'
                            ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                            : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        }`}
                      >
                        {exam.dateStatus === 'tentative' ||
                        exam.dateStatus === 'unscheduled'
                          ? '🟠 Datum ungefähr — auf Definitiv setzen'
                          : '✅ Datum definitiv'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateExam(exam.id, {
                            reportedToPartner: exam.reportedToPartner === false,
                          })
                        }
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition ${
                          exam.reportedToPartner === false
                            ? 'border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                            : 'border-stone-200 bg-paper text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {exam.reportedToPartner === false
                          ? `📩 Noch an ${state.meta.teacherPartner.split(' ')[0]} melden`
                          : `✅ An ${state.meta.teacherPartner.split(' ')[0]} gemeldet`}
                      </button>
                      {onDeleteExam && exam.id.startsWith('exam-17') && (
                        <button
                          type="button"
                          onClick={() => onDeleteExam(exam.id)}
                          aria-label="Prüfung löschen"
                          className="rounded p-1 text-stone-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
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
