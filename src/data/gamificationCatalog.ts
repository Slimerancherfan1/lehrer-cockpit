import type {
  BuildingCategory,
  BuildingKindId,
  QuestItem,
  RealLifeRewardItem,
  WorldThemeId,
} from '../types/cockpit';

export interface BuildingDefinition {
  id: BuildingKindId;
  name: string;
  subtitle: string;
  category: BuildingCategory;
  emoji: string;
  costCoins: number;
  costStars?: number;
  upgradeCostCoins: [number, number]; // [Lv1->Lv2, Lv2->Lv3]
  growthSteps: number;
  baseHarvestCoins: number;
  harvestStars?: number;
  bonusLabel: string;
  printBonusPct?: number;
  pendenzBonusPct?: number;
  lessonBonusPct?: number;
  harvestBonusPct?: number;
  debriefBonusPct?: number;
  examBonusPct?: number;
  dailyBonusCoins?: number;
  graceShield?: boolean;
}

export const BUILDING_CATALOG: Record<BuildingKindId, BuildingDefinition> = {
  weizenfeld: {
    id: 'weizenfeld',
    name: 'Goldenes Weizenfeld',
    subtitle: 'Wächst schnell mit jeder erledigten Lektion & Pendenz',
    category: 'bauernhof',
    emoji: '🌾',
    costCoins: 40,
    upgradeCostCoins: [60, 120],
    growthSteps: 2,
    baseHarvestCoins: 28,
    bonusLabel: 'Schnelle Ernte alle 2 Aktionen (+28 🪙)',
  },
  apfelhain: {
    id: 'apfelhain',
    name: 'Sonnen-Apfelhain',
    subtitle: 'Knackige Äpfel & +10% Coins auf jede Lektion',
    category: 'bauernhof',
    emoji: '🍎',
    costCoins: 75,
    upgradeCostCoins: [95, 175],
    growthSteps: 3,
    baseHarvestCoins: 45,
    bonusLabel: '+10% Coins bei Lektionen & Ernte +45 🪙',
    lessonBonusPct: 10,
  },
  bienenstock: {
    id: 'bienenstock',
    name: 'Fleissiger Bienenstock',
    subtitle: 'Goldener Honig-Boost für abgehakte Pendenzen',
    category: 'bauernhof',
    emoji: '🐝',
    costCoins: 90,
    upgradeCostCoins: [110, 190],
    growthSteps: 3,
    baseHarvestCoins: 50,
    bonusLabel: '+15% Coins bei Pendenzen & Ernte +50 🪙',
    pendenzBonusPct: 15,
  },
  schafweide: {
    id: 'schafweide',
    name: 'Schafweide «Guter Hirte»',
    subtitle: 'Friedliche Weide mit extra Morgen-Segen',
    category: 'bauernhof',
    emoji: '🐑',
    costCoins: 120,
    upgradeCostCoins: [140, 240],
    growthSteps: 3,
    baseHarvestCoins: 65,
    bonusLabel: '+10 🪙 beim täglichen Segen & Ernte +65 🪙',
    dailyBonusCoins: 10,
  },
  bauernhaus: {
    id: 'bauernhaus',
    name: 'Gemütliches Bauernhaus',
    subtitle: 'Das Herz deines Hofes · Schützt deinen Wochen-Streak',
    category: 'bauernhof',
    emoji: '🏡',
    costCoins: 180,
    upgradeCostCoins: [200, 320],
    growthSteps: 4,
    baseHarvestCoins: 95,
    bonusLabel: 'Streak-Schutzschild & Ernte +95 🪙',
    graceShield: true,
  },
  windmuehle: {
    id: 'windmuehle',
    name: 'Alte Windmühle',
    subtitle: 'Veredelt den Ertrag aller Ernten auf der Insel',
    category: 'bauernhof',
    emoji: '🌬️',
    costCoins: 240,
    upgradeCostCoins: [260, 420],
    growthSteps: 4,
    baseHarvestCoins: 110,
    bonusLabel: '+25% auf ALLE Gebäude-Ernten!',
    harvestBonusPct: 25,
  },
  gebetskapelle: {
    id: 'gebetskapelle',
    name: 'Kleine Licht-Kapelle',
    subtitle: 'Ort der Stille & Kraft · Schenkt Segens-Sterne',
    category: 'glaube',
    emoji: '⛪',
    costCoins: 110,
    upgradeCostCoins: [140, 240],
    growthSteps: 3,
    baseHarvestCoins: 40,
    harvestStars: 1,
    bonusLabel: '+1 ✨ Segens-Stern pro Ernte & +15 🪙 Tages-Segen',
    dailyBonusCoins: 15,
  },
  olivenbaum: {
    id: 'olivenbaum',
    name: 'Uralter Olivenbaum',
    subtitle: 'Wurzeln des Friedens · Spendet Coins & Sterne',
    category: 'glaube',
    emoji: '🫒',
    costCoins: 150,
    upgradeCostCoins: [180, 290],
    growthSteps: 3,
    baseHarvestCoins: 60,
    harvestStars: 1,
    bonusLabel: '+1 ✨ pro Ernte & +10% Coins auf Debriefs',
    debriefBonusPct: 10,
  },
  lagerfeuer: {
    id: 'lagerfeuer',
    name: 'Gemeinschafts-Lagerfeuer',
    subtitle: 'Wärme für Teamarbeit mit Sabina & Eltern',
    category: 'glaube',
    emoji: '🔥',
    costCoins: 100,
    upgradeCostCoins: [120, 210],
    growthSteps: 3,
    baseHarvestCoins: 55,
    bonusLabel: '+15% Coins bei Team- & Sabina-Aufgaben',
    lessonBonusPct: 5,
  },
  wasserfall: {
    id: 'wasserfall',
    name: 'Kristall-Wasserfall',
    subtitle: 'Lebendiges Wasser für deine schwebende Oase',
    category: 'glaube',
    emoji: '🌊',
    costCoins: 210,
    upgradeCostCoins: [220, 360],
    growthSteps: 4,
    baseHarvestCoins: 90,
    harvestStars: 1,
    bonusLabel: '+15% Ernte-Boost & +1 ✨ pro Ernte',
    harvestBonusPct: 15,
  },
  drucker_werkstatt: {
    id: 'drucker_werkstatt',
    name: 'Turbo-Druck-Schmiede',
    subtitle: 'Macht jeden abgehakten Druckauftrag zur Goldgrube!',
    category: 'abgespaced',
    emoji: '🖨️',
    costCoins: 140,
    upgradeCostCoins: [170, 290],
    growthSteps: 3,
    baseHarvestCoins: 75,
    bonusLabel: '+50% Bonus-Coins auf ALLE Druckaufträge!',
    printBonusPct: 50,
  },
  observatorium: {
    id: 'observatorium',
    name: 'Sternen-Observatorium',
    subtitle: 'Blick in den Kosmos · Schürft Sterne & Debrief-XP',
    category: 'abgespaced',
    emoji: '🔭',
    costCoins: 260,
    costStars: 2,
    upgradeCostCoins: [280, 440],
    growthSteps: 4,
    baseHarvestCoins: 115,
    harvestStars: 1,
    bonusLabel: '+25% Debrief-Coins & +1 ✨ pro Ernte',
    debriefBonusPct: 25,
  },
  kristall_gewaechshaus: {
    id: 'kristall_gewaechshaus',
    name: 'Kristall-Gewächshaus',
    subtitle: 'Schwebende Licht-Pflanzen & +20% Lektions-Ertrag',
    category: 'abgespaced',
    emoji: '💎',
    costCoins: 290,
    upgradeCostCoins: [300, 460],
    growthSteps: 3,
    baseHarvestCoins: 135,
    bonusLabel: '+20% Coins bei Lektionen & Ernte +135 🪙',
    lessonBonusPct: 20,
  },
  leuchtturm: {
    id: 'leuchtturm',
    name: 'Kosmos-Leuchtturm',
    subtitle: 'Leuchtet durch stürmische Prüfungswochen',
    category: 'abgespaced',
    emoji: '🗼',
    costCoins: 320,
    upgradeCostCoins: [340, 500],
    growthSteps: 4,
    baseHarvestCoins: 140,
    bonusLabel: '+35% Coins bei Prüfungen & Freitags-Checks',
    examBonusPct: 35,
  },
  bibliothek: {
    id: 'bibliothek',
    name: 'Schwebende Bibliothek',
    subtitle: 'Weisheit für die 5. Klasse · Stärkt Planung & Checks',
    category: 'abgespaced',
    emoji: '📚',
    costCoins: 220,
    upgradeCostCoins: [240, 380],
    growthSteps: 3,
    baseHarvestCoins: 100,
    bonusLabel: '+20% Coins bei Feinplanung & Pendenzen',
    pendenzBonusPct: 20,
  },
  raumhafen: {
    id: 'raumhafen',
    name: 'Himmels-Raumhafen',
    subtitle: 'Abgespacetes Weltwunder · Bringt Mega-Ernten!',
    category: 'abgespaced',
    emoji: '🚀',
    costCoins: 480,
    costStars: 4,
    upgradeCostCoins: [480, 750],
    growthSteps: 4,
    baseHarvestCoins: 240,
    harvestStars: 2,
    bonusLabel: '+240 🪙 & +2 ✨ pro Ernte · +20% Gesamt-Boost',
    harvestBonusPct: 20,
  },
};

