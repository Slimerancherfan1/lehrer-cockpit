# Lehrer-Cockpit · Entwicklungs-Roadmap & Übergabe (`ROADMAP.md`)

Diese Datei dokumentiert den aktuellen Stand des Projekts **«Unterrichts-Selbstläufer 5. Klasse»** (`lehrer-cockpit`) und beschreibt exakt, was bereits umgesetzt wurde und was in **Phase 2** als Nächstes ansteht.

---

## Schnellstart für einen neuen Chat

Wenn du in einem neuen Chat direkt weiterarbeiten möchtest, kopiere einfach diesen Satz als ersten Prompt:

> **«Lies bitte `ROADMAP.md` und setze Phase 2 (Gamification & Nathin-Shop) Schritt für Schritt um.»**

---

## 1. Bereits umgesetzt (Stand: 11.12.2026)

### Basis-System & Phase-0/Core
- **Reine Client-Architektur** (React 19, TypeScript, Vite 6, Tailwind CSS v4, Zustand, IndexedDB + Google Drive API / OAuth 2.0) — keine fremden Drittserver, keine Schüler-Klarnamen.
- **4 Fächer (ohne Mathematik):** Deutsch (`deutsch`), Französisch (`franzoesisch`), NMG (`nmg`), Medien & Informatik (`mi` mit Halbklassen `HK A` / `HK B`).
- **Module im Cockpit:**
  - Start-Cockpit (`src/components/cockpit/CockpitView.tsx`) mit 1-Klick-Automations-Vorschlägen & Gemini Micro-Debrief Brücke
  - 30-Sekunden-Sprach- & Freitext-Debrief (`src/components/debrief/DebriefModal.tsx`, `src/services/debrief/debriefParser.ts`)
  - Pendenzen-Radar mit strikter Nachfass-Regel (`src/components/pendenzen/PendenzenView.tsx`)
  - Sonntagabend-Druck-Batch (`src/components/print/PrintBatchView.tsx`)
  - Dokumenten-Studio (2-seitiges A4-Wochenblatt, Google Docs API + `.docx` Fallback, Regel-Editor & Undo) (`src/components/studio/StudioView.tsx`)
  - Prüfungs-Radar inkl. 6-Schritte-Meilensteine, Stoff-Garantie, Nachhol-Tracker & Unterschriften (`src/components/exams/ExamsView.tsx`)
  - Schweizer Notenrechner 1–6 (`src/components/grades/GradeCalculatorView.tsx`)
  - Sabina & HA-Hub inkl. Stellvertretungs-Briefing (`src/components/hub/PartnerHaHubView.tsx`, `src/components/cockpit/SubstitutionModal.tsx`)
  - Freitags-Abhak-Modus (`src/components/friday/FridayCheckView.tsx`)
  - Google Drive Live-Sync, Konfliktschutz & Offline-Queue (`src/services/drive/driveSync.ts`, `src/components/settings/SettingsView.tsx`)

### Phase 1 (Gerade fertiggestellt & getestet)
1. **Schüler-Pseudonyme & Klassenliste verwalten**
   - `src/components/settings/StudentRosterEditor.tsx` (eingebettet in `SettingsView.tsx` unter `#students-editor`): Pseudonyme einzeln ändern, Halbklasse (`HK A` / `HK B`) wechseln, Kinder hinzufügen/löschen und über **«Alle Pseudonyme auf einmal einfügen»** per Copy-Paste komplett ersetzen.
   - Direktbuttons **«Pseudonyme anpassen»** in `FridayCheckView.tsx` und `PartnerHaHubView.tsx` (dynamische Klassengrösse statt fixer `21`).
   - `src/services/debrief/debriefParser.ts` erkennt neben Initialen (`L.M.`) auch frei gewählte Pseudonyme (z. B. `Fuchs`, `Luna`).

