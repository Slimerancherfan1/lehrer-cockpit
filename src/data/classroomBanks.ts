import type { SubjectId } from '../types/cockpit';

export interface StilleStartItem {
  id: string;
  subject: SubjectId;
  title: string;
  prompt: string;
  solution: string;
}

export interface ZeroPrepGame {
  id: string;
  title: string;
  durationMin: 5 | 8 | 12;
  energy: 'Ruhig' | 'Mittel' | 'Bewegung';
  subjects: SubjectId[];
  setting: string;
  rules: string;
}

export interface CommunicationTemplate {
  id: string;
  title: string;
  audience: 'Eltern' | 'Stellenpartnerin';
  subjectLine: string;
  body: string;
}

export interface HolidayOrSpecialDay {
  id: string;
  title: string;
  dateRange: string;
  kind: 'ferien' | 'spezialtag' | 'entlastung';
  haEffect: string;
}

export const STILLE_START_BANK: StilleStartItem[] = [
  // Deutsch (5)
  {
    id: 'ss-de-1',
    subject: 'deutsch',
    title: 'Fangwörter-Falle',
    prompt: 'Welche 4 Wörter werden hier GROSS geschrieben? «beim schwimmen im see sah ich das schnelle fliegen der möwen.»',
    solution: 'Schwimmen, See, Fliegen, Möwen (2 Nomen + 2 nominalisierte Verben mit Artikel/Begleiter).',
  },
  {
    id: 'ss-de-2',
    subject: 'deutsch',
    title: 'Wortbausteine zerlegen',
    prompt: 'Zerlege in Vor-, Stamm- und Nachmorphem: 1) freundlich, 2) verpacken, 3) Unordnung.',
    solution: 'freund-lich · ver-pack-en · Un-ordn-ung',
  },
  {
    id: 'ss-de-3',
    subject: 'deutsch',
    title: 'Nomen-Maschine',
    prompt: 'Bilde aus diesen 3 Wörtern Nomen mit -heit, -keit oder -ung: 1) frei, 2) sauber, 3) üben.',
    solution: 'Freiheit, Sauberkeit, Übung',
  },
  {
    id: 'ss-de-4',
    subject: 'deutsch',
    title: 'ck / tz-Detektiv',
    prompt: 'Entscheide (k/ck oder z/tz) und begründe (kurzer vs. langer Vokal): Pa_et, Ka_e, Spie_el, Bli_, Wol_e.',
    solution: 'Paket (langes e/a), Katze (kurz), Spiegel (k/g hier Spiel: nein, Paket/Katze/Blitz/Wolke nach Konsonant!).',
  },
  {
    id: 'ss-de-5',
    subject: 'deutsch',
    title: 'Wortfamilie-Sprint',
    prompt: 'Schreibe in 2 Minuten mindestens 6 Wörter zur Wortfamilie «fahr-» ins Heft.',
    solution: 'fahren, Fahrer, Fahrrad, Abfahrt, Einfahrt, Gefahr, gefährlich, Fahrzeug...',
  },

  // Französisch (5)
  {
    id: 'ss-fr-1',
    subject: 'franzoesisch',
    title: '3-Wörter-Blitz (MF 5.1)',
    prompt: 'Übersetze leise ins Heft: 1) un événement, 2) impressionnant, 3) J’aime beaucoup…',
    solution: 'ein Ereignis · beeindruckend · Ich mag sehr…',
  },
  {
    id: 'ss-fr-2',
    subject: 'franzoesisch',
    title: 'W-Fragen-Check',
    prompt: 'Was bedeuten diese 5 Fragewörter? Quoi? · Où? · Quand? · Qui? · Combien?',
    solution: 'Was? · Wo? · Wann? · Wer? · Wie viel?',
  },
  {
    id: 'ss-fr-3',
    subject: 'franzoesisch',
    title: 'Zahlen-Warmup',
    prompt: 'Schreibe die Zahlen als Ziffern: 1) vingt-quatre, 2) cinquante-huit, 3) cent deux, 4) trois cents.',
    solution: '24 · 58 · 102 · 300',
  },
  {
    id: 'ss-fr-4',
    subject: 'franzoesisch',
    title: 'Aussprache c / ç',
    prompt: 'Lies leise und markiere alle weichen c (wie «s»): garçon, cacao, cinéma, français, école, merci.',
    solution: 'garçon, cinéma, français, merci (c vor e/i oder ç = weiches s).',
  },
  {
    id: 'ss-fr-5',
    subject: 'franzoesisch',
    title: 'Parallelwörter-Detektiv',
    prompt: 'Welche deutschen Wörter stecken darin? 1) une expérience, 2) dangereux, 3) la température, 4) observer.',
    solution: 'Experiment · gefährlich · Temperatur · beobachten',
  },

  // NMG (5)
  {
    id: 'ss-nmg-1',
    subject: 'nmg',
    title: 'Philosophische Frage',
    prompt: 'Welche Frage ist philosophisch (keine einzelne richtige Antwort)? A) Wie hoch ist der Eiffelturm? B) Was ist ein guter Freund? Begründe in 1 Satz.',
    solution: 'B — man kann nachdenken, begründen und verschiedene Meinungen haben.',
  },
  {
    id: 'ss-nmg-2',
    subject: 'nmg',
    title: 'Alltags-Wette (Stoffe)',
    prompt: 'Ein Eiswürfel liegt auf einer Metallpfanne, ein zweiter auf einem Holzbrett. Welcher schmilzt schneller? Tipp + 1 Satz Begründung!',
    solution: 'Metallpfanne — Metall leitet Raumwärme viel schneller zum Eiswürfel als Holz.',
  },
  {
    id: 'ss-nmg-3',
    subject: 'nmg',
    title: 'Löslichkeits-Check',
    prompt: 'Welche 2 Stoffe lösen sich NICHT in Wasser? Zucker · Sand · Salz · Öl · Brausetablette.',
    solution: 'Sand und Öl (bleiben als Feststoff bzw. Schicht getrennt).',
  },
  {
    id: 'ss-nmg-4',
    subject: 'nmg',
    title: 'Gerechte Schule',
    prompt: 'Nenne 1 Schulregel, die dir hilft, gut zu lernen, und erkläre in 1 Satz, warum sie fair ist.',
    solution: 'Freie Antwort — 2 SuS stellen ihre Begründung leise dem Tandem vor.',
  },
  {
    id: 'ss-nmg-5',
    subject: 'nmg',
    title: 'Feste & Symbole in Biel',
    prompt: 'Nenne 2 Feste, die Kinder in Biel feiern, und je 1 Sache, die dazugehört.',
    solution: 'z. B. Weihnachten, Eid al-Fitr, Chanukka, Diwali, Bieler Fasnacht…',
  },

  // Medien & Informatik (5)
  {
    id: 'ss-mi-1',
    subject: 'mi',
    title: 'Gute Suchbegriffe wählen',
    prompt: 'Du suchst Infos über den Steinbock. Welche Suchanfrage liefert bessere Treffer? A) «wie gross wird ein steinbock in den bergen» oder B) «Steinbock Steckbrief Nahrung Grösse»?',
    solution: 'B — klare Stichwörter statt ganzer Fragesätze liefern präzisere Suchresultate.',
  },
  {
    id: 'ss-mi-2',
    subject: 'mi',
    title: 'Bildquelle & Lizenz-Check',
    prompt: 'Warum nutzen wir für den Steckbrief Bilder von Pixabay statt ein beliebiges Bild per Rechtsklick zu kopieren?',
    solution: 'Pixabay-Bilder sind zur freien Weiterverwendung freigegeben (Urheberrecht beachten!).',
  },
  {
    id: 'ss-mi-3',
    subject: 'mi',
    title: 'Passwort-Sicherheit',
    prompt: 'Welches Passwort ist am sichersten? A) «123456» · B) «Fussball2026» · C) «4Kaffee!Wolke?9». Begründe kurz.',
    solution: 'C — lang, Mischung aus Gross-/Kleinbuchstaben, Zahlen & Sonderzeichen, kein einfaches Wort.',
  },
  {
    id: 'ss-mi-4',
    subject: 'mi',
    title: 'Kindersuchmaschine',
    prompt: 'Warum nutzen wir in der 5. Klasse «Helles Köpfchen» für erste Recherchen?',
    solution: 'Altersgerechte Sprache, geprüfte Kinderseiten und weniger Werbung/Ablenkung.',
  },
  {
    id: 'ss-mi-5',
    subject: 'mi',
    title: 'Tastatur-Warmup',
    prompt: 'Welche zwei Tasten auf der Tastatur haben kleine fühlbare Erhebungen für deine Zeigefinger?',
    solution: 'F (linker Zeigefinger) und J (rechter Zeigefinger) — Grundposition fürs 10-Finger-System.',
  },
];

