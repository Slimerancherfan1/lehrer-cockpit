import type {
  AutomationLogEntry,
  AutomationProposal,
  AutomationRuleId,
  CockpitState,
  ExamItem,
  LessonSlot,
  PrintJob,
  WochenblattDocument,
  WochenblattTaskRow,
} from '../../types/cockpit';
import type { ParsedDebriefResult } from '../debrief/debriefParser';
import { SUBJECTS } from '../../data/constants';
import { diffDays, formatSwissDateShort, parseIsoDate, toIsoDate } from '../../utils/swissDate';
import { syncPrintTasksToPrintJobs } from '../print/printSync';

export interface ExamTopicGuarantee {
  ok: boolean;
  totalRequired: number;
  completedCount: number;
  pendingLessons: LessonSlot[];
}

export function evaluateExamStoffGarantie(
  exam: ExamItem,
  lessons: LessonSlot[]
): ExamTopicGuarantee {
  if (!exam.requiredLessonIds || exam.requiredLessonIds.length === 0) {
    return { ok: true, totalRequired: 0, completedCount: 0, pendingLessons: [] };
  }
  const matched = exam.requiredLessonIds
    .map((id) => lessons.find((l) => l.id === id))
    .filter((l): l is LessonSlot => Boolean(l));

  const pendingLessons = matched.filter((l) => l.status !== 'done');
  return {
    ok: pendingLessons.length === 0,
    totalRequired: matched.length,
    completedCount: matched.length - pendingLessons.length,
    pendingLessons,
  };
}

function getRuleMode(state: CockpitState, ruleId: AutomationRuleId) {
  const rule = state.automationRules.find((r) => r.id === ruleId);
  return {
    enabled: rule ? rule.enabled : true,
    mode: rule ? rule.mode : 'preview_confirm',
  };
}

function makeLog(
  ruleId: AutomationLogEntry['ruleId'],
  summary: string,
  mode: 'auto' | 'confirmed' | 'manual'
): AutomationLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ruleId,
    summary,
    mode,
  };
}

