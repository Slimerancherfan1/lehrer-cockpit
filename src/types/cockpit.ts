export type SubjectId = 'deutsch' | 'franzoesisch' | 'nmg' | 'mi';

export type LessonStatus = 'done' | 'partial' | 'open';

export type HalfClass = 'ALL' | 'HK_A' | 'HK_B';

export type PendingCategory =
  | 'drucken'
  | 'material'
  | 'korrigieren'
  | 'sabina'
  | 'eltern_admin'
  | 'planung';

export type AutomationRuleId =
  | 'debrief_sync'
  | 'week_close'
  | 'mi_halfclass_sync'
  | 'exam_14day_radar';

export type AutomationMode = 'preview_confirm' | 'auto';

export type WeeklyCheckMark = 'OK' | '-' | 'E' | 'Krank' | null;

export type QuarterId = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type SyncStatusType =
  | 'demo'
  | 'synced'
  | 'pending_queue'
  | 'offline'
  | 'conflict';

export type NavTabId =
  | 'cockpit'
  | 'live'
  | 'planung'
  | 'pendenzen'
  | 'druckbatch'
  | 'studio'
  | 'pruefungen'
  | 'noten'
  | 'hub'
  | 'freitagscheck'
  | 'welt'
  | 'einstellungen';

export interface CockpitMeta {
  schoolName: string;
  className: string;
  schoolYear: string;
  teacherPrimary: string;
  teacherPartner: string;
  studentCount: number;
  currentWeekNumber: number;
  currentQuarter: QuarterId;
  activeDemoDate: string; // YYYY-MM-DD
  useRealDate?: boolean;
  geminiDebriefUrl?: string;
  mode: 'demo' | 'live';
  rootFolderId: string;
  googleClientId: string;
  exportAdapter: 'google_docs' | 'docx_fallback';
  darkMode: boolean;
  soundEnabled: boolean;
  showNathin: boolean;
  simulateOffline: boolean;
  readinessPackVersion?: number;
  lastUpdated: string;
}

export interface Student {
  id: string;
  initials: string; // Strikt anonymisiert, z. B. "A.B."
  halfClass: 'HK_A' | 'HK_B';
  seatNumber: number;
}

export interface ResourceLink {
  id: string;
  label: string;
  kind: 'slides' | 'feinplanung' | 'loesungen' | 'arbeitsblatt' | 'lernziel' | 'drive';
  url: string;
  driveFileId?: string;
}

export interface FourTaktPlan {
  stilleStart: string;
  ichWirDu: string;
  selbststaendig: string;
  blitzAbschluss: string;
}

export interface LessonReviewChecklist {
  contentChecked: boolean;
  materialsChecked: boolean;
  differentiationChecked: boolean;
  teacherScriptChecked?: boolean;
  homeworkChecked?: boolean;
  subjectSpecificChecked?: boolean;
}

export interface LessonReviewState {
  reviewed: boolean;
  reviewedAt?: string;
  checklist: LessonReviewChecklist;
  orgTodoNote?: string;
}

export interface GuideFocusTarget {
  type:
    | 'task'
    | 'lesson'
    | 'exam'
    | 'print'
    | 'conflict'
    | 'grobplanung'
    | 'feinplanung_review'
    | 'proposal'
    | 'handover';
  id?: string;
  openEditor?: boolean;
}

export interface LessonSlot {
  id: string;
  weekNumber: number;
  date: string; // YYYY-MM-DD
  weekday: 'Mo' | 'Fr';
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  subject: SubjectId;
  halfClass: HalfClass;
  title: string;
  basisTask: string; // ○ Basis
  gaTask: string; // ● GA
  eaTask: string; // ★ EA
  materials: string[];
  reservations: string[];
  links: ResourceLink[];
  fourTakt: FourTaktPlan;
  status: LessonStatus;
  notes: string;
  carryOverNote?: string;
  hkASyncedToHkB?: boolean;
  isCancelled?: boolean;
  cancelReason?: string;
  feinplanungDetails?: string;
  feinplanungDocId?: string;
  feinplanungDriveSyncedAt?: string;
  teacherScript?: string;
  homeworkAssignment?: string;
  subjectPrepNote?: string;
  review?: LessonReviewState;
}

export interface SchoolWeek {
  weekNumber: number;
  quarter: QuarterId;
  label: string; // z. B. "23.11.–27.11.2026"
  startDate: string;
  endDate: string;
  status: 'archived' | 'current' | 'upcoming';
  weekGoal: string;
  haFocus: string;
  specialNote?: string;
}