export const ZERO_PREP_GAMES: ZeroPrepGame[] = [
  {
    id: 'game-1',
    title: 'Quiz-Quiz-Trade (Kärtchen-Tausch)',
    durationMin: 8,
    energy: 'Bewegung',
    subjects: ['deutsch', 'franzoesisch', 'nmg', 'mi'],
    setting: 'Ganze Klasse in Bewegung (Paare)',
    rules: 'Jedes Kind schreibt in 2 Min. 1 Frage vorne & Antwort hinten auf ein Zettelchen. Paare fragen sich gegenseitig, helfen sich, tauschen das Kärtchen und suchen neue Partner.',
  },
  {
    id: 'game-2',
    title: 'Double-Diamond Baseball (Ping-Pong)',
    durationMin: 12,
    energy: 'Mittel',
    subjects: ['deutsch', 'franzoesisch', 'nmg'],
    setting: '2 Klassenhälften, 2 Diamonds an der Tafel',
    rules: 'Fragen wechseln im Ping-Pong-Takt. Wer dran ist, wählt Single (1 Base), Double (2), Triple (3) oder Home Run (4). Bei Fehler fängt das andere Team mit offenem Heft zum Out.',
  },
  {
    id: 'game-3',
    title: 'Ping-Pong-Fussball an der Tafel',
    durationMin: 8,
    energy: 'Mittel',
    subjects: ['deutsch', 'franzoesisch', 'nmg', 'mi'],
    setting: '2 Teams, 10-Felder-Pfad zwischen zwei Toren',
    rules: 'Team wählt 1-, 2-, 3- oder 4-Felder-Frage und zieht den Magnet Richtung Tor. Verfehlt das Team, darf das andere Team die Frage stehlen und den Ball umdrehen.',
  },
  {
    id: 'game-4',
    title: 'Wortarten-Eckenlauf (4 Ecken)',
    durationMin: 5,
    energy: 'Bewegung',
    subjects: ['deutsch'],
    setting: '4 Raumecken (Nomen / Verb / Adjektiv / Rest)',
    rules: 'Lehrperson nennt ein Wort (auch Fangwörter wie «das Laufen»). Alle laufen still in die passende Ecke und beweisen zu zweit mit einer Probe.',
  },
  {
    id: 'game-5',
    title: 'Jacques a dit (Französisch-Bewegungsblitz)',
    durationMin: 5,
    energy: 'Bewegung',
    subjects: ['franzoesisch'],
    setting: 'Am Platz stehend',
    rules: 'Nur Befehle mit «Jacques a dit…» (z. B. touchez la tête, levez la main, comptez jusqu’à trois) werden ausgeführt. Wer ohne «Jacques a dit» reagiert, setzt 1 Runde als Schiedsrichter aus.',
  },
  {
    id: 'game-6',
    title: 'Rhythmus-Zählen ohne 7er-Reihe',
    durationMin: 5,
    energy: 'Ruhig',
    subjects: ['franzoesisch'],
    setting: 'Im Kreis oder reihenweise auf Französisch',
    rules: 'Reihum auf Französisch zählen (1, 2, 3…). Bei jeder Zahl mit 7 oder aus der 7er-Reihe wird geklatscht bzw. «Meuh!» gesagt.',
  },
  {
    id: 'game-7',
    title: 'Trashketball (Papierkorb-Wurf)',
    durationMin: 8,
    energy: 'Mittel',
    subjects: ['deutsch', 'franzoesisch', 'nmg', 'mi'],
    setting: '2–4 Teams, alle schreiben mit',
    rules: 'Alle Kinder lösen eine Frage kurz auf Notizpapier. Ein ausgelostes Kind antwortet: richtig = 1 Punkt + 1 Wurf mit einer Papierkugel für 1–2 Bonuspunkte.',
  },
  {
    id: 'game-8',
    title: 'Grudgeball (Herzen-Klau)',
    durationMin: 12,
    energy: 'Mittel',
    subjects: ['deutsch', 'franzoesisch', 'nmg'],
    setting: '4 Teams mit je 10 Herzen an der Tafel',
    rules: 'Richtige Antwort = 2 Herzen bei anderen Teams streichen + Bonus-Wurf in den Papierkorb (2–3 Herzen holen oder abziehen). Vorab klären: immer sportlich bleiben!',
  },
  {
    id: 'game-9',
    title: 'The Unfair Game (Zahlenraster 1–16)',
    durationMin: 12,
    energy: 'Mittel',
    subjects: ['deutsch', 'franzoesisch', 'nmg', 'mi'],
    setting: '3–4 Teams, Zahlen 1–16 an der Tafel',
    rules: 'Hinter jeder Zahl steckt geheim +5, +10, -5, ×2 oder Tauschen. Nach richtiger Antwort entscheidet das Team VOR dem Aufdecken: Behalten oder einem anderen Team schenken?',
  },
  {
    id: 'game-10',
    title: 'Team Board Races (Tafel-Staffette)',
    durationMin: 8,
    energy: 'Mittel',
    subjects: ['deutsch', 'franzoesisch', 'mi'],
    setting: '2er- oder 3er-Teams an Tafel / Mini-Whiteboard',
    rules: 'Nur wer den Stift hält, darf schreiben; das Team berät leise. Nach jeder Runde wechselt der Stift.',
  },
  {
    id: 'game-11',
    title: '3-2-1-Blitz-Rückblick',
    durationMin: 5,
    energy: 'Ruhig',
    subjects: ['deutsch', 'franzoesisch', 'nmg', 'mi'],
    setting: 'Ruhig am Platz / Tandem',
    rules: 'Jedes Kind nennt dem Tandem leise: 3 Dinge, die ich heute geübt habe · 2 Aha-Momente · 1 Frage, die noch offen ist.',
  },
  {
    id: 'game-12',
    title: 'Stille-Zählen bis 20',
    durationMin: 5,
    energy: 'Ruhig',
    subjects: ['nmg', 'deutsch', 'franzoesisch', 'mi'],
    setting: 'Ganze Klasse mit geschlossenen Augen / Blick zum Boden',
    rules: 'Die Klasse zählt gemeinsam von 1 bis 20 ohne Absprache. Sobald zwei Personen gleichzeitig eine Zahl sagen, startet die Klasse wieder bei 1. Perfekt vor dem Freitags-Ritual!',
  },
];

