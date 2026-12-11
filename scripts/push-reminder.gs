/**
 * Google Apps Script: Push-Erinnerungen für «Unterrichts-Selbstläufer 5. Klasse»
 *
 * Liest 00_Cockpit_State.json aus dem Ordner 01_PLANUNG und sendet jeden
 * Sonntagabend (18:00) sowie Donnerstagabend (18:00) eine kompakte 5-Zeilen-Zusammenfassung
 * mit Direktlink ins Cockpit per E-Mail.
 */

var COCKPIT_CONFIG = {
  ROOT_FOLDER_ID: 'HIER_DEINE_HAUPTORDNER_ID_EINTRAGEN',
  RECIPIENT_EMAIL: 'deine.adresse@beispiel.ch',
  COCKPIT_URL: 'https://dein-cockpit-link.example/',
  PLANUNG_FOLDER_NAME: '01_PLANUNG',
  STATE_FILE_NAME: '00_Cockpit_State.json',
};

/**
 * Einmalig im Apps-Script-Editor ausführen, um die wöchentlichen Trigger
 * für Sonntag 18:00 Uhr und Donnerstag 18:00 Uhr automatisch einzurichten.
 */
function setupWeeklyTriggers() {
  var existing = ScriptApp.getProjectTriggers();
  for (var i = 0; i < existing.length; i++) {
    if (existing[i].getHandlerFunction() === 'sendCockpitReminder') {
      ScriptApp.deleteTrigger(existing[i]);
    }
  }

  // Sonntag ca. 18:00 Uhr (Druck-Batch & Wochenstart)
  ScriptApp.newTrigger('sendCockpitReminder')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(18)
    .create();

  // Donnerstag ca. 18:00 Uhr (Vorbereitung auf den langen Freitag)
  ScriptApp.newTrigger('sendCockpitReminder')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.THURSDAY)
    .atHour(18)
    .create();

  Logger.log('Trigger für Sonntag 18:00 und Donnerstag 18:00 erfolgreich eingerichtet.');
}

/**
 * Sofort-Test im Apps-Script-Editor zum Prüfen der E-Mail-Zustellung.
 */
function testSendReminderNow() {
  sendCockpitReminder();
}

function findCockpitStateFile_() {
  var root = DriveApp.getFolderById(COCKPIT_CONFIG.ROOT_FOLDER_ID);
  var planungFolders = root.getFoldersByName(COCKPIT_CONFIG.PLANUNG_FOLDER_NAME);
  if (planungFolders.hasNext()) {
    var planung = planungFolders.next();
    var files = planung.getFilesByName(COCKPIT_CONFIG.STATE_FILE_NAME);
    if (files.hasNext()) return files.next();
  }
  var fallback = root.getFilesByName(COCKPIT_CONFIG.STATE_FILE_NAME);
  return fallback.hasNext() ? fallback.next() : null;
}

function sendCockpitReminder() {
  if (!COCKPIT_CONFIG.ROOT_FOLDER_ID || COCKPIT_CONFIG.ROOT_FOLDER_ID.indexOf('HIER_') === 0) {
    throw new Error('Bitte zuerst COCKPIT_CONFIG.ROOT_FOLDER_ID im Script eintragen.');
  }

  var stateFile = findCockpitStateFile_();
  if (!stateFile) {
    MailApp.sendEmail(
      COCKPIT_CONFIG.RECIPIENT_EMAIL,
      'Unterrichts-Cockpit: 00_Cockpit_State.json noch nicht gefunden',
      'Bitte im Cockpit einmalig den Google-Drive-Sync ausführen, damit 00_Cockpit_State.json in 01_PLANUNG erstellt wird.\n\nCockpit: ' +
        COCKPIT_CONFIG.COCKPIT_URL
    );
    return;
  }

  var raw = stateFile.getBlob().getDataAsString('UTF-8');
  var state = JSON.parse(raw);

  var todayIso = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var kw = (state.meta && state.meta.currentWeekNumber) || '-';

  var openPrints = (state.printJobs || []).filter(function (j) { return !j.done; });
  var overdueTasks = (state.pendingTasks || []).filter(function (t) {
    return t.status !== 'done' && t.dueDate && t.dueDate < todayIso;
  });

  var openMakeups = [];
  (state.exams || []).forEach(function (ex) {
    (ex.absences || []).forEach(function (ab) {
      if (ab.status !== 'completed') {
        openMakeups.push(ab.studentId + ' (' + ex.title + ')');
      }
    });
  });

  var upcomingExams = (state.exams || []).filter(function (ex) {
    if (!ex.date) return false;
    var diffMs = new Date(ex.date + 'T12:00:00').getTime() - new Date(todayIso + 'T12:00:00').getTime();
    var days = Math.round(diffMs / 86400000);
    return days >= 0 && days <= 14;
  });

  var g = state.gamification || {};
  var lines = [
    '1) Druck-Batch: ' + openPrints.length + ' Auftrag/Aufträge offen' + (openPrints[0] ? ' (' + openPrints[0].title + ')' : ' (alles gedruckt)'),
    '2) Überfällige Pendenzen: ' + overdueTasks.length + (overdueTasks[0] ? ' — z. B. ' + overdueTasks[0].title : ' (keine überfälligen)'),
    '3) Offene Nachhol-Prüfungen: ' + openMakeups.length + (openMakeups[0] ? ' — ' + openMakeups[0] : ' (keine offenen)'),
    '4) Prüfungen in <= 14 Tagen: ' + upcomingExams.length + (upcomingExams[0] ? ' (' + upcomingExams[0].title + ')' : ''),
    '5) Direktlink ins Cockpit: ' + COCKPIT_CONFIG.COCKPIT_URL,
    '6) Abenteuer-Stand: Lv. ' + (g.level || 0) + ' · ' + (g.coins || 0) + ' Coins · ' + (g.stars || 0) + ' Sterne'
  ];

  var subject = 'Cockpit-Push (KW ' + kw + '): ' + openPrints.length + ' Druck · ' + overdueTasks.length + ' überfällig · ' + openMakeups.length + ' Nachholen';
  var body = 'Kurze Übersicht aus deinem Unterrichts-Cockpit (5. Klasse Plänke):\n\n' + lines.join('\n');

  MailApp.sendEmail(COCKPIT_CONFIG.RECIPIENT_EMAIL, subject, body);
}