function buildDefaultNextWeekWochenblatt(
  state: CockpitState,
  targetWeek: number,
  carryOverItems: Array<{ subject: LessonSlot['subject']; title: string; taskText: string }>
): WochenblattDocument {
  const existing = state.wochenblaetter[targetWeek];
  const weekObj = state.weeks.find((w) => w.weekNumber === targetWeek);
  const weekLessons = state.lessons.filter((l) => l.weekNumber === targetWeek);

  if (existing) {
    const updatedGaRows = [...existing.gaRows];
    let addedCount = 0;

    for (const item of carryOverItems) {
      const carryLine = `Übertrag: ${item.taskText}`;
      const rowIdx = updatedGaRows.findIndex((r) => r.subject === item.subject);
      if (rowIdx >= 0) {
        const row = updatedGaRows[rowIdx];
        if (!row.tasks.some((t) => t.includes(item.taskText))) {
          updatedGaRows[rowIdx] = {
            ...row,
            isCarryOver: true,
            tasks: [carryLine, ...row.tasks],
          };
          addedCount += 1;
        }
      } else {
        updatedGaRows.push({
          id: `wb${targetWeek}-carry-${item.subject}-${Date.now()}`,
          subject: item.subject,
          subjectShort: `${SUBJECTS[item.subject].printLabel} ●`,
          timingLabel: 'Übertrag',
          topicTitle: item.title,
          basisText: 'Angefangene Aufgabe beenden',
          tasks: [carryLine],
          isCarryOver: true,
        });
        addedCount += 1;
      }
    }

    return {
      ...existing,
      gaRows: updatedGaRows,
      carryOverSourceCount: existing.carryOverSourceCount + addedCount,
      lastModifiedInApp: new Date().toISOString(),
    };
  }

  // Neues Wochenblatt aus Lektionen der Zielwoche generieren
  const gaRows: WochenblattTaskRow[] = [];
  const eaRows: WochenblattTaskRow[] = [];

  for (const subject of ['franzoesisch', 'mi', 'deutsch', 'nmg'] as const) {
    const subjLessons = weekLessons.filter((l) => l.subject === subject);
    const carryForSubj = carryOverItems.filter((c) => c.subject === subject);
    if (subjLessons.length === 0 && carryForSubj.length === 0) continue;

    const first = subjLessons[0];
    const tasks = [
      ...carryForSubj.map((c) => `Übertrag: ${c.taskText}`),
      ...subjLessons.map((l, idx) => `${idx + 1}. ${l.gaTask}`),
    ];

    gaRows.push({
      id: `wb${targetWeek}-ga-${subject}`,
      subject,
      subjectShort: `${SUBJECTS[subject].printLabel} ●`,
      timingLabel: subjLessons.map((l) => l.weekday).join(' & ') || 'Freitag',
      topicTitle: first?.title || `${SUBJECTS[subject].name} Wochenprogramm`,
      basisText: first?.basisTask || 'Grundlage sichern',
      tasks,
      isCarryOver: carryForSubj.length > 0,
    });

    if (first?.eaTask) {
      eaRows.push({
        id: `wb${targetWeek}-ea-${subject}`,
        subject,
        subjectShort: `${SUBJECTS[subject].printLabel} ★`,
        timingLabel: '40 Min.',
        topicTitle: first.eaTask,
        basisText: 'Zusatz nach erledigtem ● GA',
        tasks: [`1. ${first.eaTask}`],
      });
    }
  }

  return {
    weekNumber: targetWeek,
    dateRangeLabel: weekObj?.label || `KW ${targetWeek}`,
    weekGoal: weekObj?.weekGoal || `Wochenziel KW ${targetWeek}`,
    gaRows,
    eaRows,
    haBox: weekObj?.haFocus || '4-Säulen-Hausaufgaben (10–15 Min. täglich).',
    importantInfos: [
      'Wochenblatt am Freitag sauber mit den erledigten Haken und Unterschriften vorweisen.',
    ],
    nextWeekPreview: {
      exams: 'Aktuelle Termine im Prüfungs-Radar beachten.',
      topics: 'Fortsetzung laut Quartalsplanung.',
      specials: weekObj?.specialNote || 'Regulärer Stundenplan Mo/Fr.',
    },
    riddle: 'Welche Zahl wird kleiner, wenn man sie auf den Kopf stellt? (9 → 6)',
    funFact: 'Die Sprache Französisch wird in über 29 Ländern als Amtssprache gesprochen.',
    includeNathin: state.meta.showNathin,
    carryOverSourceCount: carryOverItems.length,
    lastModifiedInApp: new Date().toISOString(),
  };
}

/**
 * Regel 1 + Regel 3 nach 30-Sek.-Debrief:
 * - Aktualisiert Lektions-Status (✅ / ⏳ / ⭕)
 * - Schreibt Beobachtungen ins Sheet-Modell
 * - Legt neue Pendenzen an
 * - Schlägt ⏳/⭕-Aufgaben als Übertrag in KW + 1 vor (oder wendet direkt an)
 * - Triggert bei M&I HK A automatisch Regel 3 (HK A -> HK B Sync)
 */
