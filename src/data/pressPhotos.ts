// =============================================================================
// Pressefotos im Lesebereich des Newscenters und in der Zeitung (Look „Akte“, Wunsch Pascal)
// -----------------------------------------------------------------------------
// Fotos liegen unter `images/press/<epoche>/<datei>[_NN].webp` (Datei je Motiv: `PRESS_FILES`).
// Welche es gibt, steht im erzeugten Verzeichnis `data/photoIndex.ts` (`node scripts/photo-index.mjs`) –
// nur Eingetragenes wird geladen. Epoche = Jahr, ab dem die Fassung gilt (1975, 1980, 1990 … 2020).
// Motive und Bildvorgaben: docs/images/IMAGES.md, Prompt im Projektordner bilder/.
// =============================================================================
import type { InboxMessage } from '../types';
import { PHOTO_INDEX } from './photoIndex';
import { CLUB_MOTIF_OF, clubPhoto, type ClubMotif, type PhotoColors } from './clubPhotos';
import { kitFits } from './pressPhotoKits';

export type PressMotif =
  | 'zweikampf' | 'torschuss' | 'torjubel' | 'torwart' | 'kopfball' | 'abpfiff'
  | 'fans' | 'stadion' | 'training' | 'vorstand' | 'auslosung' | 'vertrag' | 'verletzung'
  | 'trainer' | 'pressekonferenz' | 'nachwuchs' | 'pokal' | 'schiedsrichter';

/** Dateiname je Motiv (Wunsch Pascal: Dateinamen englisch; die Motiv-IDs bleiben, sie stehen auch in
 *  Datensätzen als Pose eigener Spielerfotos). Fassungen heißen `<datei>_01.webp` … */
export const PRESS_FILES: Record<PressMotif, string> = {
  zweikampf: 'duel', torschuss: 'shot', torjubel: 'goal-celebration', torwart: 'goalkeeper', kopfball: 'header',
  abpfiff: 'final-whistle', fans: 'fans', stadion: 'stadium', training: 'training', vorstand: 'board',
  auslosung: 'draw', vertrag: 'contract', verletzung: 'injury',
  trainer: 'coach', pressekonferenz: 'press-conference', nachwuchs: 'youth', pokal: 'trophy', schiedsrichter: 'referee',
};

export const hashStr = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };

/** Pfad eines Fotos aus einem Verzeichnis-Zweig (press, news, topics): jüngste Epoche ≤ Jahr, die eines
 *  der gewünschten Motive hat; Motiv und Fassung fest aus `seed` (gleiche Nachricht = gleiches Bild). */
export function pickPhoto(kind: 'press' | 'news' | 'topics', folder: string, year: number, wanted: string[], seed: string,
  skip?: (file: string, v: number) => boolean): string | null {
  const idx = PHOTO_INDEX[kind];
  const eras = Object.keys(idx).map(Number).filter((e) => e <= year).sort((a, b) => b - a);
  const ok = (era: number, w: string) => (idx[era]?.[w] ?? []).filter((v) => !skip?.(w, v));
  for (const era of eras) {
    const have = wanted.filter((w) => ok(era, w).length);
    if (!have.length) continue;
    const file = have[hashStr(seed) % have.length];
    const vs = ok(era, file);
    const v = vs[hashStr(`v|${seed}`) % vs.length];
    return `assets/${folder}/${era}/${file}${v ? `_${String(v).padStart(2, '0')}` : ''}.webp`;
  }
  return null;
}

/** Torfotos je Torart (Spielbericht-Torkarten, Wunsch Pascal 6.12.2026): `press/<epoche>/goal-<art>_NN.webp`. */
export type GoalPhotoKind = 'header' | 'longshot' | 'penalty' | 'freekick' | 'tapin' | 'counter' | 'owngoal';
/** Mit `colors` nur Fotos, deren Trikots zu den Vereinsfarben passen (data/pressPhotoKits.ts), sonst null. */
export function goalPhoto(year: number, kinds: GoalPhotoKind[], seed: string, colors?: PhotoColors | null): string | null {
  if (!kinds.length) return null;
  const files = kinds.map((k) => `goal-${k}`);
  if (!colors) return pickPhoto('press', 'press', year, files, seed);
  const pool = fittingPress(year, files, colors);
  return pool.length ? pool[hashStr(seed) % pool.length] : null;
}

