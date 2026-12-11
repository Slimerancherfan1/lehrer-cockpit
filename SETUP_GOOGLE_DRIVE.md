# Google Drive Live-Anbindung (5-Minuten-Anleitung)

Diese Anleitung verbindet das Lehrer-Cockpit direkt über OAuth 2.0 aus deinem Browser mit deinem eigenen Google Drive – **ohne Drittserver** und ohne dass Schülerdaten das eigene Google-Konto verlassen.

---

## Schritt 1: Google Cloud Projekt & APIs aktivieren (2 Min.)
1. Öffne die Google Cloud Console unter `https://console.cloud.google.com/` und melde dich mit deinem Google-Konto an.
2. Erstelle ein neues Projekt, z. B. **`Unterricht-Cockpit-5Kl`**.
3. Gehe im Menü zu **APIs & Dienste → Bibliothek** und aktiviere diese **drei APIs**:
   - **Google Drive API**
   - **Google Docs API**
   - **Google Sheets API**

## Schritt 2: OAuth-Zustimmungsbildschirm & Client-ID erstellen (2 Min.)
1. Gehe zu **APIs & Dienste → OAuth-Zustimmungsbildschirm** (Typ: *Extern*, Testmodus reicht völlig für den Eigengebrauch; füge deine eigene Google-Mailadresse unter **Testnutzer** hinzu!).
2. Gehe zu **APIs & Dienste → Anmeldedaten → Anmeldedaten erstellen → OAuth-Client-ID**.
3. Anwendungstyp: **Webanwendung**, Name z. B. `Lehrer-Cockpit`.
4. Trage unter **Autorisierte JavaScript-Quellen** deine App-Adressen ein:
   - Für die Live-Website (GitHub Pages): `https://slimerancherfan1.github.io` (*wichtig: nur die Origin ohne `/lehrer-cockpit/` und ohne abschliessenden Schrägstrich*).
   - Optional für lokalen Betrieb: `http://localhost:5173`.
5. Kopiere die erzeugte **Client-ID** (endet auf `.apps.googleusercontent.com`).

## Schritt 3: Hauptordner-ID aus Google Drive kopieren (30 Sek.)
1. Öffne in Google Drive deinen Hauptordner **`Unterricht 5. Klasse 2026–27`**.
2. Kopiere die ID aus der Adresszeile des Browsers nach `/folders/`, z. B.:
   `https://drive.google.com/drive/folders/DEINE_ORDNER_ID` → `DEINE_ORDNER_ID`.

## Schritt 4: In `.env.local` oder direkt in den Cockpit-Einstellungen eintragen (30 Sek.)
Lege im Projektordner `/home/antigravity/lehrer-cockpit` eine Datei `.env.local` an (Vorlage: `.env.example`):

```env
VITE_GOOGLE_CLIENT_ID=DEINE_CLIENT_ID.apps.googleusercontent.com
VITE_GOOGLE_DRIVE_ROOT_FOLDER_ID=DEINE_ORDNER_ID
```

Alternativ kannst du beide Werte auch direkt im Tab **Drive & Einstellungen** in der Web-App eintragen.

## Schritt 5: Verbinden & testen
1. Starte die App neu, falls du `.env.local` geändert hast, und öffne den Tab **Drive & Einstellungen**.
2. Wähle **Google-Drive-Live-Modus** und klicke auf **«Mit Google Drive verbinden & Ordner einlesen»**.
3. Die App findet automatisch anhand der Ordner- und Dateinamen:
   - `01_PLANUNG/00_Planungsstand_SJ2026-27`
   - `01_PLANUNG/.../01_Jahres_und_Quartalsplanung_SJ2026-27`
   - `01_PLANUNG/03_Wochenplanung/01_Aktuelles_Wochenblatt`
   - `70_ELTERNGESPRAECHE_UND_BEURTEILUNG/00_Beurteilung_Noten_und_Beobachtungen_SJ2026-27`
   - sowie die zentrale Zustandsdatei `01_PLANUNG/00_Cockpit_State.json` (wird beim ersten Sync automatisch angelegt, falls sie noch nicht existiert).

## Konfliktschutz-Hinweis
Sobald ein Dokument über die App verknüpft ist, prüft das Cockpit vor jedem Schreibvorgang die Drive-`modifiedTime`. Falls du ein Dokument zwischendurch direkt in Google Drive bearbeitet hast, erscheint ein Vergleichs-Dialog, statt etwas blind zu überschreiben.