export function applyDebriefResult(
  state: CockpitState,
  parsed: ParsedDebriefResult
): CockpitState {
  const nowIso = new Date().toISOString();
  const nextLessons = state.lessons.map((l) => ({ ...l }));
  const carryOverItems: Array<{
    lessonId: string;
    subject: LessonSlot['subject'];
    title: string;
    taskText: string;
    status: LessonSlot['status'];
  }> = [];

  let touchedMiHkA = false;
  let miHkASourceId = '';

  const selectedUpdates = parsed.statusUpdates.filter((u) => u.selected);

  for (const upd of selectedUpdates) {
    const idx = nextLessons.findIndex((l) => l.id === upd.lessonId);
    if (idx >= 0) {
      const target = nextLessons[idx];
      if (upd.scope === 'EA' && upd.newStatus === 'partial') {
        // GA kann erledigt sein, EA nur halb -> als weiterverwendbaren Übertrag vermerken
        const alreadyDoneGa = selectedUpdates.some(
          (other) => other.lessonId === upd.lessonId && other.scope === 'GA' && other.newStatus === 'done'
        );
        target.status = alreadyDoneGa ? 'done' : 'partial';
        target.carryOverNote = `★ EA teilweise gelöst (${target.eaTask})`;
        target.notes = `${target.notes ? target.notes + ' · ' : ''}★ EA nur halb gelöst (weiterverwendbar).`;
        carryOverItems.push({
          lessonId: target.id,
          subject: target.subject,
          title: target.title,
          taskText: target.eaTask,
          status: 'partial',
        });
      } else {
        target.status = upd.newStatus;
        if (upd.newStatus === 'partial' || upd.newStatus === 'open') {
          carryOverItems.push({
            lessonId: target.id,
            subject: target.subject,
            title: target.title,
            taskText: target.gaTask,
            status: upd.newStatus,
          });
        }
      }

      if (target.subject === 'mi' && target.halfClass === 'HK_A') {
        touchedMiHkA = true;
        miHkASourceId = target.id;
      }
    }
  }

  // Neue Beobachtungen
  const selectedObs = parsed.observations.filter((o) => o.selected);
  const newObservations = selectedObs.map((o, i) => ({
    id: `obs-${Date.now()}-${i}`,
    studentId: o.studentId,
    date: state.meta.activeDemoDate,
    subject: o.subject,
    text: o.text,
    source: 'debrief' as const,
    syncedToSheet: state.meta.mode === 'live' && !state.meta.simulateOffline,
  }));

  // Neue Pendenzen
  const selectedTasks = parsed.newTasks.filter((t) => t.selected);
  const newTasks = selectedTasks.map((t, i) => ({
    id: `pend-${Date.now()}-${i}`,
    title: t.title,
    category: t.category,
    dueDate: t.dueDate,
    subject: t.subject,
    status: 'open' as const,
    source: '30-Sek.-Debrief',
    createdAt: nowIso,
  }));

  let nextState: CockpitState = {
    ...state,
    lessons: nextLessons,
    observations: [...newObservations, ...state.observations],
    pendingTasks: [...newTasks, ...state.pendingTasks],
    automationLogs: [
      makeLog(
        'debrief_sync',
        `30-Sek.-Debrief übernommen: ${selectedUpdates.length} Status, ${newObservations.length} Beobachtung(en), ${newTasks.length} Pendenz(en).`,
        'confirmed'
      ),
      ...state.automationLogs,
    ],
  };

  // Regel 1: Überträge für KW + 1 vorschlagen oder direkt anwenden
  const rule1 = getRuleMode(nextState, 'debrief_sync');
  if (rule1.enabled && carryOverItems.length > 0) {
    const fromWeek = nextState.meta.currentWeekNumber;
    const toWeek = fromWeek + 1;

    if (rule1.mode === 'auto') {
      const updatedWb = buildDefaultNextWeekWochenblatt(nextState, toWeek, carryOverItems);
      nextState = {
        ...nextState,
        wochenblaetter: {
          ...nextState.wochenblaetter,
          [toWeek]: updatedWb,
        },
        automationLogs: [
          makeLog(
            'debrief_sync',
            `Vollautomatisch: ${carryOverItems.length} Übertrag/Überträge direkt ins Wochenblatt KW ${toWeek} übernommen.`,
            'auto'
          ),
          ...nextState.automationLogs,
        ],
      };
    } else {
      const proposal: AutomationProposal = {
        id: `prop-carry-${Date.now()}`,
        ruleId: 'debrief_sync',
        title: `${carryOverItems.length} Übertrag/Überträge für KW ${toWeek} übernehmen`,
        description: carryOverItems.map((i) => `${SUBJECTS[i.subject].shortName}: ${i.taskText}`).join(' · '),
        createdAt: nowIso,
        payload: {
          type: 'debrief_carryover',
          fromWeek,
          toWeek,
          items: carryOverItems,
        },
      };
      nextState = {
        ...nextState,
        proposals: [proposal, ...nextState.proposals],
      };
    }
  }

  // Regel 3: M&I HK A -> HK B Sync
  if (touchedMiHkA && miHkASourceId) {
    nextState = runMiHalfClassSyncRule(nextState, miHkASourceId);
  }

  return syncPrintTasksToPrintJobs(nextState);
}

/**
 * Regel 3: M&I Halbklassen-Sync (HK A -> HK B)
 */