export const COMMUNICATION_TEMPLATES: CommunicationTemplate[] = [
  {
    id: 'tpl-exam',
    title: '1. Prüfungs-Vorankündigung an Eltern',
    audience: 'Eltern',
    subjectLine: 'Lernzielkontrolle [Fach] am [Datum]',
    body: `Liebe Eltern\n\nAm [Wochentag, Datum] schreiben wir in [Fach] eine Lernzielkontrolle zum Thema «[Thema]». Ihr Kind hat heute das Lernzielblatt mit den genauen Übungsseiten erhalten.\n\nIn der Woche vor der Prüfung ist das gezielte Üben mit diesem Blatt (ca. 10–15 Minuten pro Tag) die einzige geplante Hausaufgabe.\n\nFreundliche Grüsse\nSamuel Elsässer`,
  },
  {
    id: 'tpl-sick',
    title: '2. Stoff nachholen bei Krankheit / Absenz',
    audience: 'Eltern',
    subjectLine: 'Gute Besserung & verpasster Stoff ([Datum])',
    body: `Liebe Eltern\n\nIch wünsche [Vorname] weiterhin gute Besserung. Im Unterricht haben wir heute Folgendes behandelt: [Fach: Buch/Heft S. X].\n\nEs besteht kein Stress – [Vorname] soll zuerst ganz gesund werden. Das Wichtigste holen wir nach der Rückkehr gemeinsam oder in ruhigem Tempo anhand des Wochenblatts nach.\n\nFreundliche Grüsse\nSamuel Elsässer`,
  },
  {
    id: 'tpl-ha',
    title: '3. Sachliche Rückmeldung bei offenen Hausaufgaben / GA',
    audience: 'Eltern',
    subjectLine: 'Kurze Rückmeldung zu den Hausaufgaben / dem Wochenblatt',
    body: `Liebe Eltern\n\nKurze Info aus dem Unterricht: [Vorname] hat diese Woche den Grundanspruch im Fach [Fach] ([Heft/Buch S. X]) noch nicht ganz abgeschlossen. Bitte schauen Sie kurz mit [Vorname] ins Wochenblatt, damit die offenen Aufgaben bis [Wochentag] erledigt sind (Aufwand ca. 15 Minuten).\n\nVielen Dank für Ihre Unterstützung.\n\nFreundliche Grüsse\nSamuel Elsässer`,
  },
  {
    id: 'tpl-praise',
    title: '4. Positive Kurz-Rückmeldung (Erfolgserlebnis)',
    audience: 'Eltern',
    subjectLine: 'Schöne Rückmeldung aus dem Unterricht ([Fach])',
    body: `Liebe Eltern\n\nIch möchte Ihnen heute gerne eine positive Rückmeldung mitgeben: [Vorname] hat in [Fach] besonders aufmerksam mitgearbeitet und [konkretes Beispiel] sehr selbstständig gemeistert. Das macht richtig Freude!\n\nFreundliche Grüsse\nSamuel Elsässer`,
  },
  {
    id: 'tpl-sabina',
    title: '5. Kurze Übergabe-Notiz an Sabina Bajic',
    audience: 'Stellenpartnerin',
    subjectLine: 'Kurze Wochen-Übergabe 5. Klasse Plänke (Mi/Do)',
    body: `Hallo Sabina\n\nHier der aktuelle Stand aus meinen Tagen (Mo/Fr) für deine Lektionen am Mi/Do:\n- Besonderheiten Klasse / Kinder: [Notiz]\n- Offene Nachholtermine / Prüfungen: [Details]\n- Wichtige Eltern-Kontakte / Material: [Details]\n\nDanke dir und liebe Grüsse\nSamuel`,
  },
];