2. **Live-Modus mit direkter Feinplanung, Inline-Editor & Google-Drive-Sync**
   - `src/components/live/LiveModeView.tsx`: Zeigt pro Unterrichtslektion sofort die komplette Feinplanung (4-Takt-Ablauf mit 1-Klick-Timer je Takt, `○ Basis / ● GA / ★ EA`, Material, Reservationen, eigene Ablauf-Notizen) und ein Schnelleingabefeld für spontane Pendenzen.
   - Über **«Live bearbeiten»** direkt anpassbar und per **«Speichern & in Google Drive übernehmen»** (`syncLessonFeinplanungToDrive` & `readGoogleDocPlainText` in `src/services/drive/driveSync.ts`) in `00_Cockpit_State.json` sowie marker-basiert (`=== COCKPIT LIVE-FEINPLANUNG (<id>) ===`) in das verknüpfte Google Doc übertragbar, ohne bestehende Doc-Inhalte zu überschreiben.
   - Direkt-Sprung aus jeder `LessonCard.tsx` in den Live-Modus.

3. **Nathin als interaktiver KI-Cockpit-Guide**
   - `src/services/guide/nathinGuide.ts`, `src/components/layout/NathinBanner.tsx` & `src/components/layout/Sidebar.tsx`: Priorisiert automatisch alle offenen Aufgaben (Drive-Konflikte → überfällige Pendenzen → 1-Klick-Vorschläge → Prüfungs-Stoff-Garantie & Nachholtermine → ungeprüfte Feinplanungen → Grobplanungs-Lücken → Druck-Batch → Sabina-Übergaben → Freitags-Check).
   - Ein Klick auf die Meldung bzw. den CTA leitet direkt zum angezeigten Punkt (`Punkt X von Y`); mit **«Nächster»** kann vorgeblättert werden. Nathin resettet sich automatisch nach 15 Sek. Inaktivität, bei Tab-/Seitenwechsel, bei Rückkehr in den Browser-Tab sowie bei Queue-Änderungen wieder auf Punkt #1 (und bietet zusätzlich den Direkt-Reset **«Dringendster»**).
   - Ein Klick auf Nathin (Maskottchen/Header oder **«Alle (N)»**) öffnet ein Übersichtsmenü mit allen offenen Punkten nach Dringlichkeit; zusätzlich gibt es ein aufklappbares **Nathin-Guide**-Menü direkt in `Sidebar.tsx`. In `PendenzenView.tsx` wird die überfällige Pendenz automatisch angesteuert und hervorgehoben.

4. **Feinplanungen aktiv abfragen & durchdenken**
   - `src/components/planning/PlanungsCheckView.tsx` (Tab **Planungs-Check** in `Sidebar.tsx` & `MobileNav.tsx` sowie Kurzleiste in `CockpitView.tsx`):
   - **Sub-Tab «Feinplanungen durchdenken»**: Auch bereits im Drive vorhandene Feinplanungen bleiben auf `Noch prüfen`, bis sie über die 3-Punkte-Abfrage (4-Takt/Ablauf, Material/Kopien/Technik, Differenzierung/Zeitbudget) geprüft, um offene Organisations-Pendenzen oder Druckaufträge ergänzt und auf `Durchdacht ✅` (+15 XP) gesetzt wurden.

5. **Automatischer Grobplanungs-Check**
   - `src/services/planning/planningAudit.ts` & **Sub-Tab «Grobplanung prüfen»** in `PlanungsCheckView.tsx`:
   - Erkennt fehlende Wochenlektionen (`0/6` oder `< 6` gemäss Mo/Fr-Stundenplan) inkl. **1-Klick «6 Standard-Lektionen anlegen»**, M&I-Halbklassen-Ungleichgewichte, Prüfungs-Dichte (z. B. 2 Prüfungen am selben Tag), fehlende Stoff-Garantie, fehlende Wochenblätter, Zeitbudget-Engpässe durch Überträge sowie unvollständige Lektionsfelder. Wochenziele, HA-Fokus und neue Schulwochen können direkt gepflegt werden.

### Verifikation (Phase 1)
- `npm test`: **12 Test-Dateien, 31/31 Tests bestanden** (`debriefParser`, `planningAudit`, `nathinGuide`, `driveSync`, `automationEngine`, `customRules`, `conflictGuard`, `briefingGenerator`, `geminiBridge`, `wochenblattLayout`, `swissGrade`, `swissDate`).
- `npm run build`: `tsc -b && vite build` fehlerfrei abgeschlossen.
- Automatisches Deployment auf GitHub Pages bei Push auf `main` über `.github/workflows/deploy.yml`.