export function runMiHalfClassSyncRule(
  state: CockpitState,
  sourceLessonId: string
): CockpitState {
  const rule3 = getRuleMode(state, 'mi_halfclass_sync');
  if (!rule3.enabled) return state;

  const source = state.lessons.find((l) => l.id === sourceLessonId);
  if (!source || source.subject !== 'mi' || source.halfClass !== 'HK_A') return state;

  const target = state.lessons.find(
    (l) =>
      l.weekNumber === source.weekNumber &&
      l.subject === 'mi' &&
      l.halfClass === 'HK_B'
  );
  if (!target) return state;

  const syncedNotes = source.notes || `Stoffstand aus HK A: ${source.gaTask}`;
  const syncedMaterials = Array.from(new Set([...target.materials, ...source.materials]));

  if (rule3.mode === 'auto') {
    const updatedLessons = state.lessons.map((l) => {
      if (l.id === source.id) return { ...l, hkASyncedToHkB: true };
      if (l.id === target.id) {
        return {
          ...l,
          notes: syncedNotes,
          materials: syncedMaterials,
          hkASyncedToHkB: true,
        };
      }
      return l;
    });
    return {
      ...state,
      lessons: updatedLessons,
      automationLogs: [
        makeLog(
          'mi_halfclass_sync',
          `Vollautomatisch: M&I Stoffstand & Materialhinweise von HK A (${source.date}) auf HK B (${target.date}) gespiegelt.`,
          'auto'
        ),
        ...state.automationLogs,
      ],
    };
  }

  // Vorschau & 1-Klick-Freigabe (verhindert doppelte Vorschläge für dieselbe Ziel-Lektion)
  const alreadyProposed = state.proposals.some(
    (p) =>
      p.payload.type === 'mi_halfclass_sync' &&
      p.payload.targetLessonId === target.id
  );
  if (alreadyProposed) return state;

  const proposal: AutomationProposal = {
    id: `prop-mi-${Date.now()}`,
    ruleId: 'mi_halfclass_sync',
    title: `M&I HK A → HK B Sync bereit (KW ${source.weekNumber})`,
    description: `Stoffstand und Hinweise von HK A (${formatSwissDateShort(source.date)}) auf HK B (${formatSwissDateShort(target.date)}) spiegeln.`,
    createdAt: new Date().toISOString(),
    payload: {
      type: 'mi_halfclass_sync',
      sourceLessonId: source.id,
      targetLessonId: target.id,
      syncedNotes,
      syncedMaterials,
    },
  };

  return {
    ...state,
    proposals: [proposal, ...state.proposals],
  };
}

/**
 * Regel 2: Wochenabschluss ausführen (Archivierung + ▶ AKTUELL verschieben + nächstes Wochenblatt + Druck-Batch)
 */
