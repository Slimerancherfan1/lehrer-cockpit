import { useEffect } from 'react';
import { Mic, Plus } from 'lucide-react';
import { useCockpitStore } from './store/useCockpitStore';
import { Sidebar } from './components/layout/Sidebar';
import { MobileNav } from './components/layout/MobileNav';
import { TopBar } from './components/layout/TopBar';
import { NathinGuideLauncher } from './components/layout/NathinGuideLauncher';
import { CockpitView } from './components/cockpit/CockpitView';
import { LiveModeView } from './components/live/LiveModeView';
import { PlanungsCheckView } from './components/planning/PlanungsCheckView';
import { PendenzenView } from './components/pendenzen/PendenzenView';
import { PrintBatchView } from './components/print/PrintBatchView';
import { StudioView } from './components/studio/StudioView';
import { ExamsView } from './components/exams/ExamsView';
import { GradeCalculatorView } from './components/grades/GradeCalculatorView';
import { PartnerHaHubView } from './components/hub/PartnerHaHubView';
import { FridayCheckView } from './components/friday/FridayCheckView';
import { SettingsView } from './components/settings/SettingsView';
import { WeltHubView } from './components/gamification/WeltHubView';
import { LootPopupOverlay } from './components/gamification/LootPopupOverlay';
import { DebriefModal } from './components/debrief/DebriefModal';
import { SubstitutionModal } from './components/cockpit/SubstitutionModal';
import { ConflictModal } from './components/settings/ConflictModal';