export const BUILDING_LIST: BuildingDefinition[] = Object.values(BUILDING_CATALOG);

export interface WorldThemeDefinition {
  id: WorldThemeId;
  name: string;
  description: string;
  emoji: string;
  costCoins: number;
  costStars?: number;
  skyClass: string;
  islandTopClass: string;
  islandEdgeClass: string;
  tileBgClass: string;
  celestialMode: 'sun' | 'autumn' | 'stars' | 'oasis' | 'aurora';
}

export const WORLD_THEMES: Record<WorldThemeId, WorldThemeDefinition> = {
  morgenwiese: {
    id: 'morgenwiese',
    name: 'Sonnige Morgenwiese',
    description: 'Frisches Gras, sanfte Morgenwolken & goldene Sonnenstrahlen.',
    emoji: '🌤️',
    costCoins: 0,
    skyClass: 'from-sky-300 via-cyan-100 to-emerald-100 dark:from-sky-950 dark:via-slate-900 dark:to-emerald-950',
    islandTopClass: 'from-emerald-300 via-lime-200 to-emerald-400 dark:from-emerald-900 dark:via-emerald-800 dark:to-teal-900',
    islandEdgeClass: 'from-amber-700 to-stone-800',
    tileBgClass: 'bg-emerald-50/75 border-emerald-400/50 hover:bg-emerald-100/90 dark:bg-emerald-950/50 dark:border-emerald-700/60',
    celestialMode: 'sun',
  },
  goldener_herbst: {
    id: 'goldener_herbst',
    name: 'Goldener Erntehain',
    description: 'Warmes Bernsteinlicht, Erntedank-Atmosphäre & Kupfer-Laub.',
    emoji: '🍂',
    costCoins: 180,
    skyClass: 'from-amber-200 via-orange-100 to-rose-100 dark:from-amber-950 dark:via-stone-900 dark:to-orange-950',
    islandTopClass: 'from-amber-300 via-yellow-200 to-orange-300 dark:from-amber-900 dark:via-orange-900 dark:to-stone-800',
    islandEdgeClass: 'from-orange-900 to-stone-900',
    tileBgClass: 'bg-amber-50/80 border-amber-400/60 hover:bg-amber-100/90 dark:bg-amber-950/50 dark:border-amber-700/60',
    celestialMode: 'autumn',
  },
  himmels_oase: {
    id: 'himmels_oase',
    name: 'Friedens-Oase',
    description: 'Türkisblaues Quellwasser, Palmenlicht & goldener Schimmer.',
    emoji: '🏝️',
    costCoins: 280,
    costStars: 2,
    skyClass: 'from-teal-200 via-sky-100 to-amber-100 dark:from-teal-950 dark:via-cyan-950 dark:to-slate-900',
    islandTopClass: 'from-teal-200 via-emerald-200 to-amber-200 dark:from-teal-900 dark:via-emerald-900 dark:to-amber-900',
    islandEdgeClass: 'from-amber-600 to-teal-900',
    tileBgClass: 'bg-teal-50/80 border-teal-400/50 hover:bg-teal-100/90 dark:bg-teal-950/50 dark:border-teal-700/60',
    celestialMode: 'oasis',
  },
  sternen_kosmos: {
    id: 'sternen_kosmos',
    name: 'Sternen-Kosmos',
    description: 'Abgespacete schwebende Insel im tiefvioletten Sternenmeer.',
    emoji: '🌌',
    costCoins: 360,
    costStars: 3,
    skyClass: 'from-indigo-950 via-purple-900 to-slate-950',
    islandTopClass: 'from-indigo-400 via-violet-300 to-cyan-300 dark:from-indigo-900 dark:via-purple-900 dark:to-slate-900',
    islandEdgeClass: 'from-purple-900 to-slate-950',
    tileBgClass: 'bg-indigo-950/60 border-violet-400/50 hover:bg-indigo-900/75 text-white',
    celestialMode: 'stars',
  },
  nordlicht_gipfel: {
    id: 'nordlicht_gipfel',
    name: 'Nordlicht-Kathedrale',
    description: 'Schillernde Aurora Borealis über kristallklaren Berggipfeln.',
    emoji: '✨',
    costCoins: 460,
    costStars: 4,
    skyClass: 'from-emerald-950 via-cyan-900 to-indigo-950',
    islandTopClass: 'from-cyan-200 via-emerald-200 to-sky-300 dark:from-cyan-950 dark:via-emerald-950 dark:to-slate-900',
    islandEdgeClass: 'from-slate-700 to-slate-950',
    tileBgClass: 'bg-cyan-950/50 border-emerald-400/50 hover:bg-cyan-900/70 text-white',
    celestialMode: 'aurora',
  },
};