export function executeWeekClose(state: CockpitState): CockpitState {
  const fromWeek = state.meta.currentWeekNumber;
  const toWeek = fromWeek + 1;

  // 1. Überträge der alten Woche sammeln
  const unfinishedLessons = state.lessons.filter(
    (l) => l.weekNumber === fromWeek && l.status !== 'done' && !l.isCancelled
  );
  const carryOverItems = unfinishedLessons.map((l) => ({
    subject: l.subject,
    title: l.title,
    taskText: l.carryOverNote || l.gaTask,
  }));

  // 2. Wochenstatus in der Grobplanung aktualisieren
  let nextWeekExists = state.weeks.some((w) => w.weekNumber === toWeek);
  const updatedWeeks = state.weeks.map((w) => {
    if (w.weekNumber === fromWeek) {
      return { ...w, status: 'archived' as const };
    }
    if (w.weekNumber === toWeek) {
      return { ...w, status: 'current' as const };
    }
    return w;
  });

  if (!nextWeekExists) {
    const lastEnd = state.weeks.find((w) => w.weekNumber === fromWeek)?.endDate || state.meta.activeDemoDate;
    const startDt = parseIsoDate(lastEnd);
    startDt.setDate(startDt.getDate() + 3);
    const endDt = new Date(startDt);
    endDt.setDate(endDt.getDate() + 4);
    const startIso = toIsoDate(startDt);
    const endIso = toIsoDate(endDt);

    updatedWeeks.push({
      weekNumber: toWeek,
      quarter: state.meta.currentQuarter,
      label: `${formatSwissDateShort(startIso)}–${formatSwissDateShort(endIso)}`,
      startDate: startIso,
      endDate: endIso,
      status: 'current',
      weekGoal: `Unterrichtsziele KW ${toWeek}`,
      haFocus: '4-Säulen-Hausaufgaben (10–15 Min.)',
    });
  }

  // 3. Wochenblatt KW + 1 erstellen oder mit Überträgen aktualisieren
  const nextWb = buildDefaultNextWeekWochenblatt(state, toWeek, carryOverItems);

  // 4. Druck-Batch für neue Woche sicherstellen
  const nextPrintJobs: PrintJob[] = [...state.printJobs];
  const hasWbPrint = nextPrintJobs.some(
    (j) => j.category === 'wochenblatt' && j.weekNumber === toWeek
  );
  if (!hasWbPrint) {
    nextPrintJobs.unshift({
      id: `print-wb-${toWeek}`,
      title: `Wochenblatt KW ${toWeek} (2 Seiten A4, ${nextWb.dateRangeLabel})`,
      copies: 21,
      audienceLabel: '21× ganze Klasse',
      tonerMode: 'sw_toner_spar',
      category: 'wochenblatt',
      weekNumber: toWeek,
      done: false,
      previewType: 'wochenblatt',
      notes: 'Beidseitig S/W drucken.',
    });
  }

  const nextRules = state.automationRules.map((r) =>
    r.id === 'week_close' ? { ...r, lastTriggeredAt: new Date().toISOString() } : r
  );

  return {
    ...state,
    meta: {
      ...state.meta,
      currentWeekNumber: toWeek,
      lastUpdated: new Date().toISOString(),
    },
    weeks: updatedWeeks,
    wochenblaetter: {
      ...state.wochenblaetter,
      [toWeek]: nextWb,
    },
    printJobs: nextPrintJobs,
    automationRules: nextRules,
    proposals: state.proposals.filter(
      (p) => !(p.payload.type === 'week_close' && p.payload.fromWeek === fromWeek)
    ),
    automationLogs: [
      makeLog(
        'week_close',
        `Wochenabschluss KW ${fromWeek} → KW ${toWeek}: Alte Woche archiviert, ▶ AKTUELL gesetzt, Wochenblatt-Entwurf & Druck-Batch aktualisiert (${carryOverItems.length} Überträge).`,
        'confirmed'
      ),
      ...state.automationLogs,
    ],
  };
}

/**
 * Regel 2 Trigger (respektiert Modus Vorschau vs. Vollautomatisch)
 */
export function triggerWeekCloseRule(state: CockpitState): CockpitState {
  const rule2 = getRuleMode(state, 'week_close');
  if (!rule2.enabled) return state;

  if (rule2.mode === 'auto') {
    return executeWeekClose(state);
  }

  const fromWeek = state.meta.currentWeekNumber;
  const toWeek = fromWeek + 1;
  const already = state.proposals.some(
    (p) => p.payload.type === 'week_close' && p.payload.fromWeek === fromWeek
  );
  if (already) return state;

  const proposal: AutomationProposal = {
    id: `prop-weekclose-${fromWeek}`,
    ruleId: 'week_close',
    title: `Wochenabschluss KW ${fromWeek} → KW ${toWeek} freigeben`,
    description: `Archiviert KW ${fromWeek}, setzt ▶ AKTUELL auf KW ${toWeek}, baut das Wochenblatt KW ${toWeek} inkl. offener Überträge und befüllt den Druck-Batch.`,
    createdAt: new Date().toISOString(),
    payload: {
      type: 'week_close',
      fromWeek,
      toWeek,
    },
  };

  return {
    ...state,
    proposals: [proposal, ...state.proposals],
  };
}

/**
 * Regel 4: 14-Tage-Prüfungs-Vorlauf
 */