export const BIEL_SCHOOL_HOLIDAYS_2026_27: HolidayOrSpecialDay[] = [
  {
    id: 'hol-biling',
    title: 'Bilingualer Tag (Schulhaus Plänke)',
    dateRange: 'Fr, 20.11.2026 (KW 47)',
    kind: 'spezialtag',
    haEffect: 'Keine neuen Hausaufgaben für ausgefallene Fächer (Französisch & NMG).',
  },
  {
    id: 'hol-entlast',
    title: 'Prüfungs-Entlastungswoche «The Meuh Day» & NMG-Poster',
    dateRange: '30.11.–04.12.2026 (KW 49)',
    kind: 'entlastung',
    haEffect: 'Einzige HA: gezielte Vorbereitung anhand der Lernzielblätter (keine Arbeitsheft-HA).',
  },
  {
    id: 'hol-xmas',
    title: 'Weihnachtsferien (Stadt Biel)',
    dateRange: 'Sa, 19.12.2026 – So, 03.01.2027',
    kind: 'ferien',
    haEffect: 'Keine Ferien-Hausaufgaben.',
  },
  {
    id: 'hol-sport',
    title: 'Sportferien (Stadt Biel)',
    dateRange: 'Sa, 13.02. – So, 21.02.2027 (KW 07)',
    kind: 'ferien',
    haEffect: 'Keine Ferien-Hausaufgaben.',
  },
  {
    id: 'hol-spring',
    title: 'Frühlingsferien (Stadt Biel)',
    dateRange: 'Sa, 10.04. – So, 25.04.2027 (KW 15–16)',
    kind: 'ferien',
    haEffect: 'Keine Ferien-Hausaufgaben.',
  },
  {
    id: 'hol-auffahrt',
    title: 'Auffahrts-Brücke (Do/Fr schulfrei)',
    dateRange: 'Do, 06.05. – Fr, 07.05.2027 (KW 18)',
    kind: 'spezialtag',
    haEffect: 'Keine Wochenend-Hausaufgaben über Auffahrt (nur 5 Min. Wortschatz vor Mo 10.05.).',
  },
  {
    id: 'hol-pfingst',
    title: 'Pfingstmontag (schulfrei)',
    dateRange: 'Mo, 17.05.2027 (KW 20)',
    kind: 'spezialtag',
    haEffect: 'Nur Freitags-Lektionen & HK-B-Ausgleich in M&I.',
  },
  {
    id: 'hol-summer',
    title: 'Sommerferienbeginn (Stadt Biel)',
    dateRange: 'Ab Sa, 03.07.2027',
    kind: 'ferien',
    haEffect: 'Schuljahresabschluss.',
  },
];

export const FOUR_PILLAR_HA_GUIDE = [
  {
    pillar: '1. Sinn-Aufgabe (10–15 Min.)',
    desc: 'Kurzes, eigenständiges Festigen ohne Elternhilfe (z. B. 5 Min. Wörter üben oder Lernzielblatt prüfen).',
  },
  {
    pillar: '2. Sicherung ● GA',
    desc: 'Angefangener Grundanspruch wird nur dann zu Hause beendet, wenn ein klares Rückstand-Signal vorliegt.',
  },
  {
    pillar: '3. Prüfungs-Entlastung',
    desc: 'In Wochen mit LZK/Evaluation entfällt jede zusätzliche Arbeitsheft-HA zugunsten der Prüfungsvorbereitung.',
  },
  {
    pillar: '4. Ferien- & Spezialtag-Schutz',
    desc: 'Vor Bieler Schulferien und an Spezialtagen (Bilingualer Tag, Auffahrts-Brücke) bleiben Wochenenden HA-frei.',
  },
];
