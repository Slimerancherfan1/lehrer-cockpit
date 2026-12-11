import type {
  CockpitState,
  HalfClass,
  LessonSlot,
  LessonStatus,
  PendingCategory,
  Student,
  SubjectId,
} from '../../types/cockpit';
import { SUBJECTS } from '../../data/constants';

export interface ParsedStatusUpdate {
  id: string;
  subject: SubjectId;
  lessonId: string;
  lessonTitle: string;
  scope: 'ALL' | 'BASIS' | 'GA' | 'EA';
  halfClass?: HalfClass;
  newStatus: LessonStatus;
  rawClause: string;
  selected: boolean;
}

export interface ParsedObservation {
  id: string;
  studentId: string;
  studentInitials: string;
  subject?: SubjectId;
  text: string;
  isAbsenceHint: boolean;
  rawClause: string;
  selected: boolean;
}

export interface ParsedNewTask {
  id: string;
  title: string;
  category: PendingCategory;
  subject?: SubjectId;
  dueDate: string;
  rawClause: string;
  selected: boolean;
}

export interface ParsedDebriefResult {
  rawText: string;
  statusUpdates: ParsedStatusUpdate[];
  observations: ParsedObservation[];
  newTasks: ParsedNewTask[];
  unmatchedClauses: string[];
}

function splitIntoClauses(input: string): string[] {
  // Schützt Initialen wie "L.M." oder "A.B." sowie Abkürzungen wie "S." oder "Nr."
  const protectedText = input
    .replace(/\b([A-ZÄÖÜ])\.([A-ZÄÖÜ])\./g, '$1§DOT§$2§DOT§')
    .replace(/\b([A-ZÄÖÜ])\./g, '$1§DOT§');

  const rawParts = protectedText
    .split(/[\n,;]+|\.(?=\s|$)/g)
    .map((p) => p.replace(/§DOT§/g, '.').trim())
    .filter((p) => p.length > 0);

  // Trennt auch " und " falls zwei klar getrennte Aufgaben oder Beobachtungen im selben Satz stehen
  const finalClauses: string[] = [];
  for (const part of rawParts) {
    const undSplit = part.split(/\s+und\s+(?=(?:bei\s+|für\s+|in\s+|deutsch|franz|nmg|m&i|mi|\d+\s|noch\s))/i);
    for (const sub of undSplit) {
      const cleaned = sub.trim();
      if (cleaned) finalClauses.push(cleaned);
    }
  }
  return finalClauses;
}

function detectSubject(clause: string): SubjectId | undefined {
  const lower = clause.toLowerCase();
  if (/\b(franz|französisch|franzoesisch|mille\s*feuilles|mf\s*5|meuh|vokabular)\b/i.test(lower)) {
    return 'franzoesisch';
  }
  if (/\b(deutsch|sprachstarken|grammatik|rechtschreibung|nomen|verb|adjektiv|lzk\s*1)\b/i.test(lower)) {
    return 'deutsch';
  }
  if (/\b(nmg|ethik|natech|poster|schule|stoffe)\b/i.test(lower)) {
    return 'nmg';
  }
  if (/\b(m\s*&\s*i|m&i|medien|informatik|inform@21|typingclub|ipad|ipads|steckbrief|helles\s*köpfchen)\b/i.test(lower)) {
    return 'mi';
  }
  return undefined;
}

function detectHalfClass(clause: string): HalfClass | undefined {
  if (/\b(hk\s*a|halbklasse\s*a)\b/i.test(clause)) return 'HK_A';
  if (/\b(hk\s*b|halbklasse\s*b)\b/i.test(clause)) return 'HK_B';
  return undefined;
}

function detectScope(clause: string): 'ALL' | 'BASIS' | 'GA' | 'EA' {
  if (/\bga\b|grundanspruch/i.test(clause)) return 'GA';
  if (/\bea\b|erweitert/i.test(clause)) return 'EA';
  if (/\bbasis\b/i.test(clause)) return 'BASIS';
  return 'ALL';
}