export const WORLD_THEME_LIST: WorldThemeDefinition[] = Object.values(WORLD_THEMES);

export interface CosmeticDefinition {
  id: string;
  slot: 'hat' | 'aura' | 'companion' | 'title';
  name: string;
  description: string;
  emoji: string;
  costCoins: number;
  costStars?: number;
}

export const COSMETIC_CATALOG: CosmeticDefinition[] = [
  // Hüte
  { id: 'hat-none', slot: 'hat', name: 'Kein Hut', description: 'Klassischer Lehrer-Look', emoji: '🙂', costCoins: 0 },
  { id: 'hat-straw', slot: 'hat', name: 'Bauernhof-Strohhut', description: 'Perfekt für sonnige Erntetage', emoji: '👒', costCoins: 60 },
  { id: 'hat-cap', slot: 'hat', name: 'Entdecker-Cap', description: 'Frischer Wind fürs Schulzimmer', emoji: '🧢', costCoins: 90 },
  { id: 'hat-visor', slot: 'hat', name: 'Astro-Helmvisier', description: 'Abgespacet für den Sternen-Kosmos', emoji: '👩‍🚀', costCoins: 160 },
  { id: 'hat-crown', slot: 'hat', name: 'Goldene Krone', description: 'Meister des Wochen-Overviews', emoji: '👑', costCoins: 260, costStars: 2 },
  { id: 'hat-halo', slot: 'hat', name: 'Licht-Heiligenschein', description: 'Strahlender Segen über dir', emoji: '😇', costCoins: 220, costStars: 3 },

  // Auren
  { id: 'aura-none', slot: 'aura', name: 'Schlicht', description: 'Ohne Leuchteffekt', emoji: '⚪', costCoins: 0 },
  { id: 'aura-sun', slot: 'aura', name: 'Morgenlicht-Aura', description: 'Sanfter goldener Sonnenschein', emoji: '☀️', costCoins: 80 },
  { id: 'aura-stardust', slot: 'aura', name: 'Sternenstaub', description: 'Funkelnde Partikel um deinen Avatar', emoji: '✨', costCoins: 140 },
  { id: 'aura-rainbow', slot: 'aura', name: 'Friedensbogen', description: 'Leuchtende Verheissungs-Farben', emoji: '🌈', costCoins: 210, costStars: 2 },
  { id: 'aura-galaxy', slot: 'aura', name: 'Supernova-Nebel', description: 'Kosmische Energie im Lehrerzimmer', emoji: '🌀', costCoins: 320, costStars: 3 },

  // Begleiter
  { id: 'comp-nathin', slot: 'companion', name: 'Nathin der Lemur', description: 'Dein treuer Cockpit-Gefährte', emoji: '🐒', costCoins: 0 },
  { id: 'comp-sheep', slot: 'companion', name: 'Wolliges Schäfchen', description: 'Direkt von der Schafweide', emoji: '🐑', costCoins: 110 },
  { id: 'comp-dove', slot: 'companion', name: 'Friedenstaube', description: 'Trägt einen kleinen Olivenzweig', emoji: '🕊️', costCoins: 150, costStars: 1 },
  { id: 'comp-drucki', slot: 'companion', name: 'Mini-Drucker «Drucki»', description: 'Schwebt neben dir & liebt S/W-Batches', emoji: '🤖', costCoins: 180 },
  { id: 'comp-owl', slot: 'companion', name: 'Kosmos-Eule', description: 'Weiser Blick durch die Galaxie', emoji: '🦉', costCoins: 250, costStars: 2 },

  // Titel
  { id: 'title-pionier', slot: 'title', name: 'Neustart-Pionier', description: 'Startet frisch bei Null mit voller Energie', emoji: '🌱', costCoins: 0 },
  { id: 'title-druckmeister', slot: 'title', name: 'Druck-Grossmeister', description: 'Kein Papierstau hält dich auf', emoji: '🖨️', costCoins: 75 },
  { id: 'title-hirte', slot: 'title', name: 'Treuer Hirte', description: 'Führt die 5. Klasse mit Herz & Geduld', emoji: '🕊️', costCoins: 120, costStars: 1 },
  { id: 'title-held', slot: 'title', name: 'Alltags-Held', description: 'Beherrscht Lektionen, Debriefs & Pendenzen', emoji: '🛡️', costCoins: 180 },
  { id: 'title-kosmosbauer', slot: 'title', name: 'Welten-Architekt', description: 'Erschafft Bauernhof & Sternenreiche', emoji: '🚀', costCoins: 260, costStars: 2 },
  { id: 'title-lichtbringer', slot: 'title', name: 'Lichtträger im Schulhaus', description: 'Leuchtet im Glauben & im Unterricht', emoji: '✨', costCoins: 300, costStars: 3 },
];