export interface PendingTask {
  id: string;
  title: string;
  category: PendingCategory;
  dueDate: string; // YYYY-MM-DD
  subject?: SubjectId;
  status: LessonStatus;
  source: string;
  linkUrl?: string;
  notes?: string;
  createdAt: string;
}

export interface PrintJob {
  id: string;
  title: string;
  copies: number; // 21, 11, 2, ...
  audienceLabel: string; // z. B. "21× ganze Klasse"
  tonerMode: 'sw_toner_spar';
  category: 'wochenblatt' | 'lernzielblatt' | 'arbeitsblatt' | 'loesung' | 'pruefungstraining';
  subject?: SubjectId;
  weekNumber: number;
  dueDate?: string; // YYYY-MM-DD (Einsatzdatum im Unterricht, z. B. 2026-12-18)
  linkedTaskId?: string; // Verknüpfung zu PendingTask.id
  done: boolean;
  previewType: 'wochenblatt' | 'external' | 'summary';
  previewUrl?: string;
  driveFileId?: string;
  notes?: string;
}

export interface WochenblattTaskRow {
  id: string;
  subject: SubjectId;
  subjectShort: string;
  halfClassBadge?: string;
  timingLabel: string;
  topicTitle: string;
  basisText: string; // ○ Basis
  tasks: string[];
  isCarryOver?: boolean;
}

export interface WochenblattDocument {
  weekNumber: number;
  dateRangeLabel: string;
  weekGoal: string;
  gaRows: WochenblattTaskRow[]; // Seite 1: ○ Basis & ● GA
  eaRows: WochenblattTaskRow[]; // Seite 2: ★ EA
  haBox: string;
  importantInfos: string[];
  nextWeekPreview: {
    exams: string;
    topics: string;
    specials: string;
  };
  riddle: string;
  funFact: string;
  includeNathin: boolean;
  carryOverSourceCount: number;
  lastModifiedInApp: string;
}

export interface ExamMilestone {
  id: string;
  step: number; // 1..6
  label: string;
  done: boolean;
}

export interface ExamMakeupEntry {
  studentId: string;
  status: 'open' | 'scheduled' | 'completed';
  scheduledDate?: string;
  note?: string;
}

export interface ExamItem {
  id: string;
  title: string;
  subject: SubjectId;
  date: string; // YYYY-MM-DD
  weekNumber: number;
  kind: 'lzk' | 'vokabulartest' | 'evaluation' | 'produkt';
  weight: 0.5 | 1.0;
  lp21Codes: string[];
  durationLabel: string;
  requiredLessonIds: string[]; // Für Prüfungs-Stoff-Garantie
  lernzielLink?: string;
  holschuldLink?: string;
  examFileLink?: string;
  specialCheckNote?: string;
  dateStatus?: 'confirmed' | 'tentative' | 'unscheduled';
  reportedToPartner?: boolean;
  milestones: ExamMilestone[]; // 6-Schritte-Leiste
  absences: ExamMakeupEntry[];
  signatures: Record<string, boolean>; // studentId -> Unterschrift zurück
}

export interface StudentObservation {
  id: string;
  studentId: string;
  date: string;
  subject?: SubjectId;
  text: string;
  source: 'debrief' | 'manual' | 'friday_check';
  syncedToSheet: boolean;
}

export interface AutomationRule {
  id: AutomationRuleId;
  name: string;
  triggerLabel: string;
  actionSummary: string;
  mode: AutomationMode;
  enabled: boolean;
  lastTriggeredAt?: string;
}

export interface AutomationProposal {
  id: string;
  ruleId: AutomationRuleId;
  title: string;
  description: string;
  createdAt: string;
  payload:
    | {
        type: 'debrief_carryover';
        fromWeek: number;
        toWeek: number;
        items: Array<{
          lessonId: string;
          subject: SubjectId;
          title: string;
          taskText: string;
          status: LessonStatus;
        }>;
      }
    | {
        type: 'week_close';
        fromWeek: number;
        toWeek: number;
      }
    | {
        type: 'mi_halfclass_sync';
        sourceLessonId: string;
        targetLessonId: string;
        syncedNotes: string;
        syncedMaterials: string[];
      }
    | {
        type: 'exam_14day_prep';
        examId: string;
        examTitle: string;
        missingPrintJobTitle: string;
        copies: number;
        topicWarningCount: number;
      }
    | {
        type: 'custom_rule_action';
        customRuleId: string;
        action: CustomAutomationAction;
        actionText: string;
        subjectFilter?: SubjectId | 'ALL';
      };
}

