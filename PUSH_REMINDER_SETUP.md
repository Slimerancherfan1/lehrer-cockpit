# Push-Erinnerungen einrichten (3-Minuten-Anleitung · `push-reminder.gs`)

Mit diesem kleinen Google Apps Script schickt dir dein eigenes Google-Konto jeden **Sonntagabend (18:00 Uhr)** vor dem Druck-Batch und jeden **Donnerstagabend (18:00 Uhr)** vor dem langen Freitag automatisch eine kurze **5-Zeilen-Zusammenfassung** per E-Mail (inkl. Direktlink ins Cockpit).

---

## Schritt 1: Apps Script anlegen (1 Min.)
1. Öffne `https://script.google.com/` mit deinem Google-Konto.
2. Klicke auf **Neues Projekt** und benenne es z. B. **`Cockpit-Push-Reminder`**.
3. Lösche den Platzhalter-Code in `Code.gs` und füge den gesamten Inhalt von `scripts/push-reminder.gs` ein (kannst du auch direkt im Cockpit unter **Drive & Einstellungen** kopieren).

## Schritt 2: 3 Konfigurationszeilen ausfüllen (1 Min.)
Passe ganz oben im Script unter `COCKPIT_CONFIG` diese 3 Werte an:
- `ROOT_FOLDER_ID`: Deine Google-Drive-Hauptordner-ID von `Unterricht 5. Klasse 2026–27`.
- `RECIPIENT_EMAIL`: Deine eigene E-Mail-Adresse.
- `COCKPIT_URL`: Die Adresse, unter der du dein Cockpit öffnest.

## Schritt 3: Testen & Zeitplan aktivieren (1 Min.)
1. Wähle oben im Dropdown die Funktion **`testSendReminderNow`** und klicke auf **Ausführen** (beim ersten Mal Berechtigungen für Drive & E-Mail bestätigen).
2. Prüfe kurz dein Postfach: Du erhältst sofort die erste 5-Zeilen-Mail.
3. Wähle danach im Dropdown die Funktion **`setupWeeklyTriggers`** und klicke einmal auf **Ausführen**.
4. Fertig! Ab sofort laufen die Trigger jeden **Sonntag um 18:00 Uhr** und **Donnerstag um 18:00 Uhr** vollautomatisch in deinem eigenen Google-Konto.