export const DEFAULT_REAL_LIFE_REWARDS: RealLifeRewardItem[] = [
  {
    id: 'rew-faith-quiet',
    title: '30 Min. ungestörte Zeit mit Gott',
    description: 'Handy weg, Bibel oder Andacht aufschlagen, Kaffee oder Tee trinken und einfach zur Ruhe kommen.',
    emoji: '✝️',
    category: 'glaube',
    coinCost: 80,
    durationMinutes: 30,
  },
  {
    id: 'rew-faith-walk',
    title: 'Gebets- & Dankbarkeits-Spaziergang',
    description: 'Eine Runde draussen in der Natur laufen, durchatmen und alles vor Gott abgeben.',
    emoji: '🌿',
    category: 'glaube',
    coinCost: 110,
    durationMinutes: 40,
  },
  {
    id: 'rew-faith-candle',
    title: 'Screenfreier Psalm-&-Kerzen-Abend',
    description: 'Abends bewusst Bildschirme aus, Worship/Lobpreis anmachen und den Tag in Frieden abschliessen.',
    emoji: '🕯️',
    category: 'glaube',
    coinCost: 150,
    durationMinutes: 60,
  },
  {
    id: 'rew-faith-give',
    title: 'Segen weitergeben (Kleine Spende / Überraschung)',
    description: 'Jemandem im Kollegium, in der Gemeinde oder Familie eine kleine Freude machen oder etwas spenden (+2 ✨ Ehren-Bonus!).',
    emoji: '🕊️',
    category: 'glaube',
    coinCost: 180,
    chfValue: 10,
    bonusStarsOnRedeem: 2,
  },
  {
    id: 'rew-faith-book',
    title: 'Christliches Buch / Worship-Album gönnen',
    description: 'Ein neues Buch, eine Studienbibel-Notiz oder Musik für deine geistliche Tankstelle.',
    emoji: '📖',
    category: 'glaube',
    coinCost: 340,
    chfValue: 22,
  },
  {
    id: 'rew-coffee',
    title: 'Lieblings-Kaffee & feiner Snack',
    description: 'Gönn dir ohne schlechtes Gewissen einen richtig guten Barista-Kaffee, Gipfeli oder Schoggi.',
    emoji: '☕',
    category: 'genuss',
    coinCost: 90,
    chfValue: 7,
    durationMinutes: 20,
  },
  {
    id: 'rew-dinner',
    title: 'Lieblingsessen bestellen / Auswärts essen',
    description: 'Heute bleibt die Küche kalt — du hast dir ein richtig feines Essen verdient!',
    emoji: '🍕',
    category: 'genuss',
    coinCost: 320,
    chfValue: 25,
    durationMinutes: 60,
  },
  {
    id: 'rew-feierabend',
    title: 'Schul-Joker: Punkt 17:00 Feierabend!',
    description: 'Deckel zu, Laptop zu — für heute ist offiziell Schluss, mit vollem Segen!',
    emoji: '🛋️',
    category: 'genuss',
    coinCost: 140,
    durationMinutes: 90,
  },
  {
    id: 'rew-gaming',
    title: '1 Stunde schuldfrei Zocken / Filmabend',
    description: 'Pure Freizeit ohne Gedanken an Korrekturen oder das nächste Wochenblatt.',
    emoji: '🎮',
    category: 'freizeit',
    coinCost: 160,
    durationMinutes: 60,
  },
  {
    id: 'rew-kino',
    title: 'Kino, Thermalbad oder Ausflug',
    description: 'Ein echtes Mini-Abenteuer ausserhalb des Schulhauses am Wochenende.',
    emoji: '🎟️',
    category: 'freizeit',
    coinCost: 480,
    chfValue: 35,
    durationMinutes: 180,
  },
  {
    id: 'rew-wish-small',
    title: 'Wunschlisten-Upgrade (ca. 30 CHF)',
    description: 'Löse dein erarbeitetes Guthaben für einen Wunsch auf deiner persönlichen Liste ein.',
    emoji: '🎁',
    category: 'wunsch',
    coinCost: 450,
    chfValue: 30,
  },
  {
    id: 'rew-wish-big',
    title: 'Grosse Gönnung / Weekend-Highlight (ca. 80 CHF)',
    description: 'Der grosse Meilenstein für Wochen voller Treue, Vorbereitung und Herzblut als Lehrer!',
    emoji: '👑',
    category: 'wunsch',
    coinCost: 1100,
    starCost: 5,
    chfValue: 80,
  },
];