function detectStatus(clause: string): LessonStatus | undefined {
  const lower = clause.toLowerCase();
  if (/\b(ausgefallen|entfallen|nicht\s+geschafft|verschoben|offen\s+geblieben|nicht\s+gemacht)\b/i.test(lower)) {
    return 'open';
  }
  if (
    /\b(nur\s+halb|halb|teilweise|begonnen|angefangen|nicht\s+ganz|zur\s+hälfte|knapp|noch\s+rest)\b/i.test(
      lower
    )
  ) {
    return 'partial';
  }
  if (/\b(fertig|erledigt|abgeschlossen|geschafft|komplett|durchgeführt|beendet|gut\s+geklappt|gemacht)\b/i.test(lower)) {
    return 'done';
  }
  return undefined;
}

function detectPendingCategory(clause: string): PendingCategory | undefined {
  const lower = clause.toLowerCase();
  if (/\b(drucken|nachdrucken|ausdrucken|kopieren|kopien|blätter|blatt|arbeitsblätter|arbeitsblatt)\b/i.test(lower)) {
    return 'drucken';
  }
  if (/\b(sabina|stellenpartnerin|weiterleiten|übergeben|mitteilen)\b/i.test(lower)) {
    return 'sabina';
  }
  if (/\b(korrigieren|korrektur|durchsehen|bewerten|eintragen)\b/i.test(lower)) {
    return 'korrigieren';
  }
  if (/\b(reservieren|ipad|ipads|laptop|laptops|material|besorgen|kaufen|beorgen|aufladen)\b/i.test(lower)) {
    return 'material';
  }
  if (/\b(eltern|mail|anrufen|elterngespräch|unterschrift)\b/i.test(lower)) {
    return 'eltern_admin';
  }
  return undefined;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findStudentInClause(clause: string, students: Student[]): Student | undefined {
  // 1. Exakter Pseudonym-Treffer (z. B. "Fuchs", "Luna", "Kind 04", "L.M.")
  const sortedByLen = [...students].sort(
    (a, b) => b.initials.trim().length - a.initials.trim().length
  );
  for (const s of sortedByLen) {
    const pseudonym = s.initials.trim();
    if (pseudonym.length < 2) continue;
    const escaped = escapeRegex(pseudonym);
    const directRegex = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'iu');
    if (directRegex.test(clause)) {
      return s;
    }
  }

  // 2. Direkter Treffer für 2-Buchstaben-Initialen mit Punkten/Abstand (z. B. L.M. oder L. M.)
  for (const s of students) {
    const cleanInit = s.initials.replace(/\s+/g, '');
    const letters = cleanInit.replace(/\./g, '');
    if (letters.length === 2 && /^[A-ZÄÖÜ]{2}$/i.test(letters)) {
      const spacedRegex = new RegExp(
        `\\b${escapeRegex(letters[0])}\\.\\s*${escapeRegex(letters[1])}\\.?`,
        'i'
      );
      if (spacedRegex.test(clause)) {
        return s;
      }
    }
  }

  // 3. Treffer nach "bei XX" / "für XX" ohne Punkte (z. B. "bei LM")
  const matchNoDots = clause.match(/\b(?:bei|für|von)\s+([A-ZÄÖÜ]{2})\b/i);
  if (matchNoDots) {
    const pair = matchNoDots[1].toUpperCase();
    const found = students.find(
      (s) => s.initials.replace(/\./g, '').toUpperCase() === pair
    );
    if (found) return found;
  }

  return undefined;
}

function findBestTargetLesson(
  state: CockpitState,
  subject: SubjectId,
  halfClass?: HalfClass
): LessonSlot | undefined {
  const weekLessons = state.lessons.filter(
    (l) => l.weekNumber === state.meta.currentWeekNumber && l.subject === subject
  );
  const candidates = weekLessons.length > 0
    ? weekLessons
    : state.lessons.filter((l) => l.subject === subject);

  if (candidates.length === 0) return undefined;

  if (halfClass && halfClass !== 'ALL') {
    const hcMatch = candidates.find((l) => l.halfClass === halfClass);
    if (hcMatch) return hcMatch;
  }

  // Bevorzuge Lektion am oder vor dem aktuellen Demo-Datum bzw. erste noch offene Lektion
  const openOrPartial = candidates.find((l) => l.status !== 'done');
  return openOrPartial || candidates[candidates.length - 1];
}