export interface AutomationLogEntry {
  id: string;
  timestamp: string;
  ruleId: AutomationRuleId | 'manual' | 'sync' | string;
  summary: string;
  mode: 'auto' | 'confirmed' | 'manual';
  undoSnapshotId?: string;
}

export type ParentTalkStatus = 'open' | 'draft' | 'done';

export interface ParentTalkEntry {
  studentId: string;
  status: ParentTalkStatus;
  sentences: string;
  updatedAt?: string;
}

export interface SabinaHandover {
  id: string;
  title: string;
  dueDate: string;
  done: boolean;
  note?: string;
}

export interface ExamGradeEntry {
  studentId: string;
  achievedPoints: number | null;
  absent?: boolean;
}

export interface ExamGradeSheet {
  examId: string;
  maxPoints: number;
  entries: Record<string, ExamGradeEntry>;
  lastExportedAt?: string;
}

export type CustomAutomationTrigger =
  | 'after_debrief'
  | 'overdue_task'
  | 'exam_approaching'
  | 'student_sick'
  | 'print_batch_done';

export type CustomAutomationAction =
  | 'create_pending'
  | 'create_print_job'
  | 'create_sabina_handover'
  | 'add_log_note';

export interface CustomAutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  mode: AutomationMode;
  trigger: CustomAutomationTrigger;
  thresholdDays?: number;
  subjectFilter?: SubjectId | 'ALL';
  action: CustomAutomationAction;
  actionText: string;
  lastTriggeredAt?: string;
}

export interface RuleSettings {
  examRadarDays: number;
  carryOverWarningThreshold: number;
}

export interface UndoSnapshot {
  id: string;
  timestamp: string;
  label: string;
  stateJson: string;
}

export type QuestCategory = 'print' | 'teaching' | 'faith' | 'custom';

export type WorldThemeId =
  | 'morgenwiese'
  | 'goldener_herbst'
  | 'sternen_kosmos'
  | 'himmels_oase'
  | 'nordlicht_gipfel';

export type BuildingCategory = 'bauernhof' | 'glaube' | 'abgespaced';

export type BuildingKindId =
  | 'weizenfeld'
  | 'apfelhain'
  | 'bienenstock'
  | 'schafweide'
  | 'bauernhaus'
  | 'windmuehle'
  | 'gebetskapelle'
  | 'olivenbaum'
  | 'lagerfeuer'
  | 'drucker_werkstatt'
  | 'observatorium'
  | 'kristall_gewaechshaus'
  | 'leuchtturm'
  | 'raumhafen'
  | 'wasserfall'
  | 'bibliothek';

export interface WorldTileBuilding {
  tileIndex: number;
  kind: BuildingKindId;
  level: 1 | 2 | 3;
  builtAt: string;
  growthProgress: number;
  readyToHarvest: boolean;
  totalHarvestedCoins: number;
}

export type RealLifeRewardCategory = 'glaube' | 'genuss' | 'freizeit' | 'wunsch';

export interface RealLifeRewardItem {
  id: string;
  title: string;
  description: string;
  emoji: string;
  category: RealLifeRewardCategory;
  coinCost: number;
  starCost?: number;
  chfValue?: number;
  durationMinutes?: number;
  bonusStarsOnRedeem?: number;
  isCustom?: boolean;
}

export interface RewardVoucher {
  id: string;
  rewardId: string;
  title: string;
  emoji: string;
  category: RealLifeRewardCategory;
  coinCost: number;
  chfValue?: number;
  durationMinutes?: number;
  purchasedAt: string;
  redeemedAt?: string;
  reflectionNote?: string;
}

export interface AvatarConfig {
  name: string;
  skinTone: string;
  hairStyle: 'short' | 'curly' | 'parted' | 'spiky' | 'long' | 'bun';
  hairColor: string;
  outfitStyle: 'hoodie' | 'shirt' | 'jacket' | 'cosmic';
  outfitColor: string;
  glasses: 'none' | 'classic' | 'sunglasses';
  expression: 'smile' | 'focus' | 'joy';
  hat: string;
  aura: string;
  companion: string;
  titleId: string;
}

export interface WeeklyBossState {
  weekNumber: number;
  bossIndex: number;
  name: string;
  subtitle: string;
  emoji: string;
  maxHp: number;
  currentHp: number;
  defeated: boolean;
  rewardClaimed: boolean;
}

export interface GratitudeEntry {
  id: string;
  date: string;
  text: string;
  kind: 'gratitude' | 'prayer' | 'milestone';
}

