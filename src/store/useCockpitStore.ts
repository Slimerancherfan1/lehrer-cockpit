import { create } from 'zustand';
import type {
  AutomationMode,
  AutomationRuleId,
  AvatarConfig,
  BuildingKindId,
  CockpitMeta,
  CockpitState,
  CustomAutomationRule,
  DiscoveredFeinplanungDoc,
  ExamItem,
  ExternalDriveUpdate,
  GuideFocusTarget,
  LessonReviewState,
  LessonSlot,
  LessonStatus,
  LootPopup,
  NavTabId,
  OfflineQueueItem,
  ParentTalkStatus,
  PendingCategory,
  PendingTask,
  PrintJob,
  QuestCategory,
  RealLifeRewardCategory,
  RuleSettings,
  SchoolWeek,
  Student,
  SubjectId,
  SyncConflict,
  SyncStatusType,
  WeeklyCheckMark,
  WochenblattDocument,
  WorldThemeId,
} from '../types/cockpit';
import { EXAM_MILESTONE_LABELS } from '../data/constants';
import { createDemoState } from '../data/demoState';
import {
  addCustomQuest,
  addCustomRealLifeReward,
  addGratitudeEntry,
  buildWorldStructure,
  buyCosmeticItem,
  buyRealLifeReward,
  buyWorldTheme,
  claimDailyBlessing,
  claimQuestReward,
  claimWeeklyBossChest,
  completeCustomQuest,
  createFreshGamificationState,
  deleteCustomQuest,
  deleteCustomRealLifeReward,
  ensureGamificationV2,
  equipCosmeticItem,
  equipWorldTheme,
  grantActivityReward,
  harvestAllTiles,
  harvestTile,
  redeemVoucher,
  removeWorldStructure,
  resetDailyQuests,
  resetWeeklyQuests,
  setPinnedReward,
  spawnWeeklyBoss,
  updateChfTrackerSettings,
  upgradeWorldStructure,
  type ActivityRewardParams,
  type ActivityRewardResult,
} from '../services/gamification/gamificationEngine';
import {
  clearOfflineDb,
  loadStateFromOfflineDb,
  saveQueueToOfflineDb,
  saveStateToOfflineDb,
} from '../services/storage/offlineDb';
import type { ParsedDebriefResult } from '../services/debrief/debriefParser';
import {
  applyDebriefResult,
  confirmAutomationProposal,
  runExam14DayRadarRule,
  runMiHalfClassSyncRule,
  triggerWeekCloseRule,
} from '../services/automations/automationEngine';
import {
  applyUndoSnapshot,
  evaluateCustomRule,
  pushUndoSnapshot,
} from '../services/automations/customRules';
import { playSubtleCheckSound } from '../services/feedback/sound';
import { triggerSubtleConfetti } from '../services/feedback/confetti';
import {
  getValidGoogleToken,
  requestGoogleOAuthToken,
} from '../services/drive/googleAuth';
import { discoverDriveWorkspace } from '../services/drive/driveDiscovery';
import {
  detectExternalDriveChanges,
  extractGoogleDocId,
  flushLiveSyncQueue,
  loadCockpitStateFromDrive,
  readGoogleDocPlainText,
  resolveConflictWithCopy,
  syncLessonFeinplanungToDrive,
  syncWochenblattToGoogleDoc,
} from '../services/drive/driveSync';
import {
  buildStandardWeekLessons,
  getDefaultLessonReview,
  syncWeekStatusesForDate,
} from '../services/planning/planningAudit';
import { applyTeacherReadinessMigration } from '../services/planning/readinessEngine';
import type { NathinGuideAction } from '../services/guide/nathinGuide';
import {
  isPrintRelatedTask,
  syncPrintTasksToPrintJobs,
} from '../services/print/printSync';
import { syncGradesToSheet } from '../services/drive/sheetsSync';
import {
  formatSwissLongDate,
  getIsoWeekNumber,
  getQuarterForWeek,
  getTodayIsoDate,
} from '../utils/swissDate';

interface UiSlice {
  hydrated: boolean;
  activeTab: NavTabId;
  debriefOpen: boolean;
  substitutionOpen: boolean;
  studioWeekNumber: number;
  activeConflictId: string | null;
  toastMessage: string | null;
  isSyncing: boolean;
  browserOnline: boolean;
  planungFolderId?: string;
  wochenblattFolderId?: string;
  driveFolderLinks: Record<string, string>;
  driveExternalUpdates: ExternalDriveUpdate[];
  discoveredFeinplanungDocs: DiscoveredFeinplanungDoc[];
  guideFocusTarget: GuideFocusTarget | null;
  selectedLiveLessonId: string | null;
  planungSubTab: 'feinplanung' | 'grobplanung';
  weltSubTab: 'world' | 'shop' | 'quests' | 'avatar' | 'faith';
  lootPopups: LootPopup[];
}

interface CockpitStore extends UiSlice {
  state: CockpitState;
  hydrate: () => Promise<void>;
  setActiveTab: (tab: NavTabId) => void;
  setWeltSubTab: (sub: 'world' | 'shop' | 'quests' | 'avatar' | 'faith') => void;
  dismissLootPopup: (id: string) => void;
  setDebriefOpen: (open: boolean) => void;
  setSubstitutionOpen: (open: boolean) => void;
  setStudioWeekNumber: (weekNumber: number) => void;
  setActiveConflictId: (id: string | null) => void;
  showToast: (msg: string | null) => void;
  setSelectedLiveLessonId: (id: string | null) => void;
  setPlanungSubTab: (tab: 'feinplanung' | 'grobplanung') => void;
  clearGuideFocus: () => void;
  navigateWithGuide: (action: NathinGuideAction) => void;
  openLessonInLiveMode: (lessonId: string, openEditor?: boolean) => void;
  openLessonInPlanningCheck: (lessonId?: string) => void;
  openStudentEditorInSettings: () => void;

  // Theme, Audio, Meta
  toggleDarkMode: () => void;
  toggleSound: () => void;
  toggleNathin: () => void;
  setActiveDemoDate: (date: string) => void;
  useTodayDate: () => void;
  setExportAdapter: (adapter: 'google_docs' | 'docx_fallback') => void;
  setDriveConfig: (config: {
    mode?: 'demo' | 'live';
    rootFolderId?: string;
    googleClientId?: string;
    geminiDebriefUrl?: string;
  }) => void;
  toggleSimulateOffline: () => void;
  setBrowserOnline: (online: boolean) => void;
  resetDemoData: () => Promise<void>;

  // Lektionen, Live-Feinplanung & Debrief
  setLessonStatus: (lessonId: string, status: LessonStatus) => void;
  updateLessonFeinplanung: (
    lessonId: string,
    patch: Partial<
      Pick<
        LessonSlot,
        | 'title'
        | 'basisTask'
        | 'gaTask'
        | 'eaTask'
        | 'materials'
        | 'reservations'
        | 'fourTakt'
        | 'notes'
        | 'carryOverNote'
        | 'feinplanungDetails'
        | 'feinplanungDocId'
        | 'teacherScript'
        | 'homeworkAssignment'
        | 'subjectPrepNote'
      >
    >
  ) => void;
  syncLessonToDrive: (
    lessonId: string,
    options?: { createNewDocIfMissing?: boolean }
  ) => Promise<void>;
  importFeinplanungFromDriveDoc: (
    lessonId: string,
    docUrlOrId: string
  ) => Promise<void>;
  updateLessonReview: (
    lessonId: string,
    patch: {
      reviewed?: boolean;
      orgTodoNote?: string;
      checklist?: Partial<LessonReviewState['checklist']>;
    }
  ) => void;
  updateSchoolWeek: (
    weekNumber: number,
    patch: Partial<Pick<SchoolWeek, 'weekGoal' | 'haFocus' | 'specialNote'>>
  ) => void;
  generateMissingLessonsForWeek: (weekNumber: number) => void;
  addUpcomingSchoolWeek: (week: SchoolWeek) => void;
  ensureWeekAndGenerateLessons: (week: SchoolWeek) => void;
  submitDebrief: (parsed: ParsedDebriefResult) => void;

  // Schüler-Pseudonyme & Klassenliste
  updateStudent: (
    studentId: string,
    patch: Partial<Pick<Student, 'initials' | 'halfClass' | 'seatNumber'>>
  ) => void;
  addStudent: (initials: string, halfClass: 'HK_A' | 'HK_B') => void;
  deleteStudent: (studentId: string) => void;
  bulkUpdateStudentPseudonyms: (names: string[]) => void;

  // Pendenzen
  togglePendingStatus: (taskId: string) => void;
  addPendingTask: (task: {
    title: string;
    category: PendingCategory;
    dueDate: string;
    subject?: SubjectId;
    notes?: string;
  }) => void;
  deletePendingTask: (taskId: string) => void;

  // Druck-Batch
  togglePrintJob: (jobId: string) => void;
  addPrintJob: (job: Omit<PrintJob, 'id' | 'done' | 'tonerMode'>) => void;

  // Wochenblatt-Studio
  updateWochenblatt: (weekNumber: number, updated: WochenblattDocument) => void;
  moveCarryOverToNextWeek: (fromWeek: number, rowId: string) => void;

  // Automationen & Phase 2 Regel-Editor / Undo
  setAutomationRuleMode: (ruleId: AutomationRuleId, mode: AutomationMode) => void;
  toggleAutomationRuleEnabled: (ruleId: AutomationRuleId) => void;
  approveProposal: (proposalId: string) => void;
  dismissProposal: (proposalId: string) => void;
  triggerWeekClose: () => void;
  updateRuleSettings: (patch: Partial<RuleSettings>) => void;
  addCustomRule: (rule: Omit<CustomAutomationRule, 'id'>) => void;
  toggleCustomRule: (ruleId: string) => void;
  setCustomRuleMode: (ruleId: string, mode: AutomationMode) => void;
  deleteCustomRule: (ruleId: string) => void;
  runCustomRuleNow: (ruleId: string) => void;
  undoAction: (snapshotId: string) => void;

  // Prüfungen, Nachhol-Tracker & Unterschriften
  toggleExamMilestone: (examId: string, step: number) => void;
  toggleExamSignature: (examId: string, studentId: string) => void;
  addOrUpdateExamMakeup: (
    examId: string,
    studentId: string,
    status: 'open' | 'scheduled' | 'completed',
    scheduledDate?: string,
    note?: string
  ) => void;
  removeExamMakeup: (examId: string, studentId: string) => void;
  addExam: (
    exam: Omit<ExamItem, 'id' | 'milestones' | 'absences' | 'signatures'>
  ) => void;
  updateExam: (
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
  deleteExam: (examId: string) => void;

  // Freitags-Abhak-Modus
  setWeeklyCheckMark: (
    weekNumber: number,
    studentId: string,
    mark: WeeklyCheckMark
  ) => void;
  setWeeklyGaFollowUp: (
    weekNumber: number,
    studentId: string,
    note: string
  ) => void;
  markAllRemainingOk: (weekNumber: number) => void;

  // Phase 2: Sabina & Eltern-Hub + Schweizer Notenrechner
  updateParentTalk: (
    studentId: string,
    patch: { status?: ParentTalkStatus; sentences?: string }
  ) => void;
  toggleSabinaHandover: (id: string) => void;
  addSabinaHandover: (title: string, dueDate: string, note?: string) => void;
  deleteSabinaHandover: (id: string) => void;
  updateExamMaxPoints: (examId: string, maxPoints: number) => void;
  setStudentExamPoints: (
    examId: string,
    studentId: string,
    points: number | null,
    absent?: boolean
  ) => void;
  exportGradesToDrive: (examId: string) => Promise<void>;

  // Gamification: Welt, Shop, Quests, Avatar, Glaube & Reset
  claimQuest: (questId: string) => void;
  claimBossChest: () => void;
  buildStructure: (tileIndex: number, kind: BuildingKindId) => void;
  upgradeStructure: (tileIndex: number) => void;
  removeStructure: (tileIndex: number) => void;
  harvestWorldTile: (tileIndex: number) => void;
  harvestAllWorldTiles: () => void;
  buyReward: (rewardId: string) => void;
  redeemRewardVoucher: (voucherId: string, reflectionNote?: string) => void;
  addCustomReward: (params: {
    title: string;
    description: string;
    emoji: string;
    category: RealLifeRewardCategory;
    coinCost: number;
    chfValue?: number;
    durationMinutes?: number;
  }) => void;
  deleteCustomReward: (rewardId: string) => void;
  pinRewardGoal: (rewardId?: string) => void;
  updateChfSettings: (patch: { enableChfTracker?: boolean; chfPer100Coins?: number }) => void;
  updateAvatar: (patch: Partial<AvatarConfig>) => void;
  buyAndEquipCosmetic: (cosmeticId: string) => void;
  equipCosmetic: (cosmeticId: string) => void;
  buyAndEquipTheme: (themeId: WorldThemeId) => void;
  equipTheme: (themeId: WorldThemeId) => void;
  claimDailyBlessingAction: () => void;
  addGratitudeEntryAction: (text: string, kind?: 'gratitude' | 'prayer') => void;
  completeSelfcareQuestAction: () => void;
  addCustomVerseAction: (reference: string, text: string) => void;
  addCustomQuestAction: (title: string, coinReward: number, category?: QuestCategory) => void;
  completeCustomQuestAction: (questId: string) => void;
  deleteCustomQuestAction: (questId: string) => void;
  resetDailyQuestsAction: () => void;
  resetWeeklyQuestsAction: () => void;
  resetGamificationToZero: () => void;

  // Drive Live-Sync & Konfliktschutz
  connectAndDiscoverDrive: () => Promise<void>;
  refreshFromDrive: () => Promise<void>;
  dismissDriveExternalUpdates: () => void;
  syncWochenblattToDrive: (weekNumber: number) => Promise<void>;
  flushOfflineQueue: () => Promise<void>;
  simulateDemoConflict: () => void;
  resolveConflict: (
    conflictId: string,
    strategy: 'use_drive' | 'use_cockpit' | 'create_copy'
  ) => Promise<void>;
}

function applyDarkClass(dark: boolean) {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', dark);
  }
}