function cleanObservationText(clause: string, student: Student): string {
  const pseudonym = student.initials.trim();
  const letters = pseudonym.replace(/[.\s]/g, '');
  let cleaned = clause;

  if (pseudonym.length >= 2) {
    const pseudoPattern = new RegExp(
      `(?:bei|für|von)?\\s*${escapeRegex(pseudonym)}\\s*`,
      'gi'
    );
    cleaned = cleaned.replace(pseudoPattern, '');
  }

  if (letters.length === 2 && /^[A-ZÄÖÜ]{2}$/i.test(letters)) {
    const initPattern = new RegExp(
      `(?:bei|für|von)?\\s*\\b${escapeRegex(letters[0])}\\.?\\s*${escapeRegex(letters[1])}\\.?\\s*`,
      'gi'
    );
    cleaned = cleaned.replace(initPattern, '');
  }

  cleaned = cleaned
    .replace(/\b(notieren|aufschreiben|vermerken|festhalten|ins\s+sheet)\b/gi, '')
    .replace(/^[:\-\s]+|[:\-\s]+$/g, '')
    .trim();

  if (!cleaned) {
    cleaned = clause.trim();
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function capitalizeFirst(str: string): string {
  const s = str.trim();
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function parseDebriefInput(rawText: string, state: CockpitState): ParsedDebriefResult {
  const clauses = splitIntoClauses(rawText);
  const statusUpdates: ParsedStatusUpdate[] = [];
  const observations: ParsedObservation[] = [];
  const newTasks: ParsedNewTask[] = [];
  const unmatchedClauses: string[] = [];

  let activeSubject: SubjectId | undefined;
  let idx = 0;

  for (const clause of clauses) {
    idx += 1;
    const detectedSubject = detectSubject(clause);
    if (detectedSubject) {
      activeSubject = detectedSubject;
    }

    const halfClass = detectHalfClass(clause);
    const pendingCategory = detectPendingCategory(clause);
    const student = findStudentInClause(clause, state.students);
    const status = detectStatus(clause);

    // 1. Schülerbeobachtung hat Vorrang, wenn ein Kind erkannt wurde
    if (student && !pendingCategory) {
      const text = cleanObservationText(clause, student);
      const isAbsenceHint = /\b(krank|abwesend|gefehlt|fehlt|nachholen)\b/i.test(clause);
      observations.push({
        id: `deb-obs-${idx}`,
        studentId: student.id,
        studentInitials: student.initials,
        subject: detectedSubject || activeSubject,
        text,
        isAbsenceHint,
        rawClause: clause,
        selected: true,
      });
      continue;
    }

    // 2. Neue Pendenz, wenn eine klare Aufgaben-Aktion erkannt wird (z. B. "3 Blätter für HK A nachdrucken")
    if (pendingCategory) {
      const subjectForTask = detectedSubject || (halfClass ? 'mi' : activeSubject);
      newTasks.push({
        id: `deb-task-${idx}`,
        title: capitalizeFirst(clause),
        category: pendingCategory,
        subject: subjectForTask,
        dueDate: state.meta.activeDemoDate,
        rawClause: clause,
        selected: true,
      });
      continue;
    }

    // 3. Lektions-Status-Update
    const subjectForStatus = detectedSubject || (halfClass ? 'mi' : activeSubject);
    if (status && subjectForStatus) {
      const targetLesson = findBestTargetLesson(state, subjectForStatus, halfClass);
      const scope = detectScope(clause);
      statusUpdates.push({
        id: `deb-stat-${idx}`,
        subject: subjectForStatus,
        lessonId: targetLesson?.id || `virtual-${subjectForStatus}`,
        lessonTitle: targetLesson?.title || SUBJECTS[subjectForStatus].name,
        scope,
        halfClass: halfClass || targetLesson?.halfClass,
        newStatus: status,
        rawClause: clause,
        selected: true,
      });
      continue;
    }

    // Fallback: Falls klar eine Aufgabe formuliert ist ("noch ...", "muss ...")
    if (/\b(noch|muss|müssen|besorgen|abklären|prüfen|checken)\b/i.test(clause)) {
      newTasks.push({
        id: `deb-task-${idx}`,
        title: capitalizeFirst(clause),
        category: 'material',
        subject: detectedSubject || activeSubject,
        dueDate: state.meta.activeDemoDate,
        rawClause: clause,
        selected: true,
      });
      continue;
    }

    unmatchedClauses.push(clause);
  }

  return {
    rawText,
    statusUpdates,
    observations,
    newTasks,
    unmatchedClauses,
  };
}