### Phase 2 (Gamification & Welt) + Phase 3: Unterrichts-Bereitschaft ("Wirklich Ready")
1. **Nächste-Woche- & 2-Wochen-Horizont-Erkennung (`src/services/planning/readinessEngine.ts`, `planningAudit.ts`)**
   - Automatische Wochenstatus-Synchronisation beim Datumswechsel (`syncWeekStatusesForDate`), Ferienwochen-Erkennung (`isBielHolidayWeek`) und 1-Klick-Anlage fehlender Schulwochen inkl. 6 Standard-Lektionen (`ensureWeekAndGenerateLessons`).
   - Erweiterte Google-Drive-Discovery (`driveDiscovery.ts`) sucht Feinplanungs-Docs auch direkt in `10_DEUTSCH`, `20_FRANZOESISCH`, `30_NMG`, `40_MEDIEN & INFORMATIK` und `01_PLANUNG/03_Wochenplanung`.
2. **Aktive Pendenzen-Verzahnung & Nathin-Guide (`PendenzenView.tsx`, `CockpitView.tsx`, `nathinGuide.ts`)**
   - Ungeprüfte oder fehlende Feinplanungen für den nächsten Schultag & die nächsten 2 Schulwochen erscheinen direkt im Pendenzen-Radar («Unterrichts-Sicherheit & Feinplanungen»), im Start-Cockpit-Banner und ganz vorne im Nathin-Guide («Am Montag geht es weiter...»).
   - Idempotente Einmal-Migration (`applyTeacherReadinessMigration`) trägt die offenen Kern-Pendenzen ein (NMG-Folgethema + Sabina-Meldung, offene Tests in Deutsch/NMG/M&I, Französisch-Termine prüfen, iPad Gamified Roadmap).
3. **6-Punkte-Durchspiel-Assistent ("Bin ich wirklich ready?") (`PlanungsCheckView.tsx`, `LiveModeView.tsx`)**
   - Prüft Ablauf, «Was sage ich den Kindern?», Material/Mitnehmen, ● GA & ★ EA für schnelle Kinder, Hausaufgaben/Gleichschritt und fachspezifische Checks (z. B. Französisch-Aussprache).
   - Zeigt Platzhalter-Blocker & Hinweise mit Inline-Quick-Fix und einem 1-Klick-Prompt für Gemini («Mit Gemini fixen»).
4. **Prüfungs-Klarheit & Freitags-GA-Gleichschritt (`ExamsView.tsx`, `FridayCheckView.tsx`)**
   - 4-Fach-Prüfungs-Ampel, neue Tests planen, Datum-Status «Ungefähr» vs. «Definitiv ✅», «An Sabina gemeldet ✅» & 1-Klick-Übersicht für Sabina kopieren.
   - Freitags-Check unterstützt bei `–` fehlendem Grundanspruch die direkte Erfassung der GA-Nachhol-HA bis nächste Woche inkl. Kontroll-Pendenz.

---

## 2. Als Nächstes — Backlog & Ideen

### Idee: iPad Gamified Schüler-Roadmap (mögliche Wochenblatt-Alternative)
- **Konzept:** Wie in Medien & Informatik für alle Fächer prüfen, ob die Kinder auf dem iPad eine gamifizierte Lern-Roadmap erhalten, die das klassische Papier-Wochenblatt ganz oder teilweise ersetzt.
- **Ziele:** SuS sehen jederzeit ihren eigenen Status/Fortschritt (○ Basis, ● GA, ★ EA erledigt vs. noch offen), welche Aufgaben als Nächstes anstehen und erhalten spielerisches Fortschritts-Feedback.
- **Offene Pendenz im Cockpit:** Als `pend-readiness-ipad-roadmap` im Pendenzen-Radar hinterlegt.

### Offene Details aus früherer Phase 2-Planung

Ziel von Phase 2 ist es, den Alltag mit einer klaren Übersicht («Wohin gehen wir?») motivierend und spürbar belohnend zu machen, ohne dass es im Klassenzimmer unruhig wirkt:

- [ ] **Datenmodell erweitern (`src/types/cockpit.ts` — rückwärtskompatibel!)**
  - Optionale Felder in `GamificationState`:
    - `coins?: number` (Cockpit-Münzen / Lemur-Sterne)
    - `comboCount?: number` / `lastActivityDate?: string` (Tages-/Wochen-Kombo)
    - `unlockedItems?: string[]` (gekaufte Shop-Items)
    - `equippedAccessory?: string | null` (aktives Nathin-Outfit/Accessoire)
    - `equippedTheme?: string | null` (optionales Banner-/Akzent-Theme)
    - `customRewards?: ShopRewardItem[]` (eigene Real-Life-Gutscheine)
    - `redeemedLog?: Array<{ id: string; itemId: string; title: string; redeemedAt: string; cost: number }>`
    - `unlockedAchievements?: string[]` (Meilenstein-Trophäen)
- [ ] **Münz- & Kombo-Logik (`src/store/useCockpitStore.ts` + eigener Service `src/services/gamification/gamificationEngine.ts`)**
  - Münzen & XP vergeben für:
    - Überfällige Pendenz abhaken / Nathin-Guide-Punkt erledigen
    - Feinplanung durchdenken (`Durchdacht ✅`)
    - Alle Lektionen eines Schultags erledigen / 30-Sek.-Debrief abschliessen
    - Druck-Batch oder Freitags-Check (alle SuS) komplettieren
    - Wochenabschluss mit Streak-Bonus
  - Einheitliche Gutschrift über Hilfsfunktion (ohne doppeltes Auslösen bei Toggle).
- [ ] **Nathin-Shop & Meilenstein-Vitrine (neuer Tab oder Bereich `src/components/gamification/ShopAndQuestsView.tsx`)**
  - **Kosmetische Nathin-Accessoires** (direkt sichtbar im SVG `NathinMascotSvg` in `NathinBanner.tsx`!): z. B. Detektiv-Hut, Wintermütze, goldene Sonnenbrille, Schal, Kaffee-Tasse, Krönchen.
  - **Real-Life-Lehrer-Gutscheine** (vordefiniert + selbst erstellbar): z. B. *«15 Min. früher Feierabend»*, *«Schoggipause ohne Korrektur»*, *«Zero-Prep-Spiel-Joker»*, *«Lieblingskaffee im Lehrerzimmer»* — mit 1-Klick einlösen und Verlauf.
  - **Trophäen-Vitrine & «Wohin gehen wir?»-Roadmap**: Klare Übersicht über nächste Level, Meilensteine (z. B. *«Planungs-Profi: 100 % durchdacht»*, *«Pendenzen-Null»*, *«4-Wochen-Streak»*) und Wochenziele.
- [ ] **Unit-Tests** für `gamificationEngine.ts` (Münzvergabe, Kauf mit zu wenig/genug Münzen, Einlösen, Trophäen-Freischaltung, Rückwärtskompatibilität bei altem `00_Cockpit_State.json`).
- [ ] **Build & Push**: `npm test`, `npm run build` und Push auf `origin/main` für GitHub Pages.

---

## 3. Technische Leitplanken für zukünftige Chats

- **System-Umgebung (Windows PowerShell):** Falls `node`/`npm` oder `git` nicht im Standard-`PATH` sind, vorab im Befehl ergänzen:
  ```powershell
  $env:PATH = "C:\Program Files\Git\cmd;C:\Program Files\nodejs;$env:PATH"
  ```
- **Checks vor jedem Push:**
  ```powershell
  npm test
  npm run build
  ```
- **Rückwärtskompatibilität:** Bestehende Nutzer-States in IndexedDB und `00_Cockpit_State.json` (Google Drive) dürfen beim Laden (`hydrate` und `mergeRemoteCockpitState` in `src/store/useCockpitStore.ts`) nie brechen — neue Felder im `CockpitState` immer optional halten oder mit sauberen Defaults mergen.
- **Datenschutz:** Strikte Trennung von Klarnamen — immer nur `student.initials` (Pseudonyme) verwenden.
