import type {
  CockpitState,
  PendingTask,
  PrintJob,
  SchoolWeek,
} from '../../types/cockpit';
import {
  formatSwissDateShort,
  getIsoWeekNumber,
  parseIsoDate,
  toIsoDate,
} from '../../utils/swissDate';

const PRINT_KEYWORD_REGEX =
  /(druck\w*|ausdruck\w*|nachdruck\w*|kopier\w*|kopie\w*|druckauftrag|druckstation|fotokop\w*|photokop\w*)/i;

const STOP_WORDS = new Set([
  'drucken',
  'ausdrucken',
  'nachdrucken',
  'kopieren',
  'kopie',
  'kopien',
  'blatt',
  'blatter',
  'blätter',
  'arbeitsblatt',
  'arbeitsblatter',
  'arbeitsblätter',
  'ganze',
  'klasse',
  'halbklasse',
  'noch',
  'und',
  'fur',
  'für',
  'mit',
  'von',
  'zum',
  'zur',
  'am',
  'im',
  'in',
  'die',
  'der',
  'das',
  'den',
  'dem',
  'ein',
  'eine',
  'austeilen',
  'nachreichen',
]);

function addDays(isoDate: string, days: number): string {
  const dt = parseIsoDate(isoDate);
  dt.setDate(dt.getDate() + days);
  return toIsoDate(dt);
}

/**
 * Prüft, ob eine Pendenz einen Druck- oder Kopierauftrag darstellt.
 */
export function isPrintRelatedTask(
  task: Pick<PendingTask, 'category' | 'title' | 'notes'>
): boolean {
  if (task.category === 'drucken') return true;
  return PRINT_KEYWORD_REGEX.test(task.title);
}

export interface PrintMondayWindow {
  printMonday: string;
  isToday: boolean;
  fridayDate: string;
  nextMondayDate: string;
  label: string;
  coversLabel: string;
}

/**
 * Ermittelt das aktuelle/nächste Montags-Druckfenster:
 * Montags wird jeweils für den Freitag derselben Woche sowie den darauffolgenden Montag gedruckt
 * (Freitags ist keine Zeit zum Drucken).
 */
export function getNextPrintMondayWindow(activeDate: string): PrintMondayWindow {
  const dow = parseIsoDate(activeDate).getDay(); // 0=So, 1=Mo, ...
  const isToday = dow === 1;
  const printMonday = isToday
    ? activeDate
    : addDays(activeDate, dow === 0 ? 1 : 8 - dow);

  const fridayDate = addDays(printMonday, 4);
  const nextMondayDate = addDays(printMonday, 7);

  const label = isToday
    ? `Heute · Mo, ${formatSwissDateShort(printMonday)}`
    : `Mo, ${formatSwissDateShort(printMonday)}`;
  const coversLabel = `für Fr, ${formatSwissDateShort(fridayDate)} & Mo, ${formatSwissDateShort(nextMondayDate)}`;

  return {
    printMonday,
    isToday,
    fridayDate,
    nextMondayDate,
    label,
    coversLabel,
  };
}

/**
 * Berechnet den optimalen Druck-Montag für ein Unterrichts-Einsatzdatum.
 * Einsätze am Montag müssen bereits am vorherigen Montag gedruckt werden.
 */
export function getPlannedPrintMondayForDueDate(dueDate: string): string {
  const dow = parseIsoDate(dueDate).getDay();
  if (dow === 1) {
    return addDays(dueDate, -7);
  }
  if (dow === 0) {
    return addDays(dueDate, -6);
  }
  return addDays(dueDate, -(dow - 1));
}

/**
 * Bestimmt das Ziel-Einsatzdatum eines Druckauftrags.
 */
export function resolvePrintJobTargetDate(
  job: PrintJob,
  weeks: SchoolWeek[]
): string | undefined {
  if (job.dueDate) return job.dueDate;
  const week = weeks.find((w) => w.weekNumber === job.weekNumber);
  if (!week) return undefined;
  return job.category === 'wochenblatt' ? week.startDate : week.endDate;
}

export interface PrintJobScheduleClassification {
  bucket: 'urgent' | 'next_monday' | 'later';
  targetDate?: string;
  plannedPrintMonday?: string;
  urgencyNote: string;
}

/**
 * Klassifiziert einen Druckauftrag nach Dringlichkeit im Montags-Druckrhythmus.
 */
export function classifyPrintJobSchedule(
  job: PrintJob,
  activeDate: string,
  weeks: SchoolWeek[]
): PrintJobScheduleClassification {
  const window = getNextPrintMondayWindow(activeDate);
  const targetDate = resolvePrintJobTargetDate(job, weeks);

  if (!targetDate) {
    return {
      bucket: 'next_monday',
      urgencyNote: 'Nächstes Druckfenster',
    };
  }

  const plannedPrintMonday = getPlannedPrintMondayForDueDate(targetDate);

  if (targetDate <= window.printMonday) {
    let urgencyNote: string;
    if (targetDate < activeDate) {
      urgencyNote = `Überfällig (Einsatz ${formatSwissDateShort(targetDate)})`;
    } else if (targetDate === activeDate) {
      urgencyNote = 'Heute benötigt!';
    } else if (targetDate === window.printMonday) {
      urgencyNote = `Spätestens Mo, ${formatSwissDateShort(window.printMonday)} vor Unterricht`;
    } else {
      urgencyNote = `Vor Fr, ${formatSwissDateShort(targetDate)} drucken (Freitags keine Druckzeit!)`;
    }
    return {
      bucket: 'urgent',
      targetDate,
      plannedPrintMonday,
      urgencyNote,
    };
  }

  if (targetDate <= window.nextMondayDate) {
    return {
      bucket: 'next_monday',
      targetDate,
      plannedPrintMonday,
      urgencyNote: window.isToday
        ? `Heute drucken (Mo, ${formatSwissDateShort(window.printMonday)})`
        : `Druck-Mo: ${formatSwissDateShort(window.printMonday)}`,
    };
  }

  return {
    bucket: 'later',
    targetDate,
    plannedPrintMonday,
    urgencyNote: `Druck-Mo: ${formatSwissDateShort(plannedPrintMonday)}`,
  };
}