/** Alle Pressefotos der Epoche zu den Dateien, deren Trikots zu `colors` passen (Epoche = jüngste ≤ Jahr,
 *  die eines der Motive hat; passt dort keins, bleibt die Liste leer – ältere Epochen wären falsch). */
function fittingPress(year: number, files: string[], colors: PhotoColors): string[] {
  const idx = PHOTO_INDEX.press;
  const era = Object.keys(idx).map(Number).filter((e) => e <= year).sort((a, b) => b - a)
    .find((e) => files.some((f) => idx[e]?.[f]?.length));
  if (era == null) return [];
  const out: string[] = [];
  for (const f of files) for (const v of idx[era]?.[f] ?? []) {
    if (kitFits(era, f, v, colors)) out.push(`assets/press/${era}/${f}${v ? `_${String(v).padStart(2, '0')}` : ''}.webp`);
  }
  return out;
}

/** Ersatz in Vereinsfarben, wenn kein Pressefoto passende Trikots zeigt (Motive ohne eigenes Vereinsfarben-Foto). */
const CLUB_FALLBACK: Partial<Record<PressMotif, ClubMotif>> = {
  torschuss: 'duel', kopfball: 'duel', torwart: 'duel', abpfiff: 'duel', schiedsrichter: 'duel',
  pokal: 'celebration', trainer: 'training', vertrag: 'press',
};

/**
 * Pressefoto zu Motiven (beste zuerst gleichrangig) oder null.
 * Mit `colors` (Foto zum eigenen oder einem bestimmten Verein, Wunsch Pascal 14.12.2026): nur Pressefotos mit
 * Trikots in der Hauptfarbe oder ohne Mannschaftstrikots, dazu die Vereinsfarben-Fotos der Motive; passt
 * nichts, das Vereinsfarben-Foto eines verwandten Motivs (Torschuss → Zweikampf …), sonst null.
 */
export function pressPhoto(year: number, motifs: PressMotif[], seed: string, colors?: PhotoColors | null): string | null {
  if (!colors) return pickPhoto('press', 'press', year, motifs.map((m) => PRESS_FILES[m]), seed);
  const club = [...new Set(motifs.map((m) => CLUB_MOTIF_OF[m]).filter((c): c is ClubMotif => !!c))]
    .map((c) => clubPhoto(year, colors, c)).filter((x): x is string => !!x);
  const pool = [...fittingPress(year, motifs.map((m) => PRESS_FILES[m]), colors), ...club];
  if (pool.length) return pool[hashStr(seed) % pool.length];
  for (const m of motifs) {
    const c = CLUB_FALLBACK[m];
    const pic = c ? clubPhoto(year, colors, c) : null;
    if (pic) return pic;
  }
  return null;
}

const MOTIFS_BY_CATEGORY: Partial<Record<InboxMessage['category'], PressMotif[]>> = {
  match: ['zweikampf', 'torschuss', 'torjubel', 'torwart', 'kopfball', 'abpfiff', 'fans'],
  cup: ['auslosung', 'stadion', 'fans'],
  board: ['vorstand'],
  training: ['training'],
  transfer: ['vertrag'],
  contract: ['vertrag'],
  injury: ['verletzung'],
  media: ['pressekonferenz', 'fans', 'stadion'],
};

/**
 * Anlass eines eigenen Spielerfotos aus dem Datensatz (Editor › Spielerfotos, Wunsch Pascal):
 * „general“ = passt immer, sonst eine Pose passend zu den Pressemotiven.
 */
export type PhotoPose = 'general' | 'torjubel' | 'torschuss' | 'zweikampf' | 'kopfball' | 'torwart' | 'abpfiff' | 'verletzung' | 'vertrag' | 'training';
export const PHOTO_POSES: { id: PhotoPose; label: string; hint: string }[] = [
  { id: 'general', label: 'Allgemein', hint: 'Porträt oder neutrales Foto – passt zu jeder Nachricht' },
  { id: 'torjubel', label: 'Torjubel', hint: 'nach Toren und Siegen' },
  { id: 'torschuss', label: 'Torschuss', hint: 'Spielberichte, Torjäger' },
  { id: 'kopfball', label: 'Kopfball', hint: 'Spielberichte' },
  { id: 'zweikampf', label: 'Zweikampf', hint: 'Spielberichte, auch nach Niederlagen' },
  { id: 'torwart', label: 'Torwart-Parade', hint: 'Spielberichte über Torhüter' },
  { id: 'abpfiff', label: 'Abpfiff', hint: 'nach dem Spiel, auch enttäuscht' },
  { id: 'verletzung', label: 'Verletzung', hint: 'Verletzungsmeldungen' },
  { id: 'vertrag', label: 'Vertrag', hint: 'Transfers, Gerüchte, Vertragsverlängerungen' },
  { id: 'training', label: 'Training', hint: 'Training, Jugend, Kabine' },
];
const POSE_IDS = new Set<string>(PHOTO_POSES.map((x) => x.id));
export const isPhotoPose = (x: unknown): x is PhotoPose => typeof x === 'string' && POSE_IDS.has(x);

