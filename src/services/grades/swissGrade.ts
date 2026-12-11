import type {
  ExamGradeSheet,
  ExamItem,
  Student,
  SubjectId,
} from '../../types/cockpit';
import { SUBJECTS } from '../../data/constants';
import { formatSwissDate } from '../../utils/swissDate';

/**
 * Schweizer Notenformel (Kanton Bern):
 * Note = (Erreichte Punkte / Max. Punkte) * 5 + 1
 */
export function calculateSwissExactGrade(
  achievedPoints: number,
  maxPoints: number
): number {
  if (maxPoints <= 0) return 1;
  const clamped = Math.max(0, Math.min(maxPoints, achievedPoints));
  return Number(((clamped / maxPoints) * 5 + 1).toFixed(2));
}

/**
 * Rundung auf halbe Noten (1.0, 1.5, ..., 6.0) gemäss Berner Beurteilung.
 */
export function roundToHalfGrade(exactGrade: number): number {
  const clamped = Math.max(1, Math.min(6, exactGrade));
  return Math.round(clamped * 2) / 2;
}

export function getGradePredicate(roundedGrade: number): string {
  if (roundedGrade >= 5.5) return 'Sehr gut';
  if (roundedGrade >= 5.0) return 'Gut';
  if (roundedGrade >= 4.5) return 'Ordentlich / Befriedigend';
  if (roundedGrade >= 4.0) return 'Genügend';
  return 'Ungenügend';
}

export interface GradeScaleRow {
  points: number;
  percent: number;
  exactGrade: number;
  roundedGrade: number;
  predicate: string;
}

export function buildGradeScaleTable(maxPoints: number): GradeScaleRow[] {
  if (maxPoints <= 0) return [];
  const step = maxPoints > 40 ? 2 : 1;
  const rows: GradeScaleRow[] = [];
  for (let pts = maxPoints; pts >= 0; pts -= step) {
    const exact = calculateSwissExactGrade(pts, maxPoints);
    const rounded = roundToHalfGrade(exact);
    rows.push({
      points: pts,
      percent: Math.round((pts / maxPoints) * 100),
      exactGrade: exact,
      roundedGrade: rounded,
      predicate: getGradePredicate(rounded),
    });
  }
  return rows;
}

export interface ClassGradeStats {
  gradedCount: number;
  averageExact: number | null;
  averageRounded: number | null;
  highestGrade: number | null;
  lowestGrade: number | null;
  passingCount: number;
  weight: 0.5 | 1.0;
}

export function calculateClassGradeStats(
  sheet: ExamGradeSheet,
  weight: 0.5 | 1.0
): ClassGradeStats {
  const grades: number[] = [];
  const roundedGrades: number[] = [];

  for (const entry of Object.values(sheet.entries)) {
    if (entry.achievedPoints !== null && !entry.absent) {
      const ex = calculateSwissExactGrade(entry.achievedPoints, sheet.maxPoints);
      const rd = roundToHalfGrade(ex);
      grades.push(ex);
      roundedGrades.push(rd);
    }
  }

  if (grades.length === 0) {
    return {
      gradedCount: 0,
      averageExact: null,
      averageRounded: null,
      highestGrade: null,
      lowestGrade: null,
      passingCount: 0,
      weight,
    };
  }

  const sum = grades.reduce((a, b) => a + b, 0);
  const avgExact = Number((sum / grades.length).toFixed(2));
  const avgRounded = roundToHalfGrade(avgExact);

  return {
    gradedCount: grades.length,
    averageExact: avgExact,
    averageRounded: avgRounded,
    highestGrade: Math.max(...roundedGrades),
    lowestGrade: Math.min(...roundedGrades),
    passingCount: roundedGrades.filter((g) => g >= 4.0).length,
    weight,
  };
}

export interface SubjectWeightedAverage {
  subject: SubjectId;
  subjectName: string;
  weightedClassAvg: number | null;
  examCountWithGrades: number;
}

/**
 * Berechnet pro Fach den gewichteten Klassenschnitt (Vokabulartests = 0.5x, LZK/Eval = 1.0x).
 */
export function calculateWeightedSubjectAverages(
  exams: ExamItem[],
  gradeSheets: Record<string, ExamGradeSheet>
): SubjectWeightedAverage[] {
  const subjects: SubjectId[] = ['deutsch', 'franzoesisch', 'nmg', 'mi'];

  return subjects.map((subj) => {
    const subjExams = exams.filter((e) => e.subject === subj);
    let weightedSum = 0;
    let totalWeight = 0;
    let count = 0;

    for (const ex of subjExams) {
      const sheet = gradeSheets[ex.id];
      if (!sheet) continue;
      const stats = calculateClassGradeStats(sheet, ex.weight);
      if (stats.averageExact !== null) {
        weightedSum += stats.averageExact * ex.weight;
        totalWeight += ex.weight;
        count += 1;
      }
    }

    return {
      subject: subj,
      subjectName: SUBJECTS[subj].name,
      weightedClassAvg:
        totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(2)) : null,
      examCountWithGrades: count,
    };
  });
}

export function buildGradesCsv(
  exam: ExamItem,
  sheet: ExamGradeSheet,
  students: Student[]
): string {
  const header = [
    'Prüfung',
    'Datum',
    'Fach',
    'Gewichtung',
    'Nr',
    'SuS_Initialen',
    'Halbklasse',
    'Erreichte_Punkte',
    'Max_Punkte',
    'Exakte_Note',
    'Gerundete_Note',
    'Prädikat',
  ].join(';');

  const lines = students.map((s) => {
    const entry = sheet.entries[s.id];
    const pts = entry?.achievedPoints;
    const isValid = pts !== null && pts !== undefined && !entry?.absent;
    const exact = isValid ? calculateSwissExactGrade(pts, sheet.maxPoints) : '';
    const rounded =
      typeof exact === 'number' ? roundToHalfGrade(exact).toFixed(1) : '';
    const pred =
      typeof exact === 'number' ? getGradePredicate(roundToHalfGrade(exact)) : 'Abwesend / Offen';

    return [
      exam.title,
      formatSwissDate(exam.date),
      SUBJECTS[exam.subject].name,
      `${exam.weight}x`,
      s.seatNumber,
      s.initials,
      s.halfClass,
      isValid ? String(pts) : '',
      String(sheet.maxPoints),
      exact !== '' ? exact.toFixed(2) : '',
      rounded,
      pred,
    ].join(';');
  });

  return [header, ...lines].join('\n');
}