function applyDateToMeta(
  meta: CockpitMeta,
  isoDate: string,
  useRealDate: boolean
): CockpitMeta {
  const kw = getIsoWeekNumber(isoDate);
  const quarter = getQuarterForWeek(kw);
  return {
    ...meta,
    activeDemoDate: isoDate,
    currentWeekNumber: kw,
    currentQuarter: quarter,
    useRealDate,
  };
}

function mergeRemoteCockpitState(
  remote: Partial<CockpitState>,
  localState: CockpitState,
  defaults: CockpitState
): CockpitState {
  return ensureGamificationV2({
    ...defaults,
    ...remote,
    meta: {
      ...defaults.meta,
      ...(remote.meta || {}),
      rootFolderId: localState.meta.rootFolderId || remote.meta?.rootFolderId || '',
      googleClientId:
        localState.meta.googleClientId || remote.meta?.googleClientId || '',
      geminiDebriefUrl:
        localState.meta.geminiDebriefUrl ||
        remote.meta?.geminiDebriefUrl ||
        defaults.meta.geminiDebriefUrl,
      darkMode: localState.meta.darkMode,
      soundEnabled: localState.meta.soundEnabled,
      mode: 'live',
    },
    parentTalks: remote.parentTalks || localState.parentTalks || defaults.parentTalks,
    sabinaHandovers:
      remote.sabinaHandovers || localState.sabinaHandovers || defaults.sabinaHandovers,
    gradeSheets: remote.gradeSheets || localState.gradeSheets || defaults.gradeSheets,
    customRules: remote.customRules || localState.customRules || defaults.customRules,
    ruleSettings: remote.ruleSettings || localState.ruleSettings || defaults.ruleSettings,
    undoHistory: remote.undoHistory || localState.undoHistory || [],
    weeklyGaFollowUps:
      remote.weeklyGaFollowUps || localState.weeklyGaFollowUps || {},
    sync: {
      ...defaults.sync,
      ...(remote.sync || {}),
      offlineQueue: localState.sync.offlineQueue,
      conflicts: localState.sync.conflicts,
      fileRegistry: {
        ...localState.sync.fileRegistry,
        ...(remote.sync?.fileRegistry || {}),
      },
    },
  });
}

function computeSyncStatus(state: CockpitState, browserOnline: boolean): SyncStatusType {
  if (state.sync.conflicts.length > 0) return 'conflict';
  if (state.meta.simulateOffline || !browserOnline) return 'offline';
  if (state.sync.offlineQueue.length > 0) return 'pending_queue';
  if (state.meta.mode === 'demo') return 'demo';
  return 'synced';
}

function enqueueIfNeeded(
  state: CockpitState,
  actionType: OfflineQueueItem['actionType'],
  targetKey: string,
  description: string,
  browserOnline: boolean
): CockpitState {
  const shouldQueue =
    state.meta.simulateOffline || !browserOnline || state.meta.mode === 'live';

  if (!shouldQueue) {
    return {
      ...state,
      sync: {
        ...state.sync,
        status: computeSyncStatus(state, browserOnline),
      },
    };
  }

  const item: OfflineQueueItem = {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    actionType,
    targetKey,
    description,
    retries: 0,
  };

  const nextQueue = [...state.sync.offlineQueue, item];
  const nextState: CockpitState = {
    ...state,
    sync: {
      ...state.sync,
      offlineQueue: nextQueue,
    },
  };
  nextState.sync.status = computeSyncStatus(nextState, browserOnline);
  return nextState;
}

