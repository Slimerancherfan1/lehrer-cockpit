# Architektur- & Datenmodell-Plan — «Unterrichts-Selbstläufer 5. Klasse» (Phase 1)

## 1. Übersicht & Datenschutz-Prinzipien
- **Reine Client-Architektur (React + TypeScript + Zustand + Tailwind CSS):** Alle Schüler- und Beurteilungsdaten bleiben ausschliesslich im Browser (IndexedDB / `localStorage`) sowie direkt im eigenen Google Drive der Lehrperson (`Samuel Elsässer`). Es existieren keine fremden Drittserver und keine externen Analytics-Dienste.
- **Anonymisierung im Demo-Modus:** Alle 21 SuS (`HK A`: 11, `HK B`: 10) verwenden im Demo-Datensatz ausschliesslich Initialen (z. B. `L.M.`, `M.K.`).
- **4 Fächer ohne Mathematik:** `deutsch`, `franzoesisch`, `nmg`, `mi`.

## 2. Zentrale «Source of Truth» (`00_Cockpit_State.json`)
Der vollständige Zustand (`CockpitState` in `src/types/cockpit.ts`) wird lokal in IndexedDB (`unterrichts-cockpit-db`) gepuffert und im Live-Modus in `01_PLANUNG/00_Cockpit_State.json` gespeichert:
- `meta`: Schuljahr, aktive KW, aktives Quartal (`Q1`–`Q4`), Betriebsmodus (`demo` | `live`), konfigurierbare `rootFolderId` & `googleClientId` (aus `.env.local` oder UI), Export-Adapter-Auswahl (`google_docs` | `docx_fallback`).
- `lessons`: Stundenplan-Lektionen (Mo/Fr) mit `○ Basis`, `● GA`, `★ EA`, 4-Takt-Ablauf, Material, Reservationen, Links und 3-Stufen-Status (`done` | `partial` | `open`).
- `pendingTasks`: Aufgaben mit **strikter Nachfass-Regel** (`dueDate < activeDemoDate` bleibt dauerhaft oben sichtbar unter «Überfällig / Nachfassen»).
- `printJobs`: Sonntagabend-Druck-Batch (S/W Toner-Spar, Stückzahl `21×` / `11×` / `2×`).
- `wochenblaetter`: Strukturierte Wochenblätter pro KW (Seite 1 `○ Basis` & `● GA`, Seite 2 `★ EA`, HA-Box, Ausblick, Rätsel, Detektiv Nathin).
- `exams`: Prüfungen, LZKs, Vokabulartests (`0.5×`) inkl. 6-Schritte-Meilensteinen, Stoff-Garantie (`requiredLessonIds`), Absenzen-/Nachhol-Tracker (`absences`) und 21-SuS-Unterschriftenliste.
- `observations` & `weeklyChecks`: Zielobjekte für gezielte Google-Sheets-Updates (`Kurzbeobachtungen_Eltern` & `HA_und_Wochenblatt_Check`).
- `automationRules`, `proposals` & `automationLogs`: Die 4 festen Wenn-Dann-Kernregeln (umschaltbar zwischen `preview_confirm` und `auto`).

## 3. Konfliktschutz-Strategie («Kein blindes Überschreiben»)
Vor jedem Schreibvorgang auf ein Google Doc (`src/services/drive/conflictGuard.ts`):
1. Die App speichert bei jedem Lese-/Schreibzyklus den Drive-Zeitstempel `lastKnownModifiedTime` pro Datei in `sync.fileRegistry`.
2. Vor einem Schreibvorgang fragt `guardDocumentWrite()` via `GET /drive/v3/files/{fileId}?fields=modifiedTime` die aktuelle `modifiedTime` ab.
3. Weicht `driveModifiedTime` um mehr als 2 Sekunden von `lastKnownModifiedTime` ab, stoppt der Schreibvorgang für dieses Dokument sofort und erzeugt einen `SyncConflict`.
4. Im `ConflictModal` stehen 3 explizite Lösungswege bereit:
   - **Manuelle Änderung aus Drive übernehmen**
   - **Mit Cockpit-Stand aktualisieren**
   - **Kopie erstellen** (via `POST /drive/v3/files/{id}/copy`)