export interface FaithImpulse {
  id: string;
  reference: string;
  text: string;
  teacherEncouragement: string;
}

export const FAITH_IMPULSES: FaithImpulse[] = [
  {
    id: 'verse-1',
    reference: 'Kolosser 3,23',
    text: 'Alles, was ihr tut, das tut von Herzen als für den Herrn und nicht für Menschen.',
    teacherEncouragement: 'Auch das Drucken, Korrigieren und Vorbereiten für deine 5. Klasse hat vor Gott echten Wert.',
  },
  {
    id: 'verse-2',
    reference: 'Josua 1,9',
    text: 'Sei mutig und stark! Fürchte dich nicht und hab keine Angst; denn der HERR, dein Gott, ist mit dir in allem, was du unternimmst.',
    teacherEncouragement: 'Du stehst nicht allein vor der Klasse — Er geht jede Lektion mit dir mit.',
  },
  {
    id: 'verse-3',
    reference: 'Jesaja 40,31',
    text: 'Die auf den HERRN harren, kriegen neue Kraft, dass sie auffahren mit Flügeln wie Adler.',
    teacherEncouragement: 'Wenn die Woche anstrengend wird: In der Stille bei Gott lädt sich deine Kraft neu auf.',
  },
  {
    id: 'verse-4',
    reference: 'Psalm 23,1–3',
    text: 'Der HERR ist mein Hirte, mir wird nichts mangeln. Er weidet mich auf einer grünen Aue und führt mich zum frischen Wasser.',
    teacherEncouragement: 'Du darfst dich ausruhen und gute Dinge im echten Leben geniessen — Er sorgt für dich.',
  },
  {
    id: 'verse-5',
    reference: 'Sprüche 16,3',
    text: 'Befiehl dem HERRN deine Werke, so wird dein Vorhaben gelingen.',
    teacherEncouragement: 'Leg deine Wochenplanung und jedes schwierige Kindergespräch morgens kurz in Seine Hände.',
  },
  {
    id: 'verse-6',
    reference: 'Philipper 4,6–7',
    text: 'Sorgt euch um nichts, sondern in allem lasst eure Bitten im Gebet vor Gott kundwerden. Und der Friede Gottes bewahre eure Herzen.',
    teacherEncouragement: 'Keine Pendenz ist grösser als der Friede, den Gott dir heute schenken will.',
  },
  {
    id: 'verse-7',
    reference: '1. Korinther 16,14',
    text: 'Alle eure Dinge lasst in der Liebe geschehen!',
    teacherEncouragement: 'Deine Geduld und Freundlichkeit prägen die Kinder oft mehr als jede einzelne Aufgabe.',
  },
  {
    id: 'verse-8',
    reference: 'Galater 6,9',
    text: 'Lasst uns aber Gutes tun und nicht müde werden; denn zu seiner Zeit werden wir auch ernten, wenn wir nicht nachlassen.',
    teacherEncouragement: 'Jeder kleine treue Schritt trägt Frucht — im Klassenzimmer und in deinem Leben.',
  },
  {
    id: 'verse-9',
    reference: 'Psalm 121,1–2',
    text: 'Ich hebe meine Augen auf zu den Bergen. Woher kommt mir Hilfe? Meine Hilfe kommt vom HERRN, der Himmel und Erde gemacht hat.',
    teacherEncouragement: 'Schau heute kurz hoch vom Bildschirm und erinnere dich, wer hinter dir steht.',
  },
  {
    id: 'verse-10',
    reference: 'Matthäus 5,14',
    text: 'Ihr seid das Licht der Welt. Es kann die Stadt, die auf einem Berge liegt, nicht verborgen sein.',
    teacherEncouragement: 'Durch deine Art zu unterrichten bringst du Wärme, Struktur und Licht ins Schulhaus.',
  },
  {
    id: 'verse-11',
    reference: '2. Timotheus 1,7',
    text: 'Denn Gott hat uns nicht gegeben den Geist der Furcht, sondern der Kraft und der Liebe und der Besonnenheit.',
    teacherEncouragement: 'Kraft, Liebe und ruhige Besonnenheit — genau das steckt heute für dich bereit.',
  },
  {
    id: 'verse-12',
    reference: 'Psalm 90,17',
    text: 'Der HERR, unser Gott, sei uns freundlich und fördere das Werk unserer Hände bei uns!',
    teacherEncouragement: 'Bitte Gott um Rückenwind für das heutige Wochenblatt, die Lektionen und alle Gespräche.',
  },
  {
    id: 'verse-13',
    reference: 'Römer 12,12',
    text: 'Seid fröhlich in Hoffnung, geduldig in Trübsal, beharrlich im Gebet.',
    teacherEncouragement: 'Auch wenn mal eine Lektion anders läuft: Du bist mit Hoffnung unterwegs.',
  },
  {
    id: 'verse-14',
    reference: '1. Petrus 4,10',
    text: 'Und dient einander, ein jeder mit der Gabe, die er empfangen hat, als die guten Haushalter der mancherlei Gnade Gottes.',
    teacherEncouragement: 'Lehrer sein ist eine Gabe — feiere heute, wie du deine Talente für deine 5. Klasse einsetzt.',
  },
];