export function runExam14DayRadarRule(state: CockpitState): CockpitState {
  const rule4 = getRuleMode(state, 'exam_14day_radar');
  if (!rule4.enabled) return state;

  const radarDays = state.ruleSettings?.examRadarDays ?? 14;
  const upcomingWithin14 = state.exams.filter((exam) => {
    const days = diffDays(state.meta.activeDemoDate, exam.date);
    return days >= 0 && days <= radarDays;
  });

  if (upcomingWithin14.length === 0) return state;

  let nextPrintJobs = [...state.printJobs];
  let nextProposals = [...state.proposals];
  const newLogs: AutomationLogEntry[] = [];

  for (const exam of upcomingWithin14) {
    const guarantee = evaluateExamStoffGarantie(exam, state.lessons);
    const jobTitle = `${exam.title} (Prüfungsbogen 21×)`;
    const alreadyInPrint = nextPrintJobs.some(
      (j) =>
        j.title.toLowerCase().includes(exam.title.toLowerCase().slice(0, 18)) ||
        (j.subject === exam.subject && j.weekNumber === exam.weekNumber && j.category === 'lernzielblatt')
    );

    if (!alreadyInPrint) {
      if (rule4.mode === 'auto') {
        nextPrintJobs.push({
          id: `print-exam-${exam.id}`,
          title: jobTitle,
          copies: 21,
          audienceLabel: '21× ganze Klasse',
          tonerMode: 'sw_toner_spar',
          category: 'arbeitsblatt',
          subject: exam.subject,
          weekNumber: exam.weekNumber,
          dueDate: exam.date,
          done: false,
          previewType: 'summary',
          notes: guarantee.ok
            ? 'Prüfungs-Stoff-Garantie erfüllt ✅'
            : `Warnung: ${guarantee.pendingLessons.length} Stoff-Thema/Themen noch nicht ✅`,
        });
        newLogs.push(
          makeLog(
            'exam_14day_radar',
            `${radarDays}-Tage-Radar: Druckauftrag für «${exam.title}» (21×) automatisch in den Druck-Batch eingereiht.`,
            'auto'
          )
        );
      } else {
        const alreadyProposed = nextProposals.some(
          (p) => p.payload.type === 'exam_14day_prep' && p.payload.examId === exam.id
        );
        if (!alreadyProposed) {
          nextProposals.unshift({
            id: `prop-exam-${exam.id}`,
            ruleId: 'exam_14day_radar',
            title: `${radarDays}-Tage-Vorlauf: «${exam.title}» druckbereit einplanen`,
            description: guarantee.ok
              ? 'Alle Prüfungsthemen stehen auf ✅. Prüfungsbogen (21×) in den Montags-Druck-Batch aufnehmen?'
              : `Achtung Stoff-Garantie: ${guarantee.pendingLessons.length} Lektion(en) noch nicht ✅. Druckauftrag (21×) trotzdem vormerken?`,
            createdAt: new Date().toISOString(),
            payload: {
              type: 'exam_14day_prep',
              examId: exam.id,
              examTitle: exam.title,
              missingPrintJobTitle: jobTitle,
              copies: 21,
              topicWarningCount: guarantee.pendingLessons.length,
            },
          });
        }
      }
    }
  }

  return {
    ...state,
    printJobs: nextPrintJobs,
    proposals: nextProposals,
    automationLogs: [...newLogs, ...state.automationLogs],
  };
}

/**
 * Bestätigt einen Automations-Vorschlag per 1-Klick-Freigabe.
 */