export interface RewardLogEntry {
  id: string;
  timestamp: string;
  label: string;
  coinsDelta: number;
  starsDelta?: number;
  xpDelta?: number;
}

export interface CustomVerseEntry {
  id: string;
  reference: string;
  text: string;
}

export interface LootPopup {
  id: string;
  title: string;
  coins?: number;
  stars?: number;
  xp?: number;
  accent?: 'gold' | 'emerald' | 'sky' | 'violet';
}

export interface QuestItem {
  id: string;
  title: string;
  description?: string;
  kind: 'daily' | 'weekly' | 'custom';
  category: QuestCategory;
  xpReward: number;
  coinReward: number;
  starReward?: number;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  icon?: string;
}

export interface GamificationState {
  gamificationVersion: number;
  xp: number;
  level: number;
  coins: number;
  totalCoinsEarned: number;
  stars: number;
  streakWeeks: number;
  dailyStreak: number;
  lastActiveDate?: string;
  lastDailyBlessingDate?: string;
  comboCount: number;
  lastActionTimestamp?: string;
  quests: QuestItem[];
  lastCelebratedKey?: string;
  worldTheme: WorldThemeId;
  unlockedThemes: WorldThemeId[];
  buildings: WorldTileBuilding[];
  totalHarvests: number;
  avatar: AvatarConfig;
  unlockedCosmetics: string[];
  realLifeRewards: RealLifeRewardItem[];
  vouchers: RewardVoucher[];
  chfPer100Coins: number;
  enableChfTracker: boolean;
  weeklyBoss: WeeklyBossState;
  gratitudeLog: GratitudeEntry[];
  customVerses: CustomVerseEntry[];
  rewardHistory: RewardLogEntry[];
  pinnedRewardId?: string;
}

export interface OfflineQueueItem {
  id: string;
  createdAt: string;
  actionType:
    | 'save_cockpit_state'
    | 'sync_google_doc'
    | 'sync_feinplanung_doc'
    | 'sync_sheet_observations'
    | 'sync_sheet_friday_check'
    | 'sync_sheet_grades';
  targetKey: string;
  description: string;
  retries: number;
}

export interface DriveFileRecord {
  key: 'cockpit_state' | 'planungsstand' | 'grobplanung' | 'wochenblatt' | 'beurteilung_sheet' | 'lernziele';
  name: string;
  fileId: string;
  webViewLink?: string;
  lastKnownModifiedTime?: string;
  lastSyncedAt?: string;
}

export interface ExternalDriveUpdate {
  key: DriveFileRecord['key'];
  name: string;
  modifiedTime: string;
  webViewLink?: string;
}

export interface SyncConflict {
  id: string;
  fileKey: DriveFileRecord['key'];
  fileName: string;
  fileId: string;
  driveModifiedTime: string;
  lastKnownModifiedTime: string;
  driveSummary: string;
  cockpitSummary: string;
  detectedAt: string;
}

export interface SyncState {
  status: SyncStatusType;
  lastSyncedAt?: string;
  offlineQueue: OfflineQueueItem[];
  conflicts: SyncConflict[];
  fileRegistry: Partial<Record<DriveFileRecord['key'], DriveFileRecord>>;
}

export interface DiscoveredFeinplanungDoc {
  fileId: string;
  name: string;
  subject?: SubjectId;
  webViewLink?: string;
  modifiedTime?: string;
  folderName: string;
}

export interface CockpitState {
  version: number;
  meta: CockpitMeta;
  students: Student[];
  weeks: SchoolWeek[];
  lessons: LessonSlot[];
  pendingTasks: PendingTask[];
  printJobs: PrintJob[];
  wochenblaetter: Record<number, WochenblattDocument>;
  exams: ExamItem[];
  observations: StudentObservation[];
  weeklyChecks: Record<number, Record<string, WeeklyCheckMark>>; // weekNumber -> studentId -> mark
  automationRules: AutomationRule[];
  proposals: AutomationProposal[];
  automationLogs: AutomationLogEntry[];
  gamification: GamificationState;
  sync: SyncState;
  // Phase 2 Erweiterungen
  parentTalks: Record<string, ParentTalkEntry>;
  sabinaHandovers: SabinaHandover[];
  gradeSheets: Record<string, ExamGradeSheet>;
  customRules: CustomAutomationRule[];
  ruleSettings: RuleSettings;
  undoHistory: UndoSnapshot[];
  weeklyGaFollowUps?: Record<number, Record<string, string>>;
}