## 4. Offline-Puffer & Queue (Schulhaus / SBB-Zug)
- Jede Aktion aktualisiert sofort den Zustand in IndexedDB (`src/services/storage/offlineDb.ts`).
- Ist der Browser offline, `simulateOffline` aktiv oder der Live-Modus verbunden, erzeugt jede relevante Änderung einen Eintrag in `sync.offlineQueue`.
- Die TopBar zeigt jederzeit klar `Online / Synchronisiert`, `X lokale Änderung(en) ausstehend`, `Offline` oder `Demo-Modus · Lokal gepuffert`.
- Bei Rückkehr der Verbindung überträgt `flushLiveSyncQueue()` die Änderungen geordnet in `00_Cockpit_State.json` und in die vorgesehenen Google-Sheet-Tabs.

## 5. Google-Docs-Template-Engine & Adapter-Muster
- `src/services/documents/types.ts` definiert das Interface `DocumentExportAdapter`.
- **Standard (`googleDocsAdapter.ts`):** Generiert Google Docs API `batchUpdate`-Requests (A4 `595.28pt × 841.89pt`, S/W-Tabellenlayout, Checkboxen, `○ Basis`, `● GA`, `★ EA`, 4-Säulen-HA) sowie die 1-Klick-PDF-Export-URL (`https://docs.google.com/document/d/{id}/export?format=pdf`).
- **Layout- & Überlauf-Prüfung (`wochenblattLayout.ts`):** Überwacht das 2-Seiten-A4-Budget (`isOverTwoPages`) und erkennt Überträge aus Vorwochen (`hasCarryOverOverflow`).
- **Fallback (`docxFallbackAdapter.ts`):** Ermöglicht jederzeit das Umschalten auf einen Word-kompatiblen `.doc`/`.docx`-Export ohne Umbau der App-Logik.

## 6. Implementierte Phase-2-Module (Ausbau & Komfort)
- **Live-Modus fürs Klassenzimmer ([`LiveModeView.tsx`](file:///home/antigravity/lehrer-cockpit/src/components/live/LiveModeView.tsx)):** Direkter 4-Takt-Slides-Zugriff, 20 Stille-Starts über alle 4 Fächer, 12 Zero-Prep-Spiele aus `00_SYSTEM` und Phasen-Countdown.
- **1-Klick-Stellvertretungs-Knopf ([`SubstitutionModal.tsx`](file:///home/antigravity/lehrer-cockpit/src/components/cockpit/SubstitutionModal.tsx)):** Erzeugt via [`briefingGenerator.ts`](file:///home/antigravity/lehrer-cockpit/src/services/substitution/briefingGenerator.ts) ein kopier- und druckfertiges Tages-Briefing für Sabina Bajic / Stellvertretung.
- **Stellenpartnerin- & Eltern-Hub + 4-Säulen-HA ([`PartnerHaHubView.tsx`](file:///home/antigravity/lehrer-cockpit/src/components/hub/PartnerHaHubView.tsx)):** Offene Übergaben an Sabina, Elterngesprächs-Tracker (`X / 21 SuS`), 5 kopierbare Vorlagen und Bieler Schulferien / Entlastungswochen.
- **Schweizer Notenrechner ([`GradeCalculatorView.tsx`](file:///home/antigravity/lehrer-cockpit/src/components/grades/GradeCalculatorView.tsx)):** Lineare `1–6`-Skala mit Halbnoten-Rundung, automatischer `0.5×`-Gewichtung bei Französisch-Vokabulartests, CSV-Download und Export in Tab `Pruefungen_und_Noten` via [`sheetsSync.ts`](file:///home/antigravity/lehrer-cockpit/src/services/drive/sheetsSync.ts).
- **Erweiterte Automationen, Undo & Push-Erinnerungen:** Schwellenwert-Regler, eigener Regel-Editor ([`customRules.ts`](file:///home/antigravity/lehrer-cockpit/src/services/automations/customRules.ts)), Rückgängig-Snapshots im Protokoll sowie `scripts/push-reminder.gs` (Sonntag & Donnerstag 18:00 Uhr, Anleitung in `PUSH_REMINDER_SETUP.md`).