export const WEEKLY_BOSSES = [
  {
    name: 'Der Papierstau-Golem',
    subtitle: 'Wird schwächer mit jedem Druckauftrag & jeder erledigten Lektion!',
    emoji: '🖨️',
    maxHp: 120,
  },
  {
    name: 'Der Korrektur-Drache',
    subtitle: 'Flieht vor zügigen Debriefs, Pendenzen & Prüfungs-Checks!',
    emoji: '🐉',
    maxHp: 120,
  },
  {
    name: 'Das Pendenzen-Phantom',
    subtitle: 'Verliert Kraft, sobald du offene To-dos abhakst!',
    emoji: '👻',
    maxHp: 120,
  },
  {
    name: 'Der Montags-Nebel-Titan',
    subtitle: 'Schmilzt durch gute Feinplanung & Morgen-Segen!',
    emoji: '🌫️',
    maxHp: 120,
  },
  {
    name: 'Der Wochenblatt-Krake',
    subtitle: 'Lässt los, wenn Druck-Batch & Freitags-Check sitzen!',
    emoji: '🐙',
    maxHp: 120,
  },
  {
    name: 'Das Freitags-Sturm-Biest',
    subtitle: 'Beruhigt sich durch jeden konsequenten Wochenabschluss!',
    emoji: '⚡',
    maxHp: 120,
  },
];

