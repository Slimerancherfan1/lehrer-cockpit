import { useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  MessageSquare,
  Plus,
  Trash2,
  UserCog,
  Users,
} from 'lucide-react';
import {
  BIEL_SCHOOL_HOLIDAYS_2026_27,
  COMMUNICATION_TEMPLATES,
  FOUR_PILLAR_HA_GUIDE,
} from '../../data/classroomBanks';
import type { CockpitState, ParentTalkStatus } from '../../types/cockpit';
import { formatSwissDate } from '../../utils/swissDate';

export function PartnerHaHubView({
  state,
  onToggleHandover,
  onAddHandover,
  onDeleteHandover,
  onUpdateParentTalk,
  onOpenSubstitution,
  onOpenStudentEditor,
  onShowToast,
}: {
  state: CockpitState;
  onToggleHandover: (id: string) => void;
  onAddHandover: (title: string, dueDate: string, note?: string) => void;
  onDeleteHandover: (id: string) => void;
  onUpdateParentTalk: (
    studentId: string,
    patch: { status?: ParentTalkStatus; sentences?: string }
  ) => void;
  onOpenSubstitution: () => void;
  onOpenStudentEditor: () => void;
  onShowToast: (msg: string) => void;
}) {
  const [newHandoverTitle, setNewHandoverTitle] = useState('');
  const [newHandoverDate, setNewHandoverDate] = useState(state.meta.activeDemoDate);
  const [talkFilter, setTalkFilter] = useState<'ALL' | 'open' | 'draft' | 'done'>('ALL');
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    COMMUNICATION_TEMPLATES[0].id
  );

  const talkList = state.students.map((s) => ({
    student: s,
    entry: state.parentTalks[s.id] || {
      studentId: s.id,
      status: 'open' as const,
      sentences: '',
    },
  }));

  const doneTalks = talkList.filter((t) => t.entry.status === 'done').length;
  const draftTalks = talkList.filter((t) => t.entry.status === 'draft').length;
  const talkPct = Math.round((doneTalks / state.students.length) * 100);

  const filteredTalks = talkList.filter(
    (t) => talkFilter === 'ALL' || t.entry.status === talkFilter
  );

  const activeTemplate =
    COMMUNICATION_TEMPLATES.find((t) => t.id === selectedTemplateId) ||
    COMMUNICATION_TEMPLATES[0];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHandoverTitle.trim()) return;
    onAddHandover(newHandoverTitle.trim(), newHandoverDate);
    setNewHandoverTitle('');
  };

  const copyTemplate = async () => {
    const full = `Betreff: ${activeTemplate.subjectLine}\n\n${activeTemplate.body}`;
    try {
      await navigator.clipboard.writeText(full);
      onShowToast(`Vorlage «${activeTemplate.title}» kopiert.`);
    } catch {
      onShowToast('Vorlage zum Kopieren markieren.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-ink dark:text-white">
            Stellenpartnerin- & Eltern-Hub + 4-Säulen-HA
          </h1>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Übergaben an Sabina Bajic (Mi/Do), 3-Sätze-Elterngespräche ({doneTalks} / {state.students.length} SuS), Kommunikationsvorlagen & Bieler Ferienplan.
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
            onClick={onOpenSubstitution}
            className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
          >
            Stellvertretungs-Briefing generieren
          </button>
        </div>
      </div>

      {/* Zeile 1: Übergaben an Sabina & Kommunikationsvorlagen */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Übergaben an Sabina Bajic */}
        <section className="paper-card space-y-3 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
              <Users className="h-4 w-4 text-sky-600" />
              Offene Übergaben an Sabina Bajic (Mi/Do)
            </h2>
            <span className="font-mono text-xs text-stone-500">
              {state.sabinaHandovers.filter((h) => !h.done).length} offen
            </span>
          </div>

          <div className="space-y-2">
            {state.sabinaHandovers.map((h) => (
              <div
                key={h.id}
                className="flex items-start justify-between gap-2.5 rounded-lg border border-stone-200 bg-paper p-3 dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleHandover(h.id)}
                    aria-label="Übergabe abhaken"
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                      h.done
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-stone-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                    }`}
                  >
                    {h.done && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        h.done
                          ? 'text-stone-400 line-through'
                          : 'text-ink dark:text-white'
                      }`}
                    >
                      {h.title}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-stone-500">
                      Bis {formatSwissDate(h.dueDate)}
                      {h.note ? ` · ${h.note}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteHandover(h.id)}
                  aria-label="Übergabe löschen"
                  className="p-1 text-stone-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAdd} className="flex flex-wrap gap-2 pt-1">
            <input
              type="text"
              value={newHandoverTitle}
              onChange={(e) => setNewHandoverTitle(e.target.value)}
              placeholder="Neue Übergabe an Sabina..."
              className="min-w-[180px] flex-1 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="date"
              value={newHandoverDate}
              onChange={(e) => setNewHandoverDate(e.target.value)}
              className="rounded-lg border border-stone-200 bg-paper px-2 py-1.5 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-stone-950"
            >
              <Plus className="h-3.5 w-3.5" />
              Dazu
            </button>
          </form>
        </section>

        {/* Kommunikationsvorlagen */}
        <section className="paper-card space-y-3 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
              <MessageSquare className="h-4 w-4 text-amber-600" />
              Kommunikationsvorlagen (Klapp / E-Mail)
            </h2>
            <button
              type="button"
              onClick={copyTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              <Copy className="h-3.5 w-3.5" />
              Text kopieren
            </button>
          </div>

          <select
            value={selectedTemplateId}
            onChange={(e) => setSelectedTemplateId(e.target.value)}
            aria-label="Kommunikationsvorlage wählen"
            className="w-full rounded-lg border border-stone-200 bg-paper px-3 py-2 text-xs font-semibold text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {COMMUNICATION_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.audience})
              </option>
            ))}
          </select>

          <div className="rounded-lg border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-950">
            <p className="font-bold text-ink dark:text-white">
              Betreff: {activeTemplate.subjectLine}
            </p>
            <pre className="mt-2 whitespace-pre-wrap font-sans leading-relaxed text-stone-700 dark:text-slate-300">
              {activeTemplate.body}
            </pre>
          </div>
        </section>
      </div>

      {/* Zeile 2: Elterngesprächs-Fortschritt (X / 21 SuS erledigt) */}
      <section className="paper-card space-y-4 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-ink dark:text-white">
              Elterngesprächs-Rückmeldungen (3 Sätze pro Kind · Intern)
            </h2>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              {doneTalks} / {state.students.length} SuS erledigt · {draftTalks} im Entwurf · {state.students.length - doneTalks - draftTalks} offen
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-36">
              <div className="mb-1 text-right font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                {doneTalks} / {state.students.length} ({talkPct}%)
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${talkPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: `Alle (${state.students.length})` },
              { id: 'done', label: `Erledigt (${doneTalks})` },
              { id: 'draft', label: `Entwurf (${draftTalks})` },
              { id: 'open', label: `Offen (${state.students.length - doneTalks - draftTalks})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTalkFilter(f.id)}
              className={`rounded-lg border px-3 py-1 text-xs font-medium ${
                talkFilter === f.id
                  ? 'border-stone-900 bg-stone-900 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                  : 'border-stone-200 bg-paper text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredTalks.map(({ student, entry }) => (
            <div
              key={student.id}
              className="rounded-lg border border-stone-200 bg-paper p-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-ink dark:text-white">
                  {student.seatNumber}. {student.initials}{' '}
                  <span className="text-xs font-normal text-stone-500">
                    ({student.halfClass === 'HK_A' ? 'HK A' : 'HK B'})
                  </span>
                </span>
                <div className="flex gap-1">
                  {(['done', 'draft', 'open'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateParentTalk(student.id, { status: st })}
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        entry.status === st
                          ? st === 'done'
                            ? 'bg-emerald-700 text-white'
                            : st === 'draft'
                              ? 'bg-amber-600 text-white'
                              : 'bg-stone-700 text-white'
                          : 'border border-stone-200 bg-white text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {st === 'done' ? 'Erledigt' : st === 'draft' ? 'Entwurf' : 'Offen'}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                value={entry.sentences}
                onChange={(e) =>
                  onUpdateParentTalk(student.id, { sentences: e.target.value })
                }
                placeholder="3 kurze Sätze (inkl. Französisch)..."
                className="w-full rounded border border-stone-200 bg-white p-2 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Zeile 3: 4-Säulen-HA-Übersicht & Bieler Schulferien / Spezialtage */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="paper-card space-y-3 rounded-xl p-4">
          <h2 className="font-display text-sm font-bold text-ink dark:text-white">
            4-Säulen-Hausaufgaben (10–15 Min. Prinzip)
          </h2>
          <div className="space-y-2">
            {FOUR_PILLAR_HA_GUIDE.map((g) => (
              <div
                key={g.pillar}
                className="rounded-lg border border-stone-200 bg-paper p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <p className="font-bold text-ink dark:text-white">{g.pillar}</p>
                <p className="mt-0.5 text-stone-600 dark:text-slate-300">{g.desc}</p>
              </div>
            ))}
          </div>
          <div className="border-t border-stone-100 pt-2 dark:border-slate-800">
            <p className="mb-1.5 text-xs font-bold text-stone-500 dark:text-slate-400">
              Wochen-HA-Planung (inkl. Prüfungs-Entlastung):
            </p>
            {state.weeks
              .filter((w) => w.weekNumber >= 47)
              .map((w) => (
                <div
                  key={w.weekNumber}
                  className="mb-1.5 flex items-start justify-between gap-2 text-xs"
                >
                  <span className="font-mono font-bold text-ink dark:text-white">
                    KW {w.weekNumber}
                  </span>
                  <span className="flex-1 text-stone-700 dark:text-slate-300">
                    {w.haFocus}
                  </span>
                  {w.specialNote && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/70 dark:text-amber-200">
                      Entlastung / Spezial
                    </span>
                  )}
                </div>
              ))}
          </div>
        </div>

        <div className="paper-card space-y-3 rounded-xl p-4">
          <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
            <Calendar className="h-4 w-4 text-emerald-600" />
            Bieler Schulferien, Entlastungs- & Spezialtage 2026/27
          </h2>
          <div className="space-y-2">
            {BIEL_SCHOOL_HOLIDAYS_2026_27.map((h) => (
              <div
                key={h.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-stone-200 bg-paper p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <div>
                  <span
                    className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${
                      h.kind === 'ferien'
                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                        : h.kind === 'entlastung'
                          ? 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                    }`}
                  >
                    {h.kind === 'ferien'
                      ? 'Ferien'
                      : h.kind === 'entlastung'
                        ? 'Entlastung'
                        : 'Spezialtag'}
                  </span>
                  <strong className="text-ink dark:text-white">{h.title}</strong>
                  <p className="mt-0.5 text-stone-500 dark:text-slate-400">
                    {h.haEffect}
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-stone-600 dark:text-slate-300">
                  {h.dateRange}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
