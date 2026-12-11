import { useState } from 'react';
import { ListPlus, Plus, Trash2, Users } from 'lucide-react';
import type { Student } from '../../types/cockpit';

export function StudentRosterEditor({
  students,
  onUpdateStudent,
  onAddStudent,
  onDeleteStudent,
  onBulkUpdate,
}: {
  students: Student[];
  onUpdateStudent: (
    studentId: string,
    patch: Partial<Pick<Student, 'initials' | 'halfClass' | 'seatNumber'>>
  ) => void;
  onAddStudent: (initials: string, halfClass: 'HK_A' | 'HK_B') => void;
  onDeleteStudent: (studentId: string) => void;
  onBulkUpdate: (names: string[]) => void;
}) {
  const [newPseudonym, setNewPseudonym] = useState('');
  const [newHalfClass, setNewHalfClass] = useState<'HK_A' | 'HK_B'>('HK_A');
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState(
    students.map((s) => s.initials).join('\n')
  );

  const hkACount = students.filter((s) => s.halfClass === 'HK_A').length;
  const hkBCount = students.filter((s) => s.halfClass === 'HK_B').length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPseudonym.trim()) return;
    onAddStudent(newPseudonym.trim(), newHalfClass);
    setNewPseudonym('');
  };

  const handleBulkSave = () => {
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    onBulkUpdate(lines);
    setShowBulk(false);
  };

  return (
    <section
      id="students-editor"
      className="paper-card space-y-4 rounded-xl p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display flex items-center gap-2 text-sm font-bold text-ink dark:text-white">
            <Users className="h-4 w-4 text-amber-600" />
            Schülerinnen & Schüler · Pseudonyme ({students.length} SuS)
          </h2>
          <p className="text-xs text-stone-500 dark:text-slate-400">
            Passe hier deine Pseudonyme (z. B. Kürzel, Tiernamen oder Codenamen) und Halbklassen-Zuteilung (HK A: {hkACount} · HK B: {hkBCount}) an. Alle Ansichten (Freitags-Check, Noten, Debrief) übernehmen sie sofort.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setBulkText(students.map((s) => s.initials).join('\n'));
            setShowBulk((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:bg-stone-200/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <ListPlus className="h-3.5 w-3.5" />
          {showBulk ? 'Schnell-Import schliessen' : 'Alle Pseudonyme auf einmal einfügen'}
        </button>
      </div>

      {showBulk && (
        <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-800/60 dark:bg-amber-950/25">
          <p className="text-xs font-semibold text-amber-950 dark:text-amber-200">
            Ein Pseudonym pro Zeile einfügen (Reihenfolge = Platznummer 1 bis N):
          </p>
          <textarea
            rows={7}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'Fuchs\nLuna\nAdler\n...'}
            className="w-full rounded-lg border border-stone-200 bg-white p-2.5 font-mono text-xs text-ink dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBulk(false)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleBulkSave}
              className="rounded-lg bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
            >
              Pseudonyme übernehmen
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {students.map((student) => (
          <div
            key={student.id}
            className="flex items-center gap-2 rounded-lg border border-stone-200 bg-paper px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-stone-200 font-mono text-[11px] font-bold text-stone-700 dark:bg-slate-800 dark:text-slate-300">
              {student.seatNumber}
            </span>
            <input
              type="text"
              value={student.initials}
              onChange={(e) =>
                onUpdateStudent(student.id, { initials: e.target.value })
              }
              aria-label={`Pseudonym Platz ${student.seatNumber}`}
              className="min-w-0 flex-1 rounded border border-stone-200 bg-white px-2 py-1 text-xs font-semibold text-ink focus:border-stone-900 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              onClick={() =>
                onUpdateStudent(student.id, {
                  halfClass: student.halfClass === 'HK_A' ? 'HK_B' : 'HK_A',
                })
              }
              title="Halbklasse wechseln"
              className={`shrink-0 rounded px-2 py-1 font-mono text-[11px] font-bold transition ${
                student.halfClass === 'HK_A'
                  ? 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300'
                  : 'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-300'
              }`}
            >
              {student.halfClass === 'HK_A' ? 'HK A' : 'HK B'}
            </button>
            {students.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteStudent(student.id)}
                aria-label={`${student.initials} entfernen`}
                className="shrink-0 p-1 text-stone-400 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 dark:border-slate-800">
        <input
          type="text"
          value={newPseudonym}
          onChange={(e) => setNewPseudonym(e.target.value)}
          placeholder="Neues Pseudonym (z. B. Luchs, S22)..."
          className="min-w-[200px] flex-1 rounded-lg border border-stone-200 bg-paper px-3 py-1.5 text-xs text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <select
          value={newHalfClass}
          onChange={(e) => setNewHalfClass(e.target.value as 'HK_A' | 'HK_B')}
          aria-label="Halbklasse für neues Kind"
          className="rounded-lg border border-stone-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="HK_A">Halbklasse A</option>
          <option value="HK_B">Halbklasse B</option>
        </select>
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950"
        >
          <Plus className="h-3.5 w-3.5" />
          Kind hinzufügen
        </button>
      </form>
    </section>
  );
}