export function confirmAutomationProposal(
  state: CockpitState,
  proposalId: string
): CockpitState {
  const proposal = state.proposals.find((p) => p.id === proposalId);
  if (!proposal) return state;

  const remainingProposals = state.proposals.filter((p) => p.id !== proposalId);
  let nextState: CockpitState = { ...state, proposals: remainingProposals };

  switch (proposal.payload.type) {
    case 'debrief_carryover': {
      const { toWeek, items } = proposal.payload;
      const updatedWb = buildDefaultNextWeekWochenblatt(nextState, toWeek, items);
      nextState = {
        ...nextState,
        wochenblaetter: {
          ...nextState.wochenblaetter,
          [toWeek]: updatedWb,
        },
        automationLogs: [
          makeLog(
            'debrief_sync',
            `1-Klick-Freigabe: ${items.length} Übertrag/Überträge ins Wochenblatt KW ${toWeek} übernommen.`,
            'confirmed'
          ),
          ...nextState.automationLogs,
        ],
      };
      break;
    }
    case 'week_close': {
      nextState = executeWeekClose(nextState);
      break;
    }
    case 'mi_halfclass_sync': {
      const { sourceLessonId, targetLessonId, syncedNotes, syncedMaterials } =
        proposal.payload;
      nextState = {
        ...nextState,
        lessons: nextState.lessons.map((l) => {
          if (l.id === sourceLessonId) return { ...l, hkASyncedToHkB: true };
          if (l.id === targetLessonId) {
            return {
              ...l,
              notes: syncedNotes,
              materials: syncedMaterials,
              hkASyncedToHkB: true,
            };
          }
          return l;
        }),
        automationLogs: [
          makeLog(
            'mi_halfclass_sync',
            '1-Klick-Freigabe: M&I Stoffstand & Material-Hinweise von HK A auf HK B gespiegelt.',
            'confirmed'
          ),
          ...nextState.automationLogs,
        ],
      };
      break;
    }
    case 'exam_14day_prep': {
      const { examId, examTitle, missingPrintJobTitle, copies } = proposal.payload;
      const exam = nextState.exams.find((e) => e.id === examId);
      const newJob: PrintJob = {
        id: `print-exam-${examId}-${Date.now()}`,
        title: missingPrintJobTitle,
        copies,
        audienceLabel: `${copies}× ganze Klasse`,
        tonerMode: 'sw_toner_spar',
        category: 'arbeitsblatt',
        subject: exam?.subject,
        weekNumber: exam?.weekNumber || nextState.meta.currentWeekNumber,
        dueDate: exam?.date,
        done: false,
        previewType: 'summary',
      };
      nextState = {
        ...nextState,
        printJobs: [...nextState.printJobs, newJob],
        automationLogs: [
          makeLog(
            'exam_14day_radar',
            `1-Klick-Freigabe: Druckauftrag für «${examTitle}» (${copies}×) in Druck-Batch aufgenommen.`,
            'confirmed'
          ),
          ...nextState.automationLogs,
        ],
      };
      break;
    }
    case 'custom_rule_action': {
      const { customRuleId, action, actionText, subjectFilter } = proposal.payload;
      const now = new Date().toISOString();
      if (action === 'create_pending') {
        nextState.pendingTasks = [
          {
            id: `pend-cr-${Date.now()}`,
            title: actionText,
            category: 'material',
            dueDate: nextState.meta.activeDemoDate,
            subject: subjectFilter && subjectFilter !== 'ALL' ? subjectFilter : undefined,
            status: 'open',
            source: 'Eigene Regel',
            createdAt: now,
          },
          ...nextState.pendingTasks,
        ];
        nextState = syncPrintTasksToPrintJobs(nextState);
      } else if (action === 'create_print_job') {
        nextState.printJobs = [
          {
            id: `print-cr-${Date.now()}`,
            title: actionText,
            copies: 21,
            audienceLabel: '21× ganze Klasse',
            tonerMode: 'sw_toner_spar',
            category: 'arbeitsblatt',
            subject: subjectFilter && subjectFilter !== 'ALL' ? subjectFilter : undefined,
            weekNumber: nextState.meta.currentWeekNumber + 1,
            done: false,
            previewType: 'summary',
          },
          ...nextState.printJobs,
        ];
      } else if (action === 'create_sabina_handover') {
        nextState.sabinaHandovers = [
          {
            id: `sab-cr-${Date.now()}`,
            title: actionText,
            dueDate: nextState.meta.activeDemoDate,
            done: false,
            note: 'Per 1-Klick aus eigener Regel übernommen',
          },
          ...nextState.sabinaHandovers,
        ];
      }
      nextState.customRules = nextState.customRules.map((r) =>
        r.id === customRuleId ? { ...r, lastTriggeredAt: now } : r
      );
      nextState.automationLogs = [
        makeLog(
          customRuleId,
          `1-Klick-Freigabe (Eigene Regel): ${actionText}`,
          'confirmed'
        ),
        ...nextState.automationLogs,
      ];
      break;
    }
  }

  return nextState;
}
