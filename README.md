# Unterrichts-Selbstläufer · 5. Klasse Cockpit

Modernes, übersichtliches und dezent gamifiziertes Lehrer-Cockpit für den Unterrichtsalltag (5. Klasse Primar, Schulhaus Plänke, Biel · 21 SuS · 4 Fächer: Deutsch, Französisch, NMG, Medien & Informatik).

- **Live-Website:** https://slimerancherfan1.github.io/lehrer-cockpit/

## Datenschutz & Betriebsmodi

- **Rein clientseitige Web-App:** Keine fremden Drittserver, kein Tracking und keine realen Schüler-Klarnamen im Code oder Repository. Im Demo-Modus arbeitet die App ausschliesslich mit anonymisierten Initialen (`A.B.` bis `X.Y.`).
- **Google-Drive-Live-Modus:** Im Live-Betrieb kommuniziert dein Browser über OAuth 2.0 direkt mit deinem eigenen Google Drive (Drive, Docs, Sheets) inkl. Konfliktschutz (`modifiedTime`-Prüfung) und lokalem Offline-Puffer (`localStorage`).

## Funktionsumfang (Phase 1 & Phase 2)

- **Start-Cockpit:** Dringend-Leiste, nächster Schultag (Mo/Fr), 4-Takt-Ablauf und 1-Klick-Freigaben.
- **Live-Modus:** 20 Stille-Start-Impulse (`00_SYSTEM`), 12 Zero-Prep-Spiele, Lektions- & Phasentimer.
- **30-Sekunden-Debrief & Pendenzen-Radar:** Strukturierter Parser, strikte Nachfass-Regel für Überfälliges, Offline-Queue.
- **Wochenblatt-Studio & Regeln:** 2-seitige A4-Druckvorschau (S/W Toner-Spar), Überlauf-Warnung, Konfigurierbarer Regel-Editor inkl. Rückgängig-Funktion.
- **Prüfungs-Radar & Schweizer Notenrechner:** 6-Schritte-Meilensteine, Absenzen-/Nachhol-Tracker, Unterschriften-Rücklauf, Berner Notenskala (`(Punkte / Max) * 5 + 1`, Halbnoten, `0.5×` Französisch-Vokabulartests).
- **Stellenpartnerin-, Eltern- & HA-Hub + Push:** Sabina-Übergaben, 3-Sätze-Elterngespräche (`21 SuS`), 1-Klick-Stellvertretungs-Briefing, 4-Säulen-HA & `push-reminder.gs`.

## Weiterführende Anleitungen

- [Google Drive Live-Anbindung (OAuth 2.0)](./SETUP_GOOGLE_DRIVE.md)
- [Push-Erinnerungen per Google Apps Script (So & Do 18:00)](./PUSH_REMINDER_SETUP.md)
- [Architektur & Datenmodell](./ARCHITECTURE.md)

## Lokale Entwicklung & Automatisches Deployment

```bash
npm install
npm test        # Vitest Unit-Tests
npm run dev     # Lokaler Entwicklungsserver
npm run build   # TypeScript-Check + Vite-Produktionsbuild (dist/)
```

Jeder Push auf den Branch `main` löst automatisch den Workflow [.github/workflows/deploy.yml](./.github/workflows/deploy.yml) aus, führt Tests und Build aus und veröffentlicht die aktuelle Version auf GitHub Pages.