export function DEFAULT_QUESTS_FACTORY(): QuestItem[] {
  return [
    // Druck & Vorbereitung
    {
      id: 'q-daily-print-one',
      title: 'Druck-Sprinter: 1 Druckauftrag erledigen',
      description: 'Hake im Druck-Batch oder Cockpit einen offenen Druckauftrag ab.',
      kind: 'daily',
      category: 'print',
      xpReward: 20,
      coinReward: 25,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🖨️',
    },
    {
      id: 'q-weekly-print-3',
      title: 'Toner-Stratege: 3 Druckaufträge abhaken',
      description: 'Drei Druckaufträge für die Woche sauber bereitstellen.',
      kind: 'weekly',
      category: 'print',
      xpReward: 45,
      coinReward: 65,
      current: 0,
      target: 3,
      completed: false,
      claimed: false,
      icon: '📄',
    },
    {
      id: 'q-weekly-print-all',
      title: 'Montags-Druck-Meister: Gesamten Batch abschliessen',
      description: 'Alle offenen Druckaufträge komplett auf erledigt setzen.',
      kind: 'weekly',
      category: 'print',
      xpReward: 60,
      coinReward: 95,
      starReward: 1,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🏆',
    },

    // Unterricht & Cockpit
    {
      id: 'q-daily-debrief',
      title: '30-Sek.-Debrief nach Unterrichtstag erfassen',
      description: 'Halte fest, was gelaufen ist und was in die nächste Woche wandert.',
      kind: 'daily',
      category: 'teaching',
      xpReward: 40,
      coinReward: 45,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🎙️',
    },
    {
      id: 'q-daily-pendenzen',
      title: 'Pendenzen-Bezwinger: 2 Pendenzen abhaken',
      description: 'Räume zwei offene oder überfällige Pendenzen vom Tisch.',
      kind: 'daily',
      category: 'teaching',
      xpReward: 35,
      coinReward: 40,
      current: 0,
      target: 2,
      completed: false,
      claimed: false,
      icon: '✅',
    },
    {
      id: 'q-daily-lessons',
      title: 'Lektions-Champion: 3 Lektionen auf ✅ setzen',
      description: 'Markiere gehaltene Lektionen im Start-Cockpit oder Live-Modus.',
      kind: 'daily',
      category: 'teaching',
      xpReward: 45,
      coinReward: 55,
      current: 0,
      target: 3,
      completed: false,
      claimed: false,
      icon: '🎓',
    },
    {
      id: 'q-weekly-feinplanung',
      title: 'Feinplanungs-Architekt: 2 Lektionen durchdenken',
      description: 'Hake im Planungs-Check zwei Lektionen als «Durchdacht» ab.',
      kind: 'weekly',
      category: 'teaching',
      xpReward: 35,
      coinReward: 50,
      current: 0,
      target: 2,
      completed: false,
      claimed: false,
      icon: '🧭',
    },
    {
      id: 'q-weekly-check',
      title: 'Freitags-Check bei allen 21 SuS erfassen',
      description: 'Wochenblatt-Rücklauf für die ganze Klasse eintragen.',
      kind: 'weekly',
      category: 'teaching',
      xpReward: 70,
      coinReward: 85,
      starReward: 1,
      current: 0,
      target: 21,
      completed: false,
      claimed: false,
      icon: '📋',
    },
    {
      id: 'q-weekly-team',
      title: 'Teamplayer: Sabina-Übergabe oder Elterngespräch',
      description: 'Eine Übergabe im Sabina & HA-Hub abschliessen.',
      kind: 'weekly',
      category: 'teaching',
      xpReward: 30,
      coinReward: 35,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🤝',
    },
    {
      id: 'q-weekly-close',
      title: 'Wochen-Abschluss-Triumph: Schulwoche abschliessen',
      description: 'Schliesse die aktive Kalenderwoche sauber ab.',
      kind: 'weekly',
      category: 'teaching',
      xpReward: 100,
      coinReward: 150,
      starReward: 2,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🌟',
    },

    // Glaube & Herz
    {
      id: 'q-daily-blessing',
      title: 'Morgen-Segen: Kurzes Gebet & Impuls für deine Klasse',
      description: 'Hol dir in der Welt oder im Cockpit deinen Tages-Impuls ab.',
      kind: 'daily',
      category: 'faith',
      xpReward: 15,
      coinReward: 20,
      starReward: 1,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🕊️',
    },
    {
      id: 'q-daily-gratitude',
      title: 'Dankbarkeits-Moment festhalten',
      description: 'Schreib einen kurzen Moment in dein Dankbarkeits-Tagebuch.',
      kind: 'daily',
      category: 'faith',
      xpReward: 20,
      coinReward: 30,
      starReward: 1,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🙏',
    },
    {
      id: 'q-daily-selfcare',
      title: 'Bewusste Pause ohne Bildschirm geniessen',
      description: '10 Minuten tief durchatmen, etwas trinken, Schultern lockern.',
      kind: 'daily',
      category: 'faith',
      xpReward: 15,
      coinReward: 25,
      current: 0,
      target: 1,
      completed: false,
      claimed: false,
      icon: '🌿',
    },
  ];
}