/** Passende Posen eines Spielerfotos zu einer Nachricht, beste zuerst (leer = nur allgemeine Fotos). */
export function messagePoses(m: InboxMessage, opts?: { won?: boolean; keeper?: boolean }): PhotoPose[] {
  const text = `${m.subject} ${m.shortText}`;
  if (m.category === 'injury' || /verletz/i.test(m.subject)) return ['verletzung'];
  if (m.category === 'transfer' || m.category === 'contract' || /Vertrag|Wechsel|Transfer/i.test(m.subject)) return ['vertrag'];
  if (m.category === 'training') return ['training'];
  if (m.category === 'match' || m.category === 'cup') {
    const goal = /Tor|Treffer|Doppelpack|Hattrick/i.test(text);
    const base: PhotoPose[] = opts?.won
      ? ['torjubel', ...(goal ? ['torschuss', 'kopfball'] as PhotoPose[] : []), 'zweikampf', 'abpfiff']
      : [...(goal ? ['torschuss', 'kopfball'] as PhotoPose[] : []), 'zweikampf', 'abpfiff'];
    return opts?.keeper ? ['torwart', ...base] : base;
  }
  return [];
}

/** Passende Posen zu einem Zeitungsartikel (game/press/types.ts `PressKind`). */
export function storyPoses(kind: string, opts?: { keeper?: boolean }): PhotoPose[] {
  const keeper = opts?.keeper ? ['torwart'] as PhotoPose[] : [];
  switch (kind) {
    case 'spiel': return [...keeper, 'torjubel', 'torschuss', 'kopfball', 'zweikampf'];
    case 'rekord': return [...keeper, 'torjubel', 'torschuss', 'kopfball'];
    case 'transfer': case 'geruecht': return ['vertrag'];
    case 'verletzung': return ['verletzung'];
    case 'jugend': case 'kabine': return ['training'];
    default: return [];
  }
}

/** Bildpfad für eine Nachricht oder null (kein passendes Foto vorhanden). `won` = eigenes Spiel gewonnen,
 *  `colors` = Vereinsfarben des Empfängers (Trikots passend, siehe `pressPhoto`). */
export function pressPhotoFor(m: InboxMessage, opts?: { won?: boolean; colors?: PhotoColors | null }): string | null {
  const year = +m.date.slice(0, 4);
  const text = `${m.subject} ${m.shortText}`;
  let wanted = MOTIFS_BY_CATEGORY[m.category];
  if (m.category === 'cup' && !/Auslosung/i.test(m.subject)) wanted = ['stadion', 'fans', 'zweikampf'];
  if ((m.category === 'match' || m.category === 'cup') && /Rote Karte|Platzverweis|Gelbsperre|gesperrt|Sperre|Schiedsrichter|Elfmeter/i.test(text)) wanted = ['schiedsrichter'];
  if ((m.category === 'cup' || m.category === 'milestone') && /Meister|Pokalsieg|gewinnt den|Titel|Aufstieg/i.test(text)) wanted = ['pokal'];
  if (m.category === 'training' && /Jugend|Talent|Nachwuchs|Amateur/i.test(text)) wanted = ['nachwuchs', 'training'];
  if (/Trainer(wechsel)?\b.*(entlassen|neuer|vorgestellt|übernimmt)|neuer Trainer|Trainerwechsel/i.test(text)) wanted = ['trainer', 'pressekonferenz'];
  if (!wanted) return null;
  // Jubel nur nach einem Sieg des eigenen Vereins (Ergebnis unbekannt → kein Jubel).
  if (m.category === 'match' && !opts?.won) wanted = wanted.filter((x) => x !== 'torjubel');
  return pressPhoto(year, wanted, m.id + '|' + m.date, opts?.colors);
}