export const useCockpitStore = create<CockpitStore>((set, get) => {
  const persistAndSet = (
    updater: (prev: CockpitState) => CockpitState,
    queueInfo?: {
      actionType: OfflineQueueItem['actionType'];
      targetKey: string;
      description: string;
    }
  ) => {
    const { browserOnline } = get();
    set((store) => {
      let next = updater(store.state);
      next = {
        ...next,
        meta: {
          ...next.meta,
          lastUpdated: new Date().toISOString(),
        },
      };
      if (queueInfo) {
        next = enqueueIfNeeded(
          next,
          queueInfo.actionType,
          queueInfo.targetKey,
          queueInfo.description,
          browserOnline
        );
      } else {
        next = {
          ...next,
          sync: {
            ...next.sync,
            status: computeSyncStatus(next, browserOnline),
          },
        };
      }
      saveStateToOfflineDb(next).catch(() => {});
      saveQueueToOfflineDb(next.sync.offlineQueue).catch(() => {});
      return { state: next };
    });
  };

  const pushLootPopup = (popup: Omit<LootPopup, 'id'>) => {
    const id = `loot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((store) => ({
      lootPopups: [...store.lootPopups.slice(-3), { ...popup, id }],
    }));
    setTimeout(() => {
      set((store) => ({
        lootPopups: store.lootPopups.filter((p) => p.id !== id),
      }));
    }, 3800);
  };

  const applyReward = (
    prev: CockpitState,
    params: ActivityRewardParams,
    options?: {
      popupTitle?: string;
      accent?: LootPopup['accent'];
      skipSound?: boolean;
      extraConfetti?: boolean;
    }
  ): { nextState: CockpitState; result: ActivityRewardResult } => {
    const result = grantActivityReward(prev, params);
    const soundEnabled = result.nextState.meta.soundEnabled;

    if (!options?.skipSound) {
      if (result.leveledUp || result.bossJustDefeated) {
        playSubtleCheckSound(soundEnabled, 'levelup');
      } else {
        playSubtleCheckSound(soundEnabled, 'coin');
      }
    }

    if (result.leveledUp || result.bossJustDefeated || options?.extraConfetti) {
      triggerSubtleConfetti(result.leveledUp || result.bossJustDefeated ? 'gold' : 'celebration');
    }

    if (result.earnedCoins > 0 || result.earnedXp > 0 || result.earnedStars > 0) {
      pushLootPopup({
        title: options?.popupTitle || params.label,
        coins: result.earnedCoins || undefined,
        stars: result.earnedStars || undefined,
        xp: result.earnedXp || undefined,
        accent: options?.accent || 'gold',
      });
    }

    if (result.leveledUp) {
      pushLootPopup({
        title: `Level ${result.newLevel} erreicht!`,
        accent: 'violet',
      });
    }

    if (result.bossJustDefeated) {
      pushLootPopup({
        title: `Wochen-Boss besiegt! Truhe wartet in der Welt!`,
        accent: 'emerald',
      });
    }

    return { nextState: result.nextState, result };
  };

  return {
    state: createDemoState(),
    hydrated: false,
    activeTab: 'cockpit',
    debriefOpen: false,
    substitutionOpen: false,
    studioWeekNumber: 49,
    activeConflictId: null,
    toastMessage: null,
    isSyncing: false,
    browserOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    driveFolderLinks: {},
    driveExternalUpdates: [],
    discoveredFeinplanungDocs: [],
    guideFocusTarget: null,
    selectedLiveLessonId: null,
    planungSubTab: 'feinplanung',
    weltSubTab: 'world',
    lootPopups: [],

    async hydrate() {
      const saved = await loadStateFromOfflineDb();
      const defaults = createDemoState();
      const rawBase: CockpitState = saved
        ? {
            ...defaults,
            ...saved,
            meta: {
              ...defaults.meta,
              ...(saved.meta || {}),
            },
            parentTalks: saved.parentTalks || defaults.parentTalks,
            sabinaHandovers: saved.sabinaHandovers || defaults.sabinaHandovers,
            gradeSheets: saved.gradeSheets || defaults.gradeSheets,
            customRules: saved.customRules || defaults.customRules,
            ruleSettings: saved.ruleSettings || defaults.ruleSettings,
            undoHistory: saved.undoHistory || [],
            weeklyGaFollowUps: saved.weeklyGaFollowUps || {},
          }
        : defaults;

      const base = ensureGamificationV2(rawBase);

      if (
        (base.meta.mode === 'live' && base.meta.useRealDate !== false) ||
        base.meta.useRealDate === true
      ) {
        base.meta = applyDateToMeta(base.meta, getTodayIsoDate(), true);
      }

      const migrated = applyTeacherReadinessMigration(base);
      const withRadar = syncPrintTasksToPrintJobs(runExam14DayRadarRule(migrated));
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      withRadar.sync.status = computeSyncStatus(withRadar, online);
      applyDarkClass(withRadar.meta.darkMode);

      const nextWeek = withRadar.meta.currentWeekNumber + 1;
      const studioWeek = withRadar.wochenblaetter[nextWeek]
        ? nextWeek
        : withRadar.meta.currentWeekNumber;

      set({
        state: withRadar,
        hydrated: true,
        browserOnline: online,
        studioWeekNumber: studioWeek,
      });
    },

    setActiveTab(tab) {
      set({ activeTab: tab });
    },

    setWeltSubTab(sub) {
      set({ weltSubTab: sub });
    },

    dismissLootPopup(id) {
      set((store) => ({
        lootPopups: store.lootPopups.filter((p) => p.id !== id),
      }));
    },

    setSelectedLiveLessonId(id) {
      set({ selectedLiveLessonId: id });
    },

    setPlanungSubTab(tab) {
      set({ planungSubTab: tab });
    },

    clearGuideFocus() {
      set({ guideFocusTarget: null });
    },

    navigateWithGuide(action) {
      const next: Partial<UiSlice> = {
        activeTab: action.targetTab,
        guideFocusTarget: action.focusTarget || null,
      };
      if (action.focusTarget?.type === 'conflict' && action.focusTarget.id) {
        next.activeConflictId = action.focusTarget.id;
      }
      if (action.targetTab === 'planung') {
        next.planungSubTab =
          action.focusTarget?.type === 'grobplanung'
            ? 'grobplanung'
            : 'feinplanung';
      }
      if (action.targetTab === 'live' && action.focusTarget?.id) {
        next.selectedLiveLessonId = action.focusTarget.id;
      }
      set(next);
    },

    openLessonInLiveMode(lessonId, openEditor = false) {
      set({
        selectedLiveLessonId: lessonId,
        activeTab: 'live',
        guideFocusTarget: {
          type: 'lesson',
          id: lessonId,
          openEditor,
        },
      });
    },

    openLessonInPlanningCheck(lessonId) {
      set({
        activeTab: 'planung',
        planungSubTab: 'feinplanung',
        guideFocusTarget: lessonId
          ? { type: 'feinplanung_review', id: lessonId }
          : { type: 'feinplanung_review' },
      });
    },

    openStudentEditorInSettings() {
      set({
        activeTab: 'einstellungen',
        guideFocusTarget: {
          type: 'conflict',
          id: 'students-editor',
        },
      });
    },

    setDebriefOpen(open) {
      set({ debriefOpen: open });
    },

    setSubstitutionOpen(open) {
      set({ substitutionOpen: open });
    },

    setStudioWeekNumber(weekNumber) {
      set({ studioWeekNumber: weekNumber });
    },

    setActiveConflictId(id) {
      set({ activeConflictId: id });
    },

    showToast(msg) {
      set({ toastMessage: msg });
      if (msg) {
        setTimeout(() => {
          if (get().toastMessage === msg) {
            set({ toastMessage: null });
          }
        }, 4200);
      }
    },

    toggleDarkMode() {
      persistAndSet((prev) => {
        const darkMode = !prev.meta.darkMode;
        applyDarkClass(darkMode);
        return { ...prev, meta: { ...prev.meta, darkMode } };
      });
    },

    toggleSound() {
      persistAndSet((prev) => {
        const soundEnabled = !prev.meta.soundEnabled;
        if (soundEnabled) playSubtleCheckSound(true, 'tick');
        return { ...prev, meta: { ...prev.meta, soundEnabled } };
      });
    },

    toggleNathin() {
      persistAndSet((prev) => ({
        ...prev,
        meta: { ...prev.meta, showNathin: !prev.meta.showNathin },
      }));
    },

    setActiveDemoDate(date) {
      if (!date) return;
      persistAndSet((prev) =>
        runExam14DayRadarRule({
          ...prev,
          weeks: syncWeekStatusesForDate(prev.weeks, date),
          meta: applyDateToMeta(prev.meta, date, false),
        })
      );
      const kw = getIsoWeekNumber(date);
      get().showToast(
        `Aktives Datum umgestellt auf ${formatSwissLongDate(date)} (KW ${kw}).`
      );
    },

    useTodayDate() {
      const today = getTodayIsoDate();
      const kw = getIsoWeekNumber(today);
      persistAndSet((prev) =>
        runExam14DayRadarRule({
          ...prev,
          weeks: syncWeekStatusesForDate(prev.weeks, today),
          meta: applyDateToMeta(prev.meta, today, true),
        })
      );
      const wbs = get().state.wochenblaetter;
      const studioWeek = wbs[kw + 1] ? kw + 1 : kw;
      set({ studioWeekNumber: studioWeek });
      get().showToast(
        `Aktuelles Datum aktiv: ${formatSwissLongDate(today)} (KW ${kw}).`
      );
    },

    setExportAdapter(exportAdapter) {
      persistAndSet((prev) => ({
        ...prev,
        meta: { ...prev.meta, exportAdapter },
      }));
    },

    setDriveConfig(config) {
      persistAndSet((prev) => {
        let nextMeta: CockpitMeta = {
          ...prev.meta,
          mode: config.mode ?? prev.meta.mode,
          rootFolderId: config.rootFolderId ?? prev.meta.rootFolderId,
          googleClientId: config.googleClientId ?? prev.meta.googleClientId,
          geminiDebriefUrl: config.geminiDebriefUrl ?? prev.meta.geminiDebriefUrl,
        };
        if (
          config.mode === 'live' &&
          prev.meta.mode !== 'live' &&
          prev.meta.useRealDate !== false
        ) {
          nextMeta = applyDateToMeta(nextMeta, getTodayIsoDate(), true);
        }
        return {
          ...prev,
          meta: nextMeta,
        };
      });
    },

    toggleSimulateOffline() {
      persistAndSet((prev) => ({
        ...prev,
        meta: { ...prev.meta, simulateOffline: !prev.meta.simulateOffline },
      }));
    },

    setBrowserOnline(online) {
      set((store) => {
        const next: CockpitState = {
          ...store.state,
          sync: {
            ...store.state.sync,
            status: computeSyncStatus(store.state, online),
          },
        };
        return { browserOnline: online, state: next };
      });
    },

    async resetDemoData() {
      await clearOfflineDb();
      const fresh = applyTeacherReadinessMigration(createDemoState());
      applyDarkClass(fresh.meta.darkMode);
      set({
        state: fresh,
        studioWeekNumber: 49,
        activeConflictId: null,
      });
      get().showToast('Demo-Daten sauber auf Ausgangsstand zurückgesetzt.');
    },

    setLessonStatus(lessonId, status) {
      const sound = get().state.meta.soundEnabled;

      persistAndSet(
        (prev) => {
          const target = prev.lessons.find((l) => l.id === lessonId);
          let next: CockpitState = {
            ...prev,
            lessons: prev.lessons.map((l) =>
              l.id === lessonId ? { ...l, status } : l
            ),
          };
          if (status === 'done' && target?.status !== 'done') {
            next = applyReward(
              next,
              {
                source: 'lesson',
                baseCoins: 25,
                baseXp: 20,
                bossDamage: 12,
                label: `Lektion erledigt: ${target?.title || lessonId}`,
                questUpdates: [{ id: 'q-daily-lessons', increment: 1 }],
              },
              { popupTitle: 'Lektion abgeschlossen!' }
            ).nextState;
          } else {
            playSubtleCheckSound(sound, 'tick');
          }
          if (target?.subject === 'mi' && target.halfClass === 'HK_A') {
            next = runMiHalfClassSyncRule(next, lessonId);
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: lessonId,
          description: `Lektions-Status geändert (${lessonId} → ${status})`,
        }
      );
    },

    updateLessonFeinplanung(lessonId, patch) {
      persistAndSet(
        (prev) => ({
          ...prev,
          lessons: prev.lessons.map((l) =>
            l.id === lessonId ? { ...l, ...patch } : l
          ),
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: lessonId,
          description: `Feinplanung angepasst (${lessonId})`,
        }
      );
      get().showToast('Feinplanung im Cockpit gespeichert.');
    },

    async syncLessonToDrive(lessonId, options) {
      const { state, browserOnline, planungFolderId } = get();
      const lesson = state.lessons.find((l) => l.id === lessonId);
      if (!lesson) return;

      if (state.meta.mode === 'demo') {
        const nowIso = new Date().toISOString();
        persistAndSet((prev) => ({
          ...prev,
          lessons: prev.lessons.map((l) =>
            l.id === lessonId ? { ...l, feinplanungDriveSyncedAt: nowIso } : l
          ),
        }));
        get().showToast(
          `Demo-Sync gespeichert: Im Live-Modus wird «${lesson.title}» direkt in Google Drive & 00_Cockpit_State.json übernommen.`
        );
        return;
      }

      if (state.meta.simulateOffline || !browserOnline) {
        persistAndSet((prev) => prev, {
          actionType: 'sync_feinplanung_doc',
          targetKey: lessonId,
          description: `Feinplanung «${lesson.title}» mit Google Drive synchronisieren`,
        });
        get().showToast(
          'Offline erkannt: Feinplanung lokal gesichert & in die Drive-Queue gelegt.'
        );
        return;
      }

      set({ isSyncing: true });
      try {
        let token = getValidGoogleToken();
        if (!token) {
          const res = await requestGoogleOAuthToken(state.meta.googleClientId);
          token = res.accessToken;
        }
        const res = await syncLessonFeinplanungToDrive({
          state,
          lesson,
          accessToken: token,
          planungFolderId,
          createNewDocIfMissing: options?.createNewDocIfMissing,
        });
        const nowIso = new Date().toISOString();

        persistAndSet((prev) => {
          const updatedLessons = prev.lessons.map((l) => {
            if (l.id !== lessonId) return l;
            let nextLinks = l.links;
            if (res.docId && res.docUrl) {
              const hasFein = l.links.some((lnk) => lnk.kind === 'feinplanung');
              nextLinks = hasFein
                ? l.links.map((lnk) =>
                    lnk.kind === 'feinplanung'
                      ? { ...lnk, url: res.docUrl!, driveFileId: res.docId }
                      : lnk
                  )
                : [
                    ...l.links,
                    {
                      id: `lnk-fein-${Date.now()}`,
                      label: 'Feinplanung (Google Doc)',
                      kind: 'feinplanung' as const,
                      url: res.docUrl,
                      driveFileId: res.docId,
                    },
                  ];
            }
            return {
              ...l,
              feinplanungDocId: res.docId || l.feinplanungDocId,
              feinplanungDriveSyncedAt: nowIso,
              links: nextLinks,
            };
          });

          return {
            ...prev,
            lessons: updatedLessons,
            sync: {
              ...prev.sync,
              lastSyncedAt: nowIso,
              fileRegistry: res.updatedStateRecord
                ? {
                    ...prev.sync.fileRegistry,
                    cockpit_state: res.updatedStateRecord,
                  }
                : prev.sync.fileRegistry,
            },
          };
        });

        set({ isSyncing: false });
        get().showToast(
          res.docUpdated
            ? `Feinplanung «${lesson.title}» in Google Drive & Cockpit-State übernommen.`
            : `Feinplanung «${lesson.title}» in 00_Cockpit_State.json auf Google Drive gesichert.`
        );
      } catch (err) {
        set({ isSyncing: false });
        get().showToast(
          err instanceof Error
            ? err.message
            : 'Google Drive Feinplanungs-Sync fehlgeschlagen.'
        );
      }
    },

    async importFeinplanungFromDriveDoc(lessonId, docUrlOrId) {
      const docId = extractGoogleDocId(docUrlOrId);
      if (!docId) {
        get().showToast('Bitte eine gültige Google-Docs-URL oder Dokument-ID angeben.');
        return;
      }
      const { state } = get();
      if (state.meta.mode === 'demo') {
        persistAndSet((prev) => ({
          ...prev,
          lessons: prev.lessons.map((l) =>
            l.id === lessonId ? { ...l, feinplanungDocId: docId } : l
          ),
        }));
        get().showToast(
          `Doc-ID (${docId}) verknüpft. Im Google-Drive-Live-Modus wird der Inhalt direkt aus Drive geladen.`
        );
        return;
      }

      set({ isSyncing: true });
      try {
        let token = getValidGoogleToken();
        if (!token) {
          const res = await requestGoogleOAuthToken(state.meta.googleClientId);
          token = res.accessToken;
        }
        const text = await readGoogleDocPlainText(docId, token);
        persistAndSet((prev) => ({
          ...prev,
          lessons: prev.lessons.map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  feinplanungDocId: docId,
                  feinplanungDetails: text,
                }
              : l
          ),
        }));
        set({ isSyncing: false });
        get().showToast('Feinplanungs-Text aus Google Doc geladen.');
      } catch (err) {
        set({ isSyncing: false });
        get().showToast(
          err instanceof Error ? err.message : 'Google Doc konnte nicht gelesen werden.'
        );
      }
    },

    updateLessonReview(lessonId, patch) {
      const sound = get().state.meta.soundEnabled;
      const existing = get().state.lessons.find((l) => l.id === lessonId);
      const wasReviewed = Boolean(existing?.review?.reviewed);
      const willBeReviewed =
        patch.reviewed !== undefined ? patch.reviewed : wasReviewed;

      if (willBeReviewed && !wasReviewed) {
        playSubtleCheckSound(sound, 'complete');
      } else {
        playSubtleCheckSound(sound, 'tick');
      }

      persistAndSet(
        (prev) => {
          let next: CockpitState = {
            ...prev,
            lessons: prev.lessons.map((l) => {
              if (l.id !== lessonId) return l;
              const currentRev = l.review || getDefaultLessonReview();
              const nextRev: LessonReviewState = {
                ...currentRev,
                checklist: {
                  ...currentRev.checklist,
                  ...(patch.checklist || {}),
                },
                orgTodoNote:
                  patch.orgTodoNote !== undefined
                    ? patch.orgTodoNote
                    : currentRev.orgTodoNote,
                reviewed:
                  patch.reviewed !== undefined
                    ? patch.reviewed
                    : currentRev.reviewed,
                reviewedAt:
                  patch.reviewed === true
                    ? new Date().toISOString()
                    : patch.reviewed === false
                      ? undefined
                      : currentRev.reviewedAt,
              };
              return { ...l, review: nextRev };
            }),
          };

          if (willBeReviewed && !wasReviewed) {
            next = applyReward(
              next,
              {
                source: 'lesson',
                baseCoins: 20,
                baseXp: 15,
                bossDamage: 10,
                label: 'Feinplanung durchdacht',
                questUpdates: [{ id: 'q-weekly-feinplanung', increment: 1 }],
              },
              { popupTitle: 'Feinplanung durchdacht!' }
            ).nextState;
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `${lessonId}-review`,
          description: `Feinplanungs-Check aktualisiert (${lessonId})`,
        }
      );
    },

    updateSchoolWeek(weekNumber, patch) {
      persistAndSet(
        (prev) => ({
          ...prev,
          weeks: prev.weeks.map((w) =>
            w.weekNumber === weekNumber ? { ...w, ...patch } : w
          ),
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: `week-${weekNumber}`,
          description: `Grobplanung KW ${weekNumber} aktualisiert`,
        }
      );
    },

    generateMissingLessonsForWeek(weekNumber) {
      let addedCount = 0;
      persistAndSet(
        (prev) => {
          const week = prev.weeks.find((w) => w.weekNumber === weekNumber);
          if (!week) return prev;
          const templateLessons = buildStandardWeekLessons(week);
          const existing = prev.lessons.filter((l) => l.weekNumber === weekNumber);
          const missing = templateLessons.filter(
            (cand) =>
              !existing.some(
                (ex) =>
                  ex.weekday === cand.weekday &&
                  ex.subject === cand.subject &&
                  ex.halfClass === cand.halfClass
              )
          );
          addedCount = missing.length;
          if (missing.length === 0) return prev;
          return {
            ...prev,
            lessons: [...prev.lessons, ...missing],
          };
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `gen-kw-${weekNumber}`,
          description: `Fehlende Standard-Lektionen für KW ${weekNumber} ergänzt`,
        }
      );
      get().showToast(
        addedCount > 0
          ? `${addedCount} fehlende Lektion(en) für KW ${weekNumber} angelegt.`
          : `KW ${weekNumber} hat bereits alle 6 Standard-Slots.`
      );
    },

    addUpcomingSchoolWeek(week) {
      persistAndSet(
        (prev) => {
          if (prev.weeks.some((w) => w.weekNumber === week.weekNumber)) {
            return prev;
          }
          return {
            ...prev,
            weeks: [...prev.weeks, week].sort(
              (a, b) => a.startDate.localeCompare(b.startDate)
            ),
          };
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `add-week-${week.weekNumber}`,
          description: `Schulwoche KW ${week.weekNumber} zur Grobplanung hinzugefügt`,
        }
      );
      get().showToast(`KW ${week.weekNumber} zur Grobplanung hinzugefügt.`);
    },

    ensureWeekAndGenerateLessons(week) {
      let addedCount = 0;
      persistAndSet(
        (prev) => {
          const exists = prev.weeks.some((w) => w.weekNumber === week.weekNumber);
          const nextWeeks = exists
            ? prev.weeks
            : [...prev.weeks, week].sort((a, b) =>
                a.startDate.localeCompare(b.startDate)
              );
          const targetWeek =
            nextWeeks.find((w) => w.weekNumber === week.weekNumber) || week;
          const templateLessons = buildStandardWeekLessons(targetWeek);
          const existing = prev.lessons.filter(
            (l) => l.weekNumber === targetWeek.weekNumber
          );
          const missing = templateLessons.filter(
            (cand) =>
              !existing.some(
                (ex) =>
                  ex.weekday === cand.weekday &&
                  ex.subject === cand.subject &&
                  ex.halfClass === cand.halfClass
              )
          );
          addedCount = missing.length;
          return {
            ...prev,
            weeks: syncWeekStatusesForDate(nextWeeks, prev.meta.activeDemoDate),
            lessons: missing.length > 0 ? [...prev.lessons, ...missing] : prev.lessons,
          };
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `ensure-kw-${week.weekNumber}`,
          description: `KW ${week.weekNumber} & Standard-Lektionen angelegt`,
        }
      );
      get().showToast(
        addedCount > 0
          ? `KW ${week.weekNumber} bereit: ${addedCount} Standard-Lektion(en) zum Durchspielen angelegt.`
          : `KW ${week.weekNumber} hat bereits alle 6 Standard-Slots.`
      );
    },

    updateStudent(studentId, patch) {
      persistAndSet(
        (prev) => ({
          ...prev,
          students: prev.students.map((s) =>
            s.id === studentId ? { ...s, ...patch } : s
          ),
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: `student-${studentId}`,
          description: `Schüler-Pseudonym angepasst (${studentId})`,
        }
      );
    },

    addStudent(initials, halfClass) {
      const trimmed = initials.trim();
      if (!trimmed) return;
      persistAndSet(
        (prev) => {
          const maxNum = prev.students.reduce((max, s) => {
            const parsed = Number.parseInt(s.id.replace(/\D/g, ''), 10);
            return Number.isNaN(parsed) ? max : Math.max(max, parsed);
          }, 0);
          const nextId = `S${String(maxNum + 1).padStart(2, '0')}`;
          const nextStudent: Student = {
            id: nextId,
            initials: trimmed,
            halfClass,
            seatNumber: prev.students.length + 1,
          };
          const nextStudents = [...prev.students, nextStudent];
          return {
            ...prev,
            students: nextStudents,
            meta: {
              ...prev.meta,
              studentCount: nextStudents.length,
            },
          };
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: 'students-add',
          description: `Neues Kind hinzugefügt (${trimmed})`,
        }
      );
      get().showToast(`Pseudonym «${trimmed}» hinzugefügt.`);
    },

    deleteStudent(studentId) {
      persistAndSet(
        (prev) => {
          const filtered = prev.students
            .filter((s) => s.id !== studentId)
            .map((s, idx) => ({ ...s, seatNumber: idx + 1 }));
          return {
            ...prev,
            students: filtered,
            meta: {
              ...prev.meta,
              studentCount: filtered.length,
            },
          };
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `student-del-${studentId}`,
          description: `Kind aus Klassenliste entfernt (${studentId})`,
        }
      );
    },

    bulkUpdateStudentPseudonyms(names) {
      const cleaned = names.map((n) => n.trim()).filter(Boolean);
      if (cleaned.length === 0) return;

      persistAndSet(
        (prev) => {
          const nextStudents: Student[] = [];
          const midpoint = Math.ceil(cleaned.length / 2);

          for (let i = 0; i < cleaned.length; i += 1) {
            const existing = prev.students[i];
            if (existing) {
              nextStudents.push({
                ...existing,
                initials: cleaned[i],
                seatNumber: i + 1,
              });
            } else {
              nextStudents.push({
                id: `S${String(i + 1).padStart(2, '0')}`,
                initials: cleaned[i],
                halfClass: i < midpoint ? 'HK_A' : 'HK_B',
                seatNumber: i + 1,
              });
            }
          }

          return {
            ...prev,
            students: nextStudents,
            meta: {
              ...prev.meta,
              studentCount: nextStudents.length,
            },
          };
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: 'students-bulk',
          description: `${cleaned.length} Schüler-Pseudonyme aktualisiert`,
        }
      );
      get().showToast(`${cleaned.length} Schüler-Pseudonyme übernommen.`);
    },

    submitDebrief(parsed) {
      let earnedCoins = 45;
      persistAndSet(
        (prev) => {
          const applied = applyDebriefResult(prev, parsed);
          const reward = applyReward(
            applied,
            {
              source: 'debrief',
              baseCoins: 45,
              baseXp: 40,
              bossDamage: 18,
              label: '30-Sek.-Debrief erfasst',
              questUpdates: [{ id: 'q-daily-debrief', increment: 1 }],
            },
            { popupTitle: '30-Sek.-Debrief verarbeitet!' }
          );
          earnedCoins = reward.result.earnedCoins;
          return reward.nextState;
        },
        {
          actionType: 'sync_sheet_observations',
          targetKey: 'debrief',
          description: `30-Sek.-Debrief (${parsed.statusUpdates.length} Status, ${parsed.observations.length} Beobachtungen, ${parsed.newTasks.length} Pendenzen)`,
        }
      );
      set({ debriefOpen: false });
      get().showToast(`30-Sek.-Debrief verarbeitet (+${earnedCoins} 🪙 · +40 XP).`);
    },

    togglePendingStatus(taskId) {
      const sound = get().state.meta.soundEnabled;
      persistAndSet(
        (prev) => {
          const current = prev.pendingTasks.find((t) => t.id === taskId);
          if (!current) return prev;
          const nextStatus: LessonStatus =
            current.status === 'open'
              ? 'partial'
              : current.status === 'partial'
                ? 'done'
                : 'open';

          let next: CockpitState = {
            ...prev,
            pendingTasks: prev.pendingTasks.map((t) =>
              t.id === taskId ? { ...t, status: nextStatus } : t
            ),
            printJobs: prev.printJobs.map((j) =>
              j.linkedTaskId === taskId ? { ...j, done: nextStatus === 'done' } : j
            ),
          };
          if (nextStatus === 'done' && current.status !== 'done') {
            next = applyReward(
              next,
              {
                source: 'pendenz',
                baseCoins: 20,
                baseXp: 20,
                bossDamage: 10,
                label: `Pendenz erledigt: ${current.title}`,
                questUpdates: [{ id: 'q-daily-pendenzen', increment: 1 }],
              },
              { popupTitle: 'Pendenz abgehakt!' }
            ).nextState;
          } else {
            playSubtleCheckSound(sound, 'tick');
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: taskId,
          description: 'Pendenz-Status aktualisiert',
        }
      );
    },

    addPendingTask(task) {
      const newTask: PendingTask = {
        id: `pend-${Date.now()}`,
        title: task.title,
        category: task.category,
        dueDate: task.dueDate,
        subject: task.subject,
        status: 'open',
        source: 'Manuell im Cockpit',
        notes: task.notes,
        createdAt: new Date().toISOString(),
      };
      persistAndSet(
        (prev) =>
          syncPrintTasksToPrintJobs({
            ...prev,
            pendingTasks: [newTask, ...prev.pendingTasks],
          }),
        {
          actionType: 'save_cockpit_state',
          targetKey: 'pendingTasks',
          description: `Neue Pendenz: ${task.title}`,
        }
      );
      get().showToast(
        isPrintRelatedTask(newTask)
          ? 'Pendenz gespeichert & automatisch in den Druck-Batch übernommen.'
          : 'Pendenz gespeichert.'
      );
    },

    deletePendingTask(taskId) {
      persistAndSet(
        (prev) => ({
          ...prev,
          pendingTasks: prev.pendingTasks.filter((t) => t.id !== taskId),
          printJobs: prev.printJobs.filter((j) => j.linkedTaskId !== taskId),
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: taskId,
          description: 'Pendenz entfernt',
        }
      );
    },

    togglePrintJob(jobId) {
      const sound = get().state.meta.soundEnabled;
      persistAndSet(
        (prev) => {
          const updatedJobs = prev.printJobs.map((j) =>
            j.id === jobId ? { ...j, done: !j.done } : j
          );
          const doneCount = updatedJobs.filter((j) => j.done).length;
          const allDone = updatedJobs.length > 0 && doneCount === updatedJobs.length;
          const toggledJob = updatedJobs.find((j) => j.id === jobId);

          let nextPendingTasks = prev.pendingTasks;
          if (toggledJob?.linkedTaskId) {
            nextPendingTasks = prev.pendingTasks.map((t) =>
              t.id === toggledJob.linkedTaskId
                ? { ...t, status: toggledJob.done ? ('done' as const) : ('open' as const) }
                : t
            );
          }

          let next: CockpitState = {
            ...prev,
            pendingTasks: nextPendingTasks,
            printJobs: updatedJobs,
          };

          if (toggledJob?.done) {
            next = applyReward(
              next,
              {
                source: 'print',
                baseCoins: allDone ? 100 : 25,
                baseXp: allDone ? 60 : 15,
                baseStars: allDone ? 1 : 0,
                bossDamage: allDone ? 28 : 12,
                label: allDone
                  ? `Kompletter Druck-Batch fertig! (${toggledJob.title})`
                  : `Gedruckt: ${toggledJob.title}`,
                questUpdates: [
                  { id: 'q-daily-print-one', increment: 1 },
                  { id: 'q-weekly-print-3', increment: 1 },
                  ...(allDone ? [{ id: 'q-weekly-print-all', setValue: 1 }] : []),
                ],
              },
              {
                popupTitle: allDone ? 'Druck-Batch komplett! 🎉' : 'Druckauftrag erledigt!',
                accent: allDone ? 'emerald' : 'gold',
                extraConfetti: allDone,
              }
            ).nextState;
          } else {
            playSubtleCheckSound(sound, 'tick');
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: jobId,
          description: 'Druck-Batch aktualisiert',
        }
      );
    },

    addPrintJob(job) {
      persistAndSet(
        (prev) => ({
          ...prev,
          printJobs: [
            ...prev.printJobs,
            {
              ...job,
              id: `print-${Date.now()}`,
              tonerMode: 'sw_toner_spar',
              done: false,
            },
          ],
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: 'printJobs',
          description: `Neuer Druckauftrag: ${job.title}`,
        }
      );
    },

    updateWochenblatt(weekNumber, updated) {
      persistAndSet(
        (prev) => ({
          ...prev,
          wochenblaetter: {
            ...prev.wochenblaetter,
            [weekNumber]: {
              ...updated,
              lastModifiedInApp: new Date().toISOString(),
            },
          },
        }),
        {
          actionType: 'sync_google_doc',
          targetKey: `wochenblatt-${weekNumber}`,
          description: `Wochenblatt KW ${weekNumber} bearbeitet`,
        }
      );
    },

    moveCarryOverToNextWeek(fromWeek, rowId) {
      persistAndSet((prev) => {
        const sourceWb = prev.wochenblaetter[fromWeek];
        if (!sourceWb) return prev;

        const targetRow = sourceWb.gaRows.find((r) => r.id === rowId);
        if (!targetRow) return prev;

        const updatedSource: WochenblattDocument = {
          ...sourceWb,
          gaRows: sourceWb.gaRows.filter((r) => r.id !== rowId),
          carryOverSourceCount: Math.max(0, sourceWb.carryOverSourceCount - 1),
          lastModifiedInApp: new Date().toISOString(),
        };

        const toWeek = fromWeek + 1;
        const existingTarget = prev.wochenblaetter[toWeek];
        const nextWochenblaetter = {
          ...prev.wochenblaetter,
          [fromWeek]: updatedSource,
        };

        if (existingTarget) {
          nextWochenblaetter[toWeek] = {
            ...existingTarget,
            gaRows: [
              ...existingTarget.gaRows,
              { ...targetRow, id: `${rowId}-moved-${toWeek}`, isCarryOver: true },
            ],
            carryOverSourceCount: existingTarget.carryOverSourceCount + 1,
            lastModifiedInApp: new Date().toISOString(),
          };
        }

        return {
          ...prev,
          wochenblaetter: nextWochenblaetter,
        };
      });
      get().showToast(`Auftrag in KW ${fromWeek + 1} verschoben.`);
    },

    setAutomationRuleMode(ruleId, mode) {
      persistAndSet((prev) => ({
        ...prev,
        automationRules: prev.automationRules.map((r) =>
          r.id === ruleId ? { ...r, mode } : r
        ),
      }));
    },

    toggleAutomationRuleEnabled(ruleId) {
      persistAndSet((prev) => ({
        ...prev,
        automationRules: prev.automationRules.map((r) =>
          r.id === ruleId ? { ...r, enabled: !r.enabled } : r
        ),
      }));
    },

    approveProposal(proposalId) {
      const sound = get().state.meta.soundEnabled;
      const proposal = get().state.proposals.find((p) => p.id === proposalId);
      playSubtleCheckSound(sound, 'complete');
      if (proposal?.payload.type === 'week_close') {
        triggerSubtleConfetti();
      }

      persistAndSet(
        (prev) => {
          const withSnap = pushUndoSnapshot(
            prev,
            proposal?.title || 'Automations-Freigabe'
          );
          const snapId = withSnap.undoHistory[0]?.id;
          let next = confirmAutomationProposal(withSnap, proposalId);
          if (snapId && next.automationLogs[0]) {
            next.automationLogs = [
              { ...next.automationLogs[0], undoSnapshotId: snapId },
              ...next.automationLogs.slice(1),
            ];
          }
          next = applyReward(
            next,
            {
              source: 'week',
              baseCoins: 25,
              baseXp: 20,
              bossDamage: 12,
              label: `Freigabe: ${proposal?.title || proposalId}`,
            },
            { popupTitle: '1-Klick-Freigabe!' }
          ).nextState;
          if (proposal?.payload.type === 'week_close') {
            next = {
              ...next,
              gamification: {
                ...next.gamification,
                streakWeeks: next.gamification.streakWeeks + 1,
                weeklyBoss: spawnWeeklyBoss(next.meta.currentWeekNumber),
              },
            };
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: proposalId,
          description: `Automations-Vorschlag freigegeben (${proposal?.title || proposalId})`,
        }
      );
      get().showToast('Automation per 1-Klick-Freigabe ausgeführt.');
    },

    dismissProposal(proposalId) {
      persistAndSet((prev) => ({
        ...prev,
        proposals: prev.proposals.filter((p) => p.id !== proposalId),
      }));
    },

    triggerWeekClose() {
      const prevWeek = get().state.meta.currentWeekNumber;
      const rule2 = get().state.automationRules.find((r) => r.id === 'week_close');

      persistAndSet(
        (prev) => {
          const base =
            rule2?.mode === 'auto'
              ? pushUndoSnapshot(prev, `Wochenabschluss KW ${prevWeek}`)
              : prev;
          const snapId = base.undoHistory[0]?.id;
          let next = triggerWeekCloseRule(base);
          if (next.meta.currentWeekNumber > prevWeek) {
            next = applyReward(
              next,
              {
                source: 'week',
                baseCoins: 100,
                baseXp: 60,
                baseStars: 2,
                bossDamage: 35,
                label: `Schulwoche KW ${prevWeek} abgeschlossen!`,
                questUpdates: [{ id: 'q-weekly-close', increment: 1 }],
              },
              {
                popupTitle: `KW ${prevWeek} abgeschlossen!`,
                accent: 'emerald',
                extraConfetti: true,
              }
            ).nextState;
            next = {
              ...next,
              gamification: {
                ...next.gamification,
                streakWeeks: next.gamification.streakWeeks + 1,
                weeklyBoss: spawnWeeklyBoss(next.meta.currentWeekNumber),
              },
            };
            if (snapId && next.automationLogs[0]) {
              next.automationLogs = [
                { ...next.automationLogs[0], undoSnapshotId: snapId },
                ...next.automationLogs.slice(1),
              ];
            }
          }
          return next;
        },
        {
          actionType: 'sync_google_doc',
          targetKey: `week-close-${prevWeek}`,
          description: `Wochenabschluss KW ${prevWeek}`,
        }
      );

      if (rule2?.mode === 'auto') {
        set({ studioWeekNumber: prevWeek + 1 });
        get().showToast(`KW ${prevWeek} abgeschlossen & KW ${prevWeek + 1} aktiviert (+100 🪙 · +60 XP).`);
      } else {
        get().showToast('Wochenabschluss-Vorschlag zur 1-Klick-Freigabe erstellt.');
      }
    },

    updateRuleSettings(patch) {
      persistAndSet((prev) => {
        const updated: CockpitState = {
          ...prev,
          ruleSettings: { ...prev.ruleSettings, ...patch },
        };
        return runExam14DayRadarRule(updated);
      });
      get().showToast('Regel-Bedingungen aktualisiert.');
    },

    addCustomRule(rule) {
      persistAndSet((prev) => ({
        ...prev,
        customRules: [
          ...prev.customRules,
          { ...rule, id: `crule-${Date.now()}` },
        ],
      }));
      get().showToast(`Eigene Regel «${rule.name}» gespeichert.`);
    },

    toggleCustomRule(ruleId) {
      persistAndSet((prev) => ({
        ...prev,
        customRules: prev.customRules.map((r) =>
          r.id === ruleId ? { ...r, enabled: !r.enabled } : r
        ),
      }));
    },

    setCustomRuleMode(ruleId, mode) {
      persistAndSet((prev) => ({
        ...prev,
        customRules: prev.customRules.map((r) =>
          r.id === ruleId ? { ...r, mode } : r
        ),
      }));
    },

    deleteCustomRule(ruleId) {
      persistAndSet((prev) => ({
        ...prev,
        customRules: prev.customRules.filter((r) => r.id !== ruleId),
      }));
    },

    runCustomRuleNow(ruleId) {
      const rule = get().state.customRules.find((r) => r.id === ruleId);
      if (!rule) return;
      let didTrigger = false;
      persistAndSet((prev) => {
        const res = evaluateCustomRule(prev, rule);
        didTrigger = res.triggered;
        return res.nextState;
      });
      if (didTrigger) {
        get().showToast(
          rule.mode === 'auto'
            ? `Regel «${rule.name}» direkt ausgeführt.`
            : `Vorschlag für Regel «${rule.name}» erstellt.`
        );
      } else {
        get().showToast(`Bedingung für «${rule.name}» aktuell nicht erfüllt.`);
      }
    },

    undoAction(snapshotId) {
      persistAndSet((prev) => applyUndoSnapshot(prev, snapshotId));
      get().showToast('Aktion rückgängig gemacht.');
    },

    toggleExamMilestone(examId, step) {
      const sound = get().state.meta.soundEnabled;
      persistAndSet(
        (prev) => {
          const exam = prev.exams.find((ex) => ex.id === examId);
          const milestone = exam?.milestones.find((m) => m.step === step);
          const willComplete = milestone ? !milestone.done : false;
          let next: CockpitState = {
            ...prev,
            exams: prev.exams.map((ex) => {
              if (ex.id !== examId) return ex;
              return {
                ...ex,
                milestones: ex.milestones.map((m) =>
                  m.step === step ? { ...m, done: !m.done } : m
                ),
              };
            }),
          };
          if (willComplete) {
            next = applyReward(
              next,
              {
                source: 'exam',
                baseCoins: 15,
                baseXp: 15,
                bossDamage: 8,
                label: `Prüfungs-Meilenstein ${step} (${exam?.title || examId})`,
              },
              { popupTitle: 'Prüfungs-Meilenstein!' }
            ).nextState;
          } else {
            playSubtleCheckSound(sound, 'tick');
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: examId,
          description: `Prüfungs-Meilenstein ${step} aktualisiert`,
        }
      );
    },

    toggleExamSignature(examId, studentId) {
      const sound = get().state.meta.soundEnabled;
      playSubtleCheckSound(sound, 'tick');
      persistAndSet(
        (prev) => ({
          ...prev,
          exams: prev.exams.map((ex) => {
            if (ex.id !== examId) return ex;
            return {
              ...ex,
              signatures: {
                ...ex.signatures,
                [studentId]: !ex.signatures[studentId],
              },
            };
          }),
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: `${examId}-sig-${studentId}`,
          description: 'Unterschriften-Rücklauf aktualisiert',
        }
      );
    },

    addOrUpdateExamMakeup(examId, studentId, status, scheduledDate, note) {
      persistAndSet(
        (prev) => ({
          ...prev,
          exams: prev.exams.map((ex) => {
            if (ex.id !== examId) return ex;
            const exists = ex.absences.some((a) => a.studentId === studentId);
            const nextAbsences = exists
              ? ex.absences.map((a) =>
                  a.studentId === studentId
                    ? { ...a, status, scheduledDate, note }
                    : a
                )
              : [
                  ...ex.absences,
                  { studentId, status, scheduledDate, note },
                ];
            return { ...ex, absences: nextAbsences };
          }),
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: `${examId}-makeup-${studentId}`,
          description: 'Absenzen-/Nachhol-Status aktualisiert',
        }
      );
    },

    removeExamMakeup(examId, studentId) {
      persistAndSet((prev) => ({
        ...prev,
        exams: prev.exams.map((ex) =>
          ex.id === examId
            ? {
                ...ex,
                absences: ex.absences.filter((a) => a.studentId !== studentId),
              }
            : ex
        ),
      }));
    },

    addExam(exam) {
      const id = `exam-${Date.now()}`;
      persistAndSet(
        (prev) => {
          const milestones = EXAM_MILESTONE_LABELS.map((label, idx) => ({
            id: `ms-${idx + 1}`,
            step: idx + 1,
            label,
            done: false,
          }));
          const signatures: Record<string, boolean> = {};
          const gradeEntries: CockpitState['gradeSheets'][string]['entries'] = {};
          for (const s of prev.students) {
            signatures[s.id] = false;
            gradeEntries[s.id] = { studentId: s.id, achievedPoints: null };
          }
          const newExam: ExamItem = {
            ...exam,
            id,
            milestones,
            absences: [],
            signatures,
          };
          return runExam14DayRadarRule({
            ...prev,
            exams: [...prev.exams, newExam],
            gradeSheets: {
              ...prev.gradeSheets,
              [id]: {
                examId: id,
                maxPoints: 20,
                entries: gradeEntries,
              },
            },
          });
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: id,
          description: `Prüfung geplant: ${exam.title}`,
        }
      );
      get().showToast(`Prüfung «${exam.title}» geplant.`);
    },

    updateExam(examId, patch) {
      persistAndSet(
        (prev) =>
          runExam14DayRadarRule({
            ...prev,
            exams: prev.exams.map((ex) =>
              ex.id === examId ? { ...ex, ...patch } : ex
            ),
          }),
        {
          actionType: 'save_cockpit_state',
          targetKey: examId,
          description: `Prüfung aktualisiert (${examId})`,
        }
      );
      get().showToast('Prüfungs-Details aktualisiert.');
    },

    deleteExam(examId) {
      persistAndSet((prev) => ({
        ...prev,
        exams: prev.exams.filter((ex) => ex.id !== examId),
      }));
      get().showToast('Prüfung entfernt.');
    },

    setWeeklyCheckMark(weekNumber, studentId, mark) {
      const sound = get().state.meta.soundEnabled;
      persistAndSet(
        (prev) => {
          const weekMap = { ...(prev.weeklyChecks[weekNumber] || {}) };
          const hadMark = Boolean(weekMap[studentId]);
          weekMap[studentId] = mark;
          const completedCount = Object.values(weekMap).filter(Boolean).length;
          let next: CockpitState = {
            ...prev,
            weeklyChecks: {
              ...prev.weeklyChecks,
              [weekNumber]: weekMap,
            },
          };
          if (mark && !hadMark) {
            next = applyReward(
              next,
              {
                source: 'friday',
                baseCoins: 3,
                baseXp: 2,
                bossDamage: 2,
                label: 'Freitags-Check erfasst',
                questUpdates: [{ id: 'q-weekly-check', setValue: completedCount }],
                growWorld: false,
              },
              { skipSound: true }
            ).nextState;
          } else {
            next = grantActivityReward(next, {
              source: 'friday',
              baseCoins: 0,
              baseXp: 0,
              label: 'Freitags-Check angepasst',
              questUpdates: [{ id: 'q-weekly-check', setValue: completedCount }],
              growWorld: false,
            }).nextState;
          }
          playSubtleCheckSound(sound, 'tick');
          return next;
        },
        {
          actionType: 'sync_sheet_friday_check',
          targetKey: `friday-check-kw${weekNumber}`,
          description: `Freitags-Check KW ${weekNumber} aktualisiert`,
        }
      );
    },

    setWeeklyGaFollowUp(weekNumber, studentId, note) {
      persistAndSet(
        (prev) => ({
          ...prev,
          weeklyGaFollowUps: {
            ...(prev.weeklyGaFollowUps || {}),
            [weekNumber]: {
              ...((prev.weeklyGaFollowUps || {})[weekNumber] || {}),
              [studentId]: note,
            },
          },
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: `ga-followup-kw${weekNumber}-${studentId}`,
          description: `GA-Nachhol-HA KW ${weekNumber} für ${studentId} gespeichert`,
        }
      );
    },

    markAllRemainingOk(weekNumber) {
      persistAndSet(
        (prev) => {
          const weekMap = { ...(prev.weeklyChecks[weekNumber] || {}) };
          for (const s of prev.students) {
            if (!weekMap[s.id]) {
              weekMap[s.id] = 'OK';
            }
          }
          let next: CockpitState = {
            ...prev,
            weeklyChecks: {
              ...prev.weeklyChecks,
              [weekNumber]: weekMap,
            },
          };
          next = applyReward(
            next,
            {
              source: 'friday',
              baseCoins: 35,
              baseXp: 25,
              baseStars: 1,
              bossDamage: 15,
              label: `Freitags-Check KW ${weekNumber} komplett!`,
              questUpdates: [
                { id: 'q-weekly-check', setValue: prev.students.length },
              ],
            },
            { popupTitle: 'Freitags-Check komplett!', accent: 'emerald' }
          ).nextState;
          return next;
        },
        {
          actionType: 'sync_sheet_friday_check',
          targetKey: `friday-check-kw${weekNumber}`,
          description: `Freitags-Check KW ${weekNumber} komplett erfasst`,
        }
      );
      get().showToast('Alle offenen Kinder auf «OK» gesetzt.');
    },

    updateParentTalk(studentId, patch) {
      persistAndSet(
        (prev) => {
          const current = prev.parentTalks[studentId] || {
            studentId,
            status: 'open' as const,
            sentences: '',
          };
          const becameDone = patch.status === 'done' && current.status !== 'done';
          let next: CockpitState = {
            ...prev,
            parentTalks: {
              ...prev.parentTalks,
              [studentId]: {
                ...current,
                ...patch,
                updatedAt: new Date().toISOString(),
              },
            },
          };
          if (becameDone) {
            next = applyReward(
              next,
              {
                source: 'team',
                baseCoins: 20,
                baseXp: 15,
                bossDamage: 10,
                label: 'Elterngespräch abgeschlossen',
                questUpdates: [{ id: 'q-weekly-team', increment: 1 }],
              },
              { popupTitle: 'Elterngespräch erledigt!' }
            ).nextState;
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `parent-talk-${studentId}`,
          description: `Elterngespräch-Rückmeldung (${studentId}) aktualisiert`,
        }
      );
    },

    toggleSabinaHandover(id) {
      const sound = get().state.meta.soundEnabled;
      persistAndSet(
        (prev) => {
          const target = prev.sabinaHandovers.find((h) => h.id === id);
          const willBeDone = target ? !target.done : false;
          let next: CockpitState = {
            ...prev,
            sabinaHandovers: prev.sabinaHandovers.map((h) =>
              h.id === id ? { ...h, done: !h.done } : h
            ),
          };
          if (willBeDone) {
            next = applyReward(
              next,
              {
                source: 'team',
                baseCoins: 20,
                baseXp: 15,
                bossDamage: 10,
                label: `Sabina-Übergabe: ${target?.title || id}`,
                questUpdates: [{ id: 'q-weekly-team', increment: 1 }],
              },
              { popupTitle: 'Übergabe erledigt!' }
            ).nextState;
          } else {
            playSubtleCheckSound(sound, 'tick');
          }
          return next;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: id,
          description: 'Übergabe an Sabina aktualisiert',
        }
      );
    },

    addSabinaHandover(title, dueDate, note) {
      persistAndSet(
        (prev) => ({
          ...prev,
          sabinaHandovers: [
            {
              id: `sab-${Date.now()}`,
              title,
              dueDate,
              done: false,
              note,
            },
            ...prev.sabinaHandovers,
          ],
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: 'sabinaHandovers',
          description: `Neue Übergabe an Sabina: ${title}`,
        }
      );
    },

    deleteSabinaHandover(id) {
      persistAndSet((prev) => ({
        ...prev,
        sabinaHandovers: prev.sabinaHandovers.filter((h) => h.id !== id),
      }));
    },

    updateExamMaxPoints(examId, maxPoints) {
      const safeMax = Math.max(1, maxPoints);
      persistAndSet((prev) => {
        const sheet = prev.gradeSheets[examId] || {
          examId,
          maxPoints: safeMax,
          entries: {},
        };
        return {
          ...prev,
          gradeSheets: {
            ...prev.gradeSheets,
            [examId]: { ...sheet, maxPoints: safeMax },
          },
        };
      });
    },

    setStudentExamPoints(examId, studentId, points, absent) {
      persistAndSet(
        (prev) => {
          const sheet = prev.gradeSheets[examId] || {
            examId,
            maxPoints: 20,
            entries: {},
          };
          const prevEntry = sheet.entries[studentId] || {
            studentId,
            achievedPoints: null,
          };
          return {
            ...prev,
            gradeSheets: {
              ...prev.gradeSheets,
              [examId]: {
                ...sheet,
                entries: {
                  ...sheet.entries,
                  [studentId]: {
                    studentId,
                    achievedPoints: absent ? null : points,
                    absent: absent ?? prevEntry.absent,
                  },
                },
              },
            },
          };
        },
        {
          actionType: 'sync_sheet_grades',
          targetKey: examId,
          description: `Prüfungspunkte aktualisiert (${examId})`,
        }
      );
    },

    async exportGradesToDrive(examId) {
      const { state } = get();
      const exam = state.exams.find((e) => e.id === examId);
      const sheet = state.gradeSheets[examId];
      if (!exam || !sheet) return;

      if (state.meta.mode === 'demo') {
        persistAndSet((prev) => ({
          ...prev,
          gradeSheets: {
            ...prev.gradeSheets,
            [examId]: {
              ...prev.gradeSheets[examId],
              lastExportedAt: new Date().toISOString(),
            },
          },
        }));
        get().showToast(
          `Demo-Export: Noten für «${exam.title}» (${exam.weight}×) für Tab Pruefungen_und_Noten vorbereitet.`
        );
        return;
      }

      const sheetRecord = state.sync.fileRegistry.beurteilung_sheet;
      if (!sheetRecord) {
        get().showToast(
          'Bitte zuerst unter Drive & Einstellungen mit Google Drive verbinden.'
        );
        return;
      }

      set({ isSyncing: true });
      try {
        let token = getValidGoogleToken();
        if (!token) {
          const res = await requestGoogleOAuthToken(state.meta.googleClientId);
          token = res.accessToken;
        }
        const count = await syncGradesToSheet({
          spreadsheetId: sheetRecord.fileId,
          accessToken: token,
          exam,
          sheet,
          students: state.students,
        });
        persistAndSet((prev) => ({
          ...prev,
          gradeSheets: {
            ...prev.gradeSheets,
            [examId]: {
              ...prev.gradeSheets[examId],
              lastExportedAt: new Date().toISOString(),
            },
          },
        }));
        set({ isSyncing: false });
        get().showToast(
          `${count} Einträge in Tab «Pruefungen_und_Noten» exportiert.`
        );
      } catch (err) {
        set({ isSyncing: false });
        get().showToast(
          err instanceof Error ? err.message : 'Sheets-Export fehlgeschlagen.'
        );
      }
    },

    claimQuest(questId) {
      const sound = get().state.meta.soundEnabled;
      let outcome = { claimed: false, coins: 0, xp: 0, stars: 0, leveledUp: false };
      persistAndSet(
        (prev) => {
          const res = claimQuestReward(prev, questId);
          outcome = res;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `quest-claim-${questId}`,
          description: 'Quest-Belohnung eingesammelt',
        }
      );
      if (outcome.claimed) {
        playSubtleCheckSound(sound, outcome.leveledUp ? 'levelup' : 'quest');
        triggerSubtleConfetti(outcome.leveledUp ? 'gold' : 'celebration');
        pushLootPopup({
          title: 'Quest-Loot abgeholt!',
          coins: outcome.coins,
          stars: outcome.stars || undefined,
          xp: outcome.xp,
          accent: 'emerald',
        });
      }
    },

    claimBossChest() {
      const sound = get().state.meta.soundEnabled;
      let outcome = { claimed: false, coins: 0, xp: 0, stars: 0 };
      persistAndSet(
        (prev) => {
          const res = claimWeeklyBossChest(prev);
          outcome = res;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: 'boss-chest',
          description: 'Wochen-Boss-Truhe geöffnet',
        }
      );
      if (outcome.claimed) {
        playSubtleCheckSound(sound, 'levelup');
        triggerSubtleConfetti('gold');
        pushLootPopup({
          title: 'Boss-Schatztruhe geöffnet!',
          coins: outcome.coins,
          stars: outcome.stars,
          xp: outcome.xp,
          accent: 'gold',
        });
      }
    },

    buildStructure(tileIndex, kind) {
      const sound = get().state.meta.soundEnabled;
      let ok = false;
      let reason: string | undefined;
      persistAndSet(
        (prev) => {
          const res = buildWorldStructure(prev, tileIndex, kind);
          ok = res.ok;
          reason = res.reason;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `world-build-${tileIndex}`,
          description: `Bauwerk errichtet (${kind})`,
        }
      );
      if (ok) {
        playSubtleCheckSound(sound, 'shop');
        get().showToast('Neues Bauwerk auf deiner Insel errichtet!');
      } else if (reason) {
        get().showToast(reason);
      }
    },

    upgradeStructure(tileIndex) {
      const sound = get().state.meta.soundEnabled;
      let ok = false;
      let reason: string | undefined;
      persistAndSet(
        (prev) => {
          const res = upgradeWorldStructure(prev, tileIndex);
          ok = res.ok;
          reason = res.reason;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `world-upgrade-${tileIndex}`,
          description: 'Bauwerk ausgebaut',
        }
      );
      if (ok) {
        playSubtleCheckSound(sound, 'quest');
        triggerSubtleConfetti('subtle');
        get().showToast('Bauwerk erfolgreich ausgebaut!');
      } else if (reason) {
        get().showToast(reason);
      }
    },

    removeStructure(tileIndex) {
      const sound = get().state.meta.soundEnabled;
      let refunded = 0;
      persistAndSet((prev) => {
        const res = removeWorldStructure(prev, tileIndex);
        refunded = res.refundedCoins;
        return res.nextState;
      });
      if (refunded > 0) {
        playSubtleCheckSound(sound, 'tick');
        get().showToast(`Feld geräumt (+${refunded} 🪙 Erstattung).`);
      }
    },

    harvestWorldTile(tileIndex) {
      const sound = get().state.meta.soundEnabled;
      let harvested = false;
      let coins = 0;
      let stars = 0;
      persistAndSet(
        (prev) => {
          const res = harvestTile(prev, tileIndex);
          harvested = res.harvested;
          coins = res.coins;
          stars = res.stars;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `harvest-${tileIndex}`,
          description: 'Insel-Ernte eingesammelt',
        }
      );
      if (harvested) {
        playSubtleCheckSound(sound, 'harvest');
        pushLootPopup({
          title: 'Ernte eingesammelt!',
          coins,
          stars: stars || undefined,
          accent: 'gold',
        });
      }
    },

    harvestAllWorldTiles() {
      const sound = get().state.meta.soundEnabled;
      let count = 0;
      let totalCoins = 0;
      let totalStars = 0;
      persistAndSet(
        (prev) => {
          const res = harvestAllTiles(prev);
          count = res.count;
          totalCoins = res.totalCoins;
          totalStars = res.totalStars;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: 'harvest-all',
          description: 'Alle Ernten eingesammelt',
        }
      );
      if (count > 0) {
        playSubtleCheckSound(sound, 'harvest');
        triggerSubtleConfetti('gold');
        pushLootPopup({
          title: `${count} Ernten eingesammelt!`,
          coins: totalCoins,
          stars: totalStars || undefined,
          accent: 'gold',
        });
      }
    },

    buyReward(rewardId) {
      const sound = get().state.meta.soundEnabled;
      let ok = false;
      let title = '';
      let reason: string | undefined;
      persistAndSet(
        (prev) => {
          const res = buyRealLifeReward(prev, rewardId);
          ok = res.ok;
          reason = res.reason;
          title = res.voucher?.title || '';
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `buy-reward-${rewardId}`,
          description: 'Reallife-Belohnung freigeschaltet',
        }
      );
      if (ok) {
        playSubtleCheckSound(sound, 'levelup');
        triggerSubtleConfetti('celebration');
        get().showToast(`Gutschein freigeschaltet: «${title}»! Du findest ihn unter Meine Gutscheine.`);
      } else if (reason) {
        get().showToast(reason);
      }
    },

    redeemRewardVoucher(voucherId, reflectionNote) {
      const sound = get().state.meta.soundEnabled;
      let ok = false;
      persistAndSet(
        (prev) => {
          const res = redeemVoucher(prev, voucherId, reflectionNote);
          ok = res.ok;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `redeem-${voucherId}`,
          description: 'Reallife-Belohnung eingelöst',
        }
      );
      if (ok) {
        playSubtleCheckSound(sound, 'blessing');
        triggerSubtleConfetti('gold');
        get().showToast('Wunderbar! Geniesse deine verdiente Belohnung im echten Leben!');
      }
    },

    addCustomReward(params) {
      persistAndSet(
        (prev) => addCustomRealLifeReward(prev, params),
        {
          actionType: 'save_cockpit_state',
          targetKey: 'custom-reward',
          description: `Eigene Belohnung erstellt: ${params.title}`,
        }
      );
      get().showToast(`Eigene Belohnung «${params.title}» im Shop gespeichert.`);
    },

    deleteCustomReward(rewardId) {
      persistAndSet((prev) => deleteCustomRealLifeReward(prev, rewardId));
    },

    pinRewardGoal(rewardId) {
      persistAndSet((prev) => setPinnedReward(prev, rewardId));
      get().showToast(
        rewardId
          ? 'Sparziel im Cockpit & Sidebar angepinnt.'
          : 'Sparziel-Pin entfernt.'
      );
    },

    updateChfSettings(patch) {
      persistAndSet((prev) => updateChfTrackerSettings(prev, patch));
    },

    updateAvatar(patch) {
      persistAndSet((prev) => ({
        ...prev,
        gamification: {
          ...prev.gamification,
          avatar: { ...prev.gamification.avatar, ...patch },
        },
      }));
    },

    buyAndEquipCosmetic(cosmeticId) {
      const sound = get().state.meta.soundEnabled;
      let ok = false;
      let reason: string | undefined;
      persistAndSet((prev) => {
        const res = buyCosmeticItem(prev, cosmeticId);
        ok = res.ok;
        reason = res.reason;
        return res.nextState;
      });
      if (ok) {
        playSubtleCheckSound(sound, 'shop');
        get().showToast('Stil freigeschaltet & direkt ausgerüstet!');
      } else if (reason) {
        get().showToast(reason);
      }
    },

    equipCosmetic(cosmeticId) {
      const sound = get().state.meta.soundEnabled;
      playSubtleCheckSound(sound, 'tick');
      persistAndSet((prev) => equipCosmeticItem(prev, cosmeticId));
    },

    buyAndEquipTheme(themeId) {
      const sound = get().state.meta.soundEnabled;
      let ok = false;
      let reason: string | undefined;
      persistAndSet((prev) => {
        const res = buyWorldTheme(prev, themeId);
        ok = res.ok;
        reason = res.reason;
        return res.nextState;
      });
      if (ok) {
        playSubtleCheckSound(sound, 'levelup');
        triggerSubtleConfetti('celebration');
        get().showToast('Neues Welt-Thema aktiviert!');
      } else if (reason) {
        get().showToast(reason);
      }
    },

    equipTheme(themeId) {
      const sound = get().state.meta.soundEnabled;
      playSubtleCheckSound(sound, 'tick');
      persistAndSet((prev) => equipWorldTheme(prev, themeId));
    },

    claimDailyBlessingAction() {
      const sound = get().state.meta.soundEnabled;
      const dateIso = get().state.meta.activeDemoDate;
      let claimed = false;
      let coins = 0;
      let stars = 0;
      persistAndSet(
        (prev) => {
          const res = claimDailyBlessing(prev, dateIso);
          claimed = !res.alreadyClaimed;
          coins = res.coins;
          stars = res.stars;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `blessing-${dateIso}`,
          description: 'Morgen-Segen abgeholt',
        }
      );
      if (claimed) {
        playSubtleCheckSound(sound, 'blessing');
        pushLootPopup({
          title: 'Morgen-Segen empfangen 🕊️',
          coins,
          stars,
          xp: 15,
          accent: 'sky',
        });
      } else {
        get().showToast('Heutigen Segens-Impuls bereits abgeholt.');
      }
    },

    addGratitudeEntryAction(text, kind = 'gratitude') {
      const sound = get().state.meta.soundEnabled;
      const dateIso = get().state.meta.activeDemoDate;
      let coins = 0;
      let stars = 0;
      persistAndSet(
        (prev) => {
          const res = addGratitudeEntry(prev, text, dateIso, kind);
          coins = res.earnedCoins;
          stars = res.earnedStars;
          return res.nextState;
        },
        {
          actionType: 'save_cockpit_state',
          targetKey: `gratitude-${dateIso}`,
          description: 'Dankbarkeits-Eintrag hinzugefügt',
        }
      );
      if (coins > 0 || stars > 0) {
        playSubtleCheckSound(sound, 'blessing');
        pushLootPopup({
          title: 'Dankbarkeits-Moment geteilt 🙏',
          coins,
          stars,
          xp: 15,
          accent: 'emerald',
        });
      } else {
        playSubtleCheckSound(sound, 'tick');
        get().showToast('In deinem Dankbarkeits-Tagebuch gespeichert.');
      }
    },

    completeSelfcareQuestAction() {
      persistAndSet(
        (prev) =>
          applyReward(
            prev,
            {
              source: 'faith',
              baseCoins: 20,
              baseXp: 15,
              bossDamage: 8,
              label: 'Bewusste Pause ohne Bildschirm',
              questUpdates: [{ id: 'q-daily-selfcare', setValue: 1 }],
            },
            { popupTitle: 'Achtsame Pause genossen 🌿', accent: 'emerald' }
          ).nextState
      );
    },

    addCustomVerseAction(reference, text) {
      if (!reference.trim() || !text.trim()) return;
      persistAndSet((prev) => ({
        ...prev,
        gamification: {
          ...prev.gamification,
          customVerses: [
            {
              id: `cverse-${Date.now()}`,
              reference: reference.trim(),
              text: text.trim(),
            },
            ...prev.gamification.customVerses,
          ],
        },
      }));
      get().showToast('Eigenen Bibelvers zu deinen Impulsen hinzugefügt.');
    },

    addCustomQuestAction(title, coinReward, category = 'custom') {
      persistAndSet((prev) => addCustomQuest(prev, title, coinReward, category));
      get().showToast(`Eigene Quest «${title}» erstellt.`);
    },

    completeCustomQuestAction(questId) {
      const sound = get().state.meta.soundEnabled;
      let earnedCoins = 0;
      persistAndSet((prev) => {
        const res = completeCustomQuest(prev, questId);
        earnedCoins = res.earnedCoins;
        return res.nextState;
      });
      if (earnedCoins > 0) {
        playSubtleCheckSound(sound, 'quest');
        pushLootPopup({
          title: 'Eigene Quest erfüllt! ⭐',
          coins: earnedCoins,
          accent: 'emerald',
        });
      }
    },

    deleteCustomQuestAction(questId) {
      persistAndSet((prev) => deleteCustomQuest(prev, questId));
    },

    resetDailyQuestsAction() {
      persistAndSet((prev) => resetDailyQuests(prev));
      get().showToast('Tages-Quests für heute frisch gestartet.');
    },

    resetWeeklyQuestsAction() {
      persistAndSet((prev) => resetWeeklyQuests(prev));
      get().showToast('Wochen-Quests zurückgesetzt.');
    },

    resetGamificationToZero() {
      persistAndSet(
        (prev) => ({
          ...prev,
          gamification: createFreshGamificationState(
            prev.meta.currentWeekNumber,
            prev.meta.teacherPrimary
          ),
        }),
        {
          actionType: 'save_cockpit_state',
          targetKey: 'gamification-reset',
          description: 'Gamification sauber auf Level 0 / 0 Coins zurückgesetzt',
        }
      );
      get().showToast('Alles auf Null zurückgesetzt: Level 0 · 0 Coins · frischer Start!');
    },

    async connectAndDiscoverDrive() {
      await get().refreshFromDrive();
    },

    async refreshFromDrive() {
      const currentState = get().state;
      const isInitialConnect = currentState.meta.mode !== 'live';
      if (!currentState.meta.rootFolderId.trim()) {
        get().showToast(
          'Bitte zuerst die Google Drive Hauptordner-ID unter Drive & Einstellungen eintragen.'
        );
        return;
      }
      set({ isSyncing: true });
      try {
        let token = getValidGoogleToken();
        if (!token) {
          const res = await requestGoogleOAuthToken(
            currentState.meta.googleClientId
          );
          token = res.accessToken;
        }
        const discovered = await discoverDriveWorkspace(
          currentState.meta.rootFolderId,
          token
        );

        const latestLocal = get().state;
        const externalChanges = detectExternalDriveChanges(
          latestLocal.sync.fileRegistry,
          discovered.fileRegistry
        );

        let remoteState: Partial<CockpitState> | null = null;
        if (discovered.fileRegistry.cockpit_state?.fileId) {
          try {
            remoteState = await loadCockpitStateFromDrive(
              discovered.fileRegistry.cockpit_state.fileId,
              token
            );
          } catch {
            remoteState = null;
          }
        }

        let queueBlockedRemoteLoad = false;
        set((store) => {
          const local = store.state;
          const defaults = createDemoState();
          let baseState = local;

          if (remoteState) {
            const localTs = new Date(local.meta.lastUpdated || 0).getTime();
            const remoteTs = new Date(remoteState.meta?.lastUpdated || 0).getTime();
            const hasEmptyQueue = local.sync.offlineQueue.length === 0;
            if (hasEmptyQueue && (!isInitialConnect || remoteTs > localTs)) {
              baseState = mergeRemoteCockpitState(remoteState, local, defaults);
            } else if (!hasEmptyQueue && remoteTs > localTs) {
              queueBlockedRemoteLoad = true;
            }
          }

          let nextMeta: CockpitMeta = {
            ...baseState.meta,
            mode: 'live',
          };
          if (nextMeta.useRealDate !== false) {
            nextMeta = applyDateToMeta(nextMeta, getTodayIsoDate(), true);
          }

          const migratedBase = applyTeacherReadinessMigration({
            ...baseState,
            meta: nextMeta,
          });
          const withRadar = syncPrintTasksToPrintJobs(
            runExam14DayRadarRule({
              ...migratedBase,
              sync: {
                ...migratedBase.sync,
                lastSyncedAt: new Date().toISOString(),
                fileRegistry: {
                  ...migratedBase.sync.fileRegistry,
                  ...discovered.fileRegistry,
                },
              },
            })
          );
          withRadar.sync.status = computeSyncStatus(
            withRadar,
            store.browserOnline
          );
          saveStateToOfflineDb(withRadar).catch(() => {});

          const nextWeek = withRadar.meta.currentWeekNumber + 1;
          const studioWeek = withRadar.wochenblaetter[nextWeek]
            ? nextWeek
            : withRadar.meta.currentWeekNumber;

          return {
            state: withRadar,
            isSyncing: false,
            studioWeekNumber: studioWeek,
            planungFolderId: discovered.planungFolderId,
            wochenblattFolderId: discovered.wochenblattFolderId,
            driveFolderLinks: discovered.folderLinks,
            driveExternalUpdates: externalChanges,
            discoveredFeinplanungDocs: discovered.feinplanungDocs,
          };
        });

        const count = Object.keys(discovered.fileRegistry).length;
        const activeNow = get().state.meta;
        if (queueBlockedRemoteLoad) {
          get().showToast(
            'In Drive liegt ein neuerer Stand, aber es gibt noch lokale Änderungen in der Queue. Bitte zuerst Queue synchronisieren.'
          );
        } else if (externalChanges.length > 0) {
          get().showToast(
            `Drive aktualisiert: ${externalChanges.length} geänderte Datei(en) erkannt (z. B. durch Gemini).`
          );
        } else if (isInitialConnect) {
          get().showToast(
            `Google Drive verbunden: ${count} Datei(en) · Stand ${formatSwissLongDate(activeNow.activeDemoDate)} (KW ${activeNow.currentWeekNumber}).`
          );
        } else {
          get().showToast(
            `Drive-Stand aktuell (${formatSwissLongDate(activeNow.activeDemoDate)} · KW ${activeNow.currentWeekNumber}).`
          );
        }
      } catch (err) {
        set({ isSyncing: false });
        get().showToast(
          err instanceof Error
            ? err.message
            : 'Drive-Aktualisierung fehlgeschlagen.'
        );
      }
    },

    dismissDriveExternalUpdates() {
      set({ driveExternalUpdates: [] });
    },

    async syncWochenblattToDrive(weekNumber) {
      const { state, browserOnline, wochenblattFolderId } = get();
      if (state.meta.mode === 'demo') {
        get().showToast(
          `Demo-Vorschau: Google Docs API Requests für KW ${weekNumber} generiert (kein Drive-Schreibzugriff im Demo-Modus).`
        );
        return;
      }
      if (state.meta.simulateOffline || !browserOnline) {
        persistAndSet((prev) => prev, {
          actionType: 'sync_google_doc',
          targetKey: `wochenblatt-${weekNumber}`,
          description: `Wochenblatt KW ${weekNumber} in Google Docs schreiben`,
        });
        get().showToast('Offline erkannt: Wochenblatt-Sync in Offline-Queue gespeichert.');
        return;
      }

      set({ isSyncing: true });
      try {
        let token = getValidGoogleToken();
        if (!token) {
          const res = await requestGoogleOAuthToken(state.meta.googleClientId);
          token = res.accessToken;
        }
        const result = await syncWochenblattToGoogleDoc({
          state,
          weekNumber,
          accessToken: token,
          wochenblattFolderId,
        });
        if (result.conflict) {
          const conflict = result.conflict;
          set((store) => {
            const next: CockpitState = {
              ...store.state,
              sync: {
                ...store.state.sync,
                status: 'conflict',
                conflicts: [conflict, ...store.state.sync.conflicts],
              },
            };
            saveStateToOfflineDb(next).catch(() => {});
            return {
              state: next,
              isSyncing: false,
              activeConflictId: conflict.id,
            };
          });
          get().showToast('Konfliktschutz ausgelöst: Dokument wurde in Drive geändert.');
          return;
        }
        if (result.record) {
          const rec = result.record;
          set((store) => {
            const next: CockpitState = {
              ...store.state,
              sync: {
                ...store.state.sync,
                lastSyncedAt: new Date().toISOString(),
                fileRegistry: {
                  ...store.state.sync.fileRegistry,
                  wochenblatt: rec,
                },
              },
            };
            next.sync.status = computeSyncStatus(next, store.browserOnline);
            saveStateToOfflineDb(next).catch(() => {});
            return { state: next, isSyncing: false };
          });
          get().showToast(`Wochenblatt KW ${weekNumber} sauber in Google Docs gespeichert.`);
        }
      } catch (err) {
        set({ isSyncing: false });
        get().showToast(
          err instanceof Error ? err.message : 'Google Docs Sync fehlgeschlagen.'
        );
      }
    },

    async flushOfflineQueue() {
      const { state, browserOnline, planungFolderId } = get();
      if (state.meta.simulateOffline || !browserOnline) {
        get().showToast('Keine Verbindung – Queue wartet bis zur nächsten Synchronisation.');
        return;
      }
      if (state.meta.mode === 'demo') {
        persistAndSet((prev) => ({
          ...prev,
          sync: {
            ...prev.sync,
            offlineQueue: [],
            lastSyncedAt: new Date().toISOString(),
          },
        }));
        get().showToast('Demo-Queue erfolgreich geleert und synchronisiert.');
        return;
      }

      set({ isSyncing: true });
      try {
        let token = getValidGoogleToken();
        if (!token) {
          const res = await requestGoogleOAuthToken(state.meta.googleClientId);
          token = res.accessToken;
        }
        const res = await flushLiveSyncQueue({
          state,
          accessToken: token,
          planungFolderId,
        });
        set((store) => {
          const next: CockpitState = {
            ...store.state,
            observations: store.state.observations.map((o) =>
              res.syncedObservationIds.includes(o.id)
                ? { ...o, syncedToSheet: true }
                : o
            ),
            sync: {
              ...store.state.sync,
              offlineQueue: [],
              lastSyncedAt: new Date().toISOString(),
              fileRegistry: res.updatedStateRecord
                ? {
                    ...store.state.sync.fileRegistry,
                    cockpit_state: res.updatedStateRecord,
                  }
                : store.state.sync.fileRegistry,
            },
          };
          next.sync.status = computeSyncStatus(next, store.browserOnline);
          saveStateToOfflineDb(next).catch(() => {});
          saveQueueToOfflineDb([]).catch(() => {});
          return { state: next, isSyncing: false };
        });
        get().showToast('Alle ausstehenden Änderungen mit Google Drive synchronisiert.');
      } catch (err) {
        set({ isSyncing: false });
        get().showToast(
          err instanceof Error ? err.message : 'Queue-Sync fehlgeschlagen.'
        );
      }
    },

    simulateDemoConflict() {
      const conflict: SyncConflict = {
        id: `conflict-demo-${Date.now()}`,
        fileKey: 'wochenblatt',
        fileName: `Wochenblatt_KW${get().studioWeekNumber}_5Kl_Plaenke`,
        fileId: 'demo-doc-id',
        lastKnownModifiedTime: '2026-11-26T14:00:00.000Z',
        driveModifiedTime: '2026-11-26T17:32:00.000Z',
        driveSummary:
          'Manuelle Änderung in Google Drive erkannt (17:32 Uhr): Hinweis im Feld «Wichtige Infos» wurde direkt im Doc ergänzt.',
        cockpitSummary:
          'Aktueller Cockpit-Entwurf mit Übertrag aus dem 30-Sek.-Debrief.',
        detectedAt: new Date().toISOString(),
      };

      set((store) => {
        const next: CockpitState = {
          ...store.state,
          sync: {
            ...store.state.sync,
            status: 'conflict',
            conflicts: [conflict, ...store.state.sync.conflicts],
          },
        };
        saveStateToOfflineDb(next).catch(() => {});
        return { state: next, activeConflictId: conflict.id };
      });
    },

    async resolveConflict(conflictId, strategy) {
      const { state, wochenblattFolderId } = get();
      const conflict = state.sync.conflicts.find((c) => c.id === conflictId);
      if (!conflict) return;

      if (state.meta.mode === 'live') {
        const token = getValidGoogleToken();
        if (token) {
          if (strategy === 'use_cockpit') {
            await syncWochenblattToGoogleDoc({
              state,
              weekNumber: get().studioWeekNumber,
              accessToken: token,
              wochenblattFolderId,
              forceOverwrite: true,
            });
          } else if (strategy === 'create_copy') {
            await resolveConflictWithCopy({ conflict, accessToken: token });
          }
        }
      }

      const labels = {
        use_drive: 'Manuelle Änderung aus Google Drive übernommen.',
        use_cockpit: 'Dokument mit dem aktuellen Cockpit-Stand überschrieben.',
        create_copy: 'Sichere Kopie in Google Drive erstellt (Original unverändert).',
      };

      persistAndSet((prev) => {
        const remaining = prev.sync.conflicts.filter((c) => c.id !== conflictId);
        return {
          ...prev,
          automationLogs: [
            {
              id: `log-conf-${Date.now()}`,
              timestamp: new Date().toISOString(),
              ruleId: 'sync',
              summary: `Konflikt gelöst (${conflict.fileName}): ${labels[strategy]}`,
              mode: 'manual',
            },
            ...prev.automationLogs,
          ],
          sync: {
            ...prev.sync,
            conflicts: remaining,
            lastSyncedAt: new Date().toISOString(),
          },
        };
      });
      set({ activeConflictId: null });
      get().showToast(labels[strategy]);
    },
  };
});