export const AVATAR_SKIN_TONES = [
  { id: '#FDE2C8', label: 'Hell' },
  { id: '#F4C9A5', label: 'Warm' },
  { id: '#E0A97B', label: 'Mittel' },
  { id: '#B97B4D', label: 'Braun' },
  { id: '#7A4B2A', label: 'Dunkel' },
];

export const AVATAR_HAIR_COLORS = [
  { id: '#292524', label: 'Dunkelbraun' },
  { id: '#111827', label: 'Schwarz' },
  { id: '#78350F', label: 'Kastanien' },
  { id: '#D97706', label: 'Blond' },
  { id: '#B45309', label: 'Kupfer' },
  { id: '#64748B', label: 'Silbergrau' },
];

export const AVATAR_OUTFIT_COLORS = [
  { id: '#0F766E', label: 'Tannengrün' },
  { id: '#0369A1', label: 'Himmelblau' },
  { id: '#D97706', label: 'Bernstein' },
  { id: '#7C3AED', label: 'Kosmos-Violett' },
  { id: '#BE123C', label: 'Rubinrot' },
  { id: '#1E293B', label: 'Anthrazit' },
];

export function getRankTitleForLevel(level: number): string {
  if (level <= 0) return 'Neustart-Pionier';
  if (level === 1) return 'Morgenlicht-Lehrkraft';
  if (level === 2) return 'Druck- & Takt-Entdecker';
  if (level === 3) return 'Insel-Gärtner';
  if (level === 4) return 'Klassen-Wegweiser';
  if (level <= 6) return 'Welten-Schmied';
  if (level <= 9) return 'Segens-Architekt';
  return 'Galaxie-Meisterlehrer';
}