export function App() {
  const store = useCockpitStore();
  const {
    state,
    hydrated,
    activeTab,
    debriefOpen,
    substitutionOpen,
    studioWeekNumber,
    activeConflictId,
    toastMessage,
    isSyncing,
    driveFolderLinks,
    driveExternalUpdates,
    discoveredFeinplanungDocs,
    guideFocusTarget,
    selectedLiveLessonId,
    planungSubTab,
    weltSubTab,
    lootPopups,
  } = store;

  useEffect(() => {
    store.hydrate();

    const onOnline = () => {
      store.setBrowserOnline(true);
    };
    const onOffline = () => {
      store.setBrowserOnline(false);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeConflict =
    state.sync.conflicts.find((c) => c.id === activeConflictId) || null;

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-sm text-stone-500 dark:bg-slate-950 dark:text-slate-400">
        Lade Unterrichts-Cockpit...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-paper text-ink dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelect={store.setActiveTab}
        onOpenSubstitution={() => store.setSubstitutionOpen(true)}
        state={state}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          state={state}
          isSyncing={isSyncing}
          onToggleDark={store.toggleDarkMode}
          onToggleSound={store.toggleSound}
          onOpenSettings={() => store.setActiveTab('einstellungen')}
          onOpenWelt={() => store.setActiveTab('welt')}
          onFlushQueue={store.flushOfflineQueue}
          onOpenConflict={() => {
            const first = state.sync.conflicts[0];
            if (first) store.setActiveConflictId(first.id);
          }}
          onUseTodayDate={store.useTodayDate}
          onRefreshFromDrive={store.refreshFromDrive}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 lg:pb-16">
          {activeTab === 'cockpit' && (
            <CockpitView
              state={state}
              driveExternalUpdates={driveExternalUpdates}
              onNavigate={store.setActiveTab}
              onSetLessonStatus={store.setLessonStatus}
              onOpenInLiveMode={(id) => store.openLessonInLiveMode(id, false)}
              onOpenPlanningCheck={(sub) => {
                store.setPlanungSubTab(sub);
                store.setActiveTab('planung');
              }}
              onOpenLessonInPlanningCheck={store.openLessonInPlanningCheck}
              onEnsureWeekAndGenerateLessons={store.ensureWeekAndGenerateLessons}
              onApproveProposal={store.approveProposal}
              onDismissProposal={store.dismissProposal}
              onTriggerWeekClose={store.triggerWeekClose}
              onTogglePendingStatus={store.togglePendingStatus}
              onTogglePrintJob={store.togglePrintJob}
              onUseTodayDate={store.useTodayDate}
              onDismissDriveUpdates={store.dismissDriveExternalUpdates}
              onShowToast={store.showToast}
              onOpenWelt={(sub) => {
                if (sub) store.setWeltSubTab(sub);
                store.setActiveTab('welt');
              }}
              onClaimDailyBlessing={store.claimDailyBlessingAction}
              onClaimQuest={store.claimQuest}
            />
          )}

          {activeTab === 'live' && (
            <LiveModeView
              state={state}
              isSyncing={isSyncing}
              selectedLessonId={selectedLiveLessonId}
              focusTarget={guideFocusTarget}
              onSelectLessonId={store.setSelectedLiveLessonId}
              onSetLessonStatus={store.setLessonStatus}
              onUpdateLessonFeinplanung={store.updateLessonFeinplanung}
              onSyncLessonToDrive={store.syncLessonToDrive}
              onImportFromDriveDoc={store.importFeinplanungFromDriveDoc}
              onToggleLessonReviewed={(lessonId, reviewed) =>
                store.updateLessonReview(lessonId, { reviewed })
              }
              onAddPendingTask={store.addPendingTask}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'planung' && (
            <PlanungsCheckView
              state={state}
              activeSubTab={planungSubTab}
              focusTarget={guideFocusTarget}
              discoveredFeinplanungDocs={discoveredFeinplanungDocs}
              onChangeSubTab={store.setPlanungSubTab}
              onUpdateLessonReview={store.updateLessonReview}
              onUpdateLessonFeinplanung={store.updateLessonFeinplanung}
              onOpenInLiveMode={store.openLessonInLiveMode}
              onAddPendingTask={store.addPendingTask}
              onAddPrintJob={store.addPrintJob}
              onUpdateSchoolWeek={store.updateSchoolWeek}
              onGenerateMissingLessons={store.generateMissingLessonsForWeek}
              onAddUpcomingWeek={store.addUpcomingSchoolWeek}
              onEnsureWeekAndGenerateLessons={store.ensureWeekAndGenerateLessons}
              onImportFromDriveDoc={store.importFeinplanungFromDriveDoc}
              onNavigate={store.setActiveTab}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'pendenzen' && (
            <PendenzenView
              state={state}
              focusedTaskId={
                guideFocusTarget?.type === 'task' ? guideFocusTarget.id : null
              }
              onClearFocus={store.clearGuideFocus}
              onToggleStatus={store.togglePendingStatus}
              onAddTask={store.addPendingTask}
              onDeleteTask={store.deletePendingTask}
              onNavigate={store.setActiveTab}
              onOpenLessonInPlanning={store.openLessonInPlanningCheck}
              onEnsureWeekAndGenerateLessons={store.ensureWeekAndGenerateLessons}
            />
          )}

          {activeTab === 'druckbatch' && (
            <PrintBatchView
              state={state}
              focusedPrintJobId={
                guideFocusTarget?.type === 'print' ? guideFocusTarget.id : null
              }
              onClearFocus={store.clearGuideFocus}
              onTogglePrintJob={store.togglePrintJob}
              onAddPrintJob={store.addPrintJob}
              onOpenWochenblattPreview={(wk, tab) => {
                store.setStudioWeekNumber(wk);
                store.setActiveTab(tab);
              }}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'studio' && (
            <StudioView
              state={state}
              selectedWeek={studioWeekNumber}
              isSyncing={isSyncing}
              onSelectWeek={store.setStudioWeekNumber}
              onUpdateWochenblatt={store.updateWochenblatt}
              onMoveCarryOver={store.moveCarryOverToNextWeek}
              onSyncToDrive={store.syncWochenblattToDrive}
              onSetRuleMode={store.setAutomationRuleMode}
              onToggleRuleEnabled={store.toggleAutomationRuleEnabled}
              onApproveProposal={store.approveProposal}
              onDismissProposal={store.dismissProposal}
              onUpdateRuleSettings={store.updateRuleSettings}
              onAddCustomRule={store.addCustomRule}
              onToggleCustomRule={store.toggleCustomRule}
              onSetCustomRuleMode={store.setCustomRuleMode}
              onDeleteCustomRule={store.deleteCustomRule}
              onRunCustomRuleNow={store.runCustomRuleNow}
              onUndoAction={store.undoAction}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'pruefungen' && (
            <ExamsView
              state={state}
              onToggleMilestone={store.toggleExamMilestone}
              onToggleSignature={store.toggleExamSignature}
              onAddOrUpdateMakeup={store.addOrUpdateExamMakeup}
              onRemoveMakeup={store.removeExamMakeup}
              onAddPendingTask={store.addPendingTask}
              onAddExam={store.addExam}
              onUpdateExam={store.updateExam}
              onDeleteExam={store.deleteExam}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'noten' && (
            <GradeCalculatorView
              state={state}
              isSyncing={isSyncing}
              onUpdateMaxPoints={store.updateExamMaxPoints}
              onSetStudentPoints={store.setStudentExamPoints}
              onExportGradesToDrive={store.exportGradesToDrive}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'hub' && (
            <PartnerHaHubView
              state={state}
              onToggleHandover={store.toggleSabinaHandover}
              onAddHandover={store.addSabinaHandover}
              onDeleteHandover={store.deleteSabinaHandover}
              onUpdateParentTalk={store.updateParentTalk}
              onOpenSubstitution={() => store.setSubstitutionOpen(true)}
              onOpenStudentEditor={store.openStudentEditorInSettings}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'freitagscheck' && (
            <FridayCheckView
              state={state}
              onSetMark={store.setWeeklyCheckMark}
              onSetGaFollowUp={store.setWeeklyGaFollowUp}
              onMarkAllOk={store.markAllRemainingOk}
              onAddPendingTask={store.addPendingTask}
              onOpenStudentEditor={store.openStudentEditorInSettings}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'welt' && (
            <WeltHubView
              state={state}
              subTab={weltSubTab}
              onSelectSubTab={store.setWeltSubTab}
              onClaimQuest={store.claimQuest}
              onClaimBossChest={store.claimBossChest}
              onBuildStructure={store.buildStructure}
              onUpgradeStructure={store.upgradeStructure}
              onRemoveStructure={store.removeStructure}
              onHarvestTile={store.harvestWorldTile}
              onHarvestAll={store.harvestAllWorldTiles}
              onBuyReward={store.buyReward}
              onRedeemVoucher={store.redeemRewardVoucher}
              onAddCustomReward={store.addCustomReward}
              onDeleteCustomReward={store.deleteCustomReward}
              onPinReward={store.pinRewardGoal}
              onUpdateChfSettings={store.updateChfSettings}
              onUpdateAvatar={store.updateAvatar}
              onBuyCosmetic={store.buyAndEquipCosmetic}
              onEquipCosmetic={store.equipCosmetic}
              onBuyTheme={store.buyAndEquipTheme}
              onEquipTheme={store.equipTheme}
              onClaimDailyBlessing={store.claimDailyBlessingAction}
              onAddGratitude={store.addGratitudeEntryAction}
              onCompleteSelfcare={store.completeSelfcareQuestAction}
              onAddCustomVerse={store.addCustomVerseAction}
              onAddCustomQuest={store.addCustomQuestAction}
              onCompleteCustomQuest={store.completeCustomQuestAction}
              onDeleteCustomQuest={store.deleteCustomQuestAction}
              onResetDailyQuests={store.resetDailyQuestsAction}
              onResetWeeklyQuests={store.resetWeeklyQuestsAction}
              onResetGamification={store.resetGamificationToZero}
              onShowToast={store.showToast}
            />
          )}

          {activeTab === 'einstellungen' && (
            <SettingsView
              state={state}
              isSyncing={isSyncing}
              driveFolderLinks={driveFolderLinks}
              focusTarget={guideFocusTarget}
              onClearFocus={store.clearGuideFocus}
              onSetDriveConfig={store.setDriveConfig}
              onConnectDrive={store.connectAndDiscoverDrive}
              onRefreshFromDrive={store.refreshFromDrive}
              onFlushQueue={store.flushOfflineQueue}
              onToggleSimulateOffline={store.toggleSimulateOffline}
              onSimulateConflict={store.simulateDemoConflict}
              onOpenConflict={(id) => store.setActiveConflictId(id)}
              onSetDemoDate={store.setActiveDemoDate}
              onUseTodayDate={store.useTodayDate}
              onSetExportAdapter={store.setExportAdapter}
              onToggleNathin={store.toggleNathin}
              onToggleSound={store.toggleSound}
              onToggleDark={store.toggleDarkMode}
              onResetDemo={store.resetDemoData}
              onResetGamification={store.resetGamificationToZero}
              onUpdateStudent={store.updateStudent}
              onAddStudent={store.addStudent}
              onDeleteStudent={store.deleteStudent}
              onBulkUpdateStudents={store.bulkUpdateStudentPseudonyms}
              onShowToast={store.showToast}
            />
          )}
        </main>
      </div>

      {/* Unten rechts: Nathin-Guide-Button + 30-Sek.-Debrief Dock */}
      <div className="no-print fixed right-4 bottom-20 z-30 flex items-center gap-2 sm:right-6 lg:bottom-6">
        <NathinGuideLauncher
          state={state}
          activeTab={activeTab}
          onSelectGuideAction={store.navigateWithGuide}
          onNavigate={store.setActiveTab}
        />
        <button
          type="button"
          onClick={() => store.setDebriefOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-stone-800 active:scale-95 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" />
          <span>30-Sek.-Debrief</span>
          <Mic className="h-3.5 w-3.5 opacity-80" />
        </button>
      </div>

      <LootPopupOverlay
        popups={lootPopups}
        onDismiss={store.dismissLootPopup}
      />

      {/* Dezente Toast-Rückmeldung */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-36 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-stone-700 bg-stone-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl dark:border-slate-700 dark:bg-slate-800 lg:bottom-20"
        >
          {toastMessage}
        </div>
      )}

      <MobileNav activeTab={activeTab} onSelect={store.setActiveTab} />

      <DebriefModal
        open={debriefOpen}
        state={state}
        onClose={() => store.setDebriefOpen(false)}
        onConfirmDebrief={store.submitDebrief}
        onQuickToggleLesson={store.setLessonStatus}
        onShowToast={store.showToast}
      />

      <SubstitutionModal
        open={substitutionOpen}
        state={state}
        onClose={() => store.setSubstitutionOpen(false)}
        onShowToast={store.showToast}
      />

      <ConflictModal
        conflict={activeConflict}
        onClose={() => store.setActiveConflictId(null)}
        onResolve={store.resolveConflict}
      />
    </div>
  );
}

export default App;