/**
 * Erstellt aus einer Druck-Pendenz einen passenden PrintJob für den Montags-Druck-Batch.
 */
export function createPrintJobFromPendingTask(
  task: PendingTask,
  studentCount: number
): PrintJob {
  const defaultClassSize = studentCount || 21;
  const countMatch = task.title.match(
    /(\d+)\s*(?:×|x\b|exemplar|kopie|blätt|blatt|stück)/i
  );

  let copies = defaultClassSize;
  if (countMatch) {
    const parsed = Number.parseInt(countMatch[1], 10);
    if (!Number.isNaN(parsed)) {
      copies = Math.min(100, Math.max(1, parsed));
    }
  } else if (/\b(hk\s*a|hk\s*b|halbklasse)\b/i.test(task.title)) {
    copies = Math.ceil(defaultClassSize / 2);
  } else if (/\blösung/i.test(task.title)) {
    copies = 2;
  }

  let audienceLabel: string;
  if (copies === defaultClassSize) {
    audienceLabel = `${copies}× ganze Klasse`;
  } else if (copies === 11) {
    audienceLabel = '11× Halbklasse';
  } else if (copies === 2 && /lösung/i.test(task.title)) {
    audienceLabel = '2× Lösungstisch';
  } else {
    audienceLabel = `${copies}× Exemplar(e)`;
  }

  let category: PrintJob['category'] = 'arbeitsblatt';
  if (/wochenblatt/i.test(task.title)) {
    category = 'wochenblatt';
  } else if (/lernzielblatt/i.test(task.title)) {
    category = 'lernzielblatt';
  } else if (/lösung/i.test(task.title)) {
    category = 'loesung';
  } else if (
    /prüfung|lzk|lernzielkontrolle|evaluation|test|training|holschuld/i.test(
      task.title
    )
  ) {
    category = 'pruefungstraining';
  }

  return {
    id: `print-task-${task.id}`,
    title: task.title,
    copies,
    audienceLabel,
    tonerMode: 'sw_toner_spar',
    category,
    subject: task.subject,
    weekNumber: getIsoWeekNumber(task.dueDate),
    dueDate: task.dueDate,
    linkedTaskId: task.id,
    done: task.status === 'done',
    previewType: task.linkUrl ? 'external' : 'summary',
    previewUrl: task.linkUrl,
    notes: task.notes || 'Automatisch aus Pendenzen-Radar verknüpft',
  };
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/21\s*×|21x|11\s*×|11x/g, ' ')
    .replace(/[^\p{L}\p{N}@.-]+/gu, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

function titlesOverlap(a: string, b: string): boolean {
  const normA = a.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const normB = b.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (normA === normB) return true;

  const wordsA = normalizeWords(a);
  const wordsB = new Set(normalizeWords(b));
  let hits = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) hits += 1;
  }
  return hits >= 2;
}

/**
 * Verknüpft druckrelevante Pendenzen idempotent mit den Aufträgen im Druck-Batch.
 * Fehlende offene Druck-Pendenzen werden automatisch als PrintJob angelegt.
 */
export function syncPrintTasksToPrintJobs(state: CockpitState): CockpitState {
  const nextJobs = state.printJobs.map((j) => ({ ...j }));
  let changed = false;
  const studentCount = state.students.length || state.meta.studentCount || 21;

  for (const task of state.pendingTasks) {
    if (!isPrintRelatedTask(task)) continue;

    const linkedIdx = nextJobs.findIndex((j) => j.linkedTaskId === task.id);
    if (linkedIdx >= 0) {
      if (!nextJobs[linkedIdx].dueDate && task.dueDate) {
        nextJobs[linkedIdx].dueDate = task.dueDate;
        changed = true;
      }
      continue;
    }

    const matchIdx = nextJobs.findIndex(
      (j) =>
        !j.linkedTaskId &&
        (!j.subject || !task.subject || j.subject === task.subject) &&
        titlesOverlap(j.title, task.title)
    );

    if (matchIdx >= 0) {
      nextJobs[matchIdx].linkedTaskId = task.id;
      if (!nextJobs[matchIdx].dueDate && task.dueDate) {
        nextJobs[matchIdx].dueDate = task.dueDate;
      }
      changed = true;
      continue;
    }

    if (task.status !== 'done') {
      nextJobs.push(createPrintJobFromPendingTask(task, studentCount));
      changed = true;
    }
  }

  return changed ? { ...state, printJobs: nextJobs } : state;
}
