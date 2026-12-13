import { isAmateurRegion } from '../data/dataset/amateurPools';
import { COUNTRY_BY_CC, COUNTRY_BY_KEY } from '../data/world/countries';
// =============================================================================
// Prüfungen des Editors (zusätzlich zu validateDataset aus dem Spiel).
// =============================================================================
import { checkCareer } from '../data/legends/career';
import { attrKeyOf } from '../data/attrNames';
import { Dataset, validateDataset } from '../data/dataset/schema';
import { isFaceGroup } from '../data/faceGroups';
import { LEGEND_TYPES } from '../data/legends/types';
import { FORMATION_DECADES, FORMATIONS } from '../data/formations';
import { ALL_POSITIONS } from '../types';
import { BUILTIN_LEGENDS } from '../data/legends';
import { starClubIds } from './starIo';
import { isPhotoPose } from '../data/pressPhotos';
import { compDef, baseValues } from '../data/competitions/registry';
import { periodProblems } from './sections/competitions/model';

/** `find` = ID/Text zum Hinspringen, `year` = Saison (Weltdaten). */
export interface Issue { level: 'error' | 'warn'; area: string; text: string; find?: string; year?: number   /** Land (Sprung in Länder-Bereiche). */
  cc?: string;
}

const SLUG = /^[a-z0-9_-]+$/;
/** Beschriftung der Zahlen in `LegendDef.hidden` (wie im Formular „Charakter“ / „Körper und Entwicklung“). */
const HIDDEN_FIELD_DE: Record<string, string> = {
  professionalism: 'Professionalität', ambition: 'Ehrgeiz', adaptability: 'Anpassungsfähigkeit', consistency: 'Konstanz',
  nerves: 'Nervenstärke', injury: 'Verletzungsanfälligkeit', tempo: 'Entwicklungstempo',
};

export function checkDataset(d: Dataset): Issue[] {
  const out: Issue[] = validateDataset(d).map((t) => ({ level: 'error' as const, area: 'Allgemein', text: t }));
  const err = (area: string, text: string, find?: string, year?: number) => out.push({ level: 'error', area, text, find, year });
  const warn = (area: string, text: string, find?: string, year?: number) => out.push({ level: 'warn', area, text, find, year });

  if (d.meta?.id && !SLUG.test(d.meta.id)) err('Allgemein', 'Die Datensatz-ID darf nur Kleinbuchstaben, Ziffern, _ und - enthalten.');
  if (d.meta?.id === 'builtin') err('Allgemein', 'Die ID „builtin“ ist reserviert – vergib eine eigene ID.');

  // Amateur-Pool je Land: Orte eindeutig, nicht leer, Deutschland mit gültiger Region.
  for (const [cc, list] of Object.entries(d.amateurPools ?? {})) {
    const land = COUNTRY_BY_CC[cc]?.name ?? cc;
    const area = `Amateur-Pool ${land}`;
    if (!Array.isArray(list)) { out.push({ level: 'error', area, text: 'Die Liste ist keine Liste.', cc }); continue; }
    const seen = new Set<string>();
    for (const t of list) {
      const town = (t?.town ?? '').trim();
      if (!town) { out.push({ level: 'error', area, text: 'Ein Eintrag hat keinen Ort.', cc }); continue; }
      if (seen.has(town.toLowerCase())) out.push({ level: 'warn', area, text: `Ort doppelt: ${town}`, find: town, cc });
      seen.add(town.toLowerCase());
      if (cc === 'ger' && !isAmateurRegion(t.region)) out.push({ level: 'error', area, text: `${town}: unbekannte Region „${t.region ?? ''}“ (north, west, south, northeast).`, find: town, cc });
    }
    if (cc === 'ger' && list.length < 12) out.push({ level: 'warn', area, text: 'Weniger als 12 Orte – nach großen Reformen kann der Pool leerlaufen.', cc });
  }

  // Vereine: eindeutige IDs über alle deutschen Ligen, Slug-Form, gerade Ligagrößen.
  const lists: [string, { id: string; name: string }[]][] = [
    ['1. Liga', d.clubs.tier1], ['2. Liga Nord', d.clubs.secondNord], ['2. Liga Süd', d.clubs.secondSued],
    ['DDR-Oberliga', d.clubs.ddrOberliga], ['DDR-Liga', d.clubs.ddrLiga],
  ];
  const all = new Map<string, string>();
  for (const [name, l] of lists) {
    if (l.length % 2 !== 0) err('Vereine', `${name}: ungerade Zahl an Vereinen (${l.length}).`);
    for (const c of l) {
      if (!c.id) { err('Vereine', `${name}: Verein ohne ID.`); continue; }
      if (!SLUG.test(c.id)) err('Vereine', `${name}: ID „${c.id}“ – nur Kleinbuchstaben, Ziffern, _ und -.`, c.id);
      if (all.has(c.id)) err('Vereine', `ID „${c.id}“ doppelt (${all.get(c.id)} und ${name}).`, c.id);
      all.set(c.id, name);
      if (!c.name?.trim()) err('Vereine', `${name}: Verein „${c.id}“ hat keinen Namen.`, c.id);
    }
  }
  for (const [id, eras] of Object.entries(d.crestEras ?? {})) {
    const nm = all.has(id) ? id : `${id} (unbekannte ID)`;
    const years = eras.map((e) => e.from);
    for (const e of eras) {
      if (!Number.isInteger(e.from) || e.from < 1975 || e.from > 2100) warn('Vereine', `Wappen ${nm}: Jahr ${e.from} liegt außerhalb 1975–2100.`, id);
      if (!e.crest?.startsWith('data:image/')) err('Vereine', `Wappen ${nm} ab ${e.from}: kein Bild.`, id);
    }
    if (new Set(years).size !== years.length) warn('Vereine', `Wappen ${nm}: zwei Wappen mit demselben Jahr – nur eines gilt.`, id);
  }
  for (const c of d.clubs.tier1) {
    if (c.reputation < 1 || c.reputation > 99) warn('Vereine', `${c.name}: Ansehen sollte zwischen 1 und 99 liegen.`, c.id);
    if (c.capacity < 1000) warn('Vereine', `${c.name}: Stadion mit unter 1.000 Plätzen.`, c.id);
  }

  // Europa: Starter der ersten Saison müssen existieren.
  const fsg = d.europe.firstSeasonGerman;
  for (const k of ['ec', 'cwc', 'uefa'] as const) {
    for (const id of fsg[k]) if (!all.has(id)) err('Europa', `Deutscher Starter „${id}“ (${k}) ist kein Verein des Datensatzes.`, 'Deutschland');
  }
  // Europapokal-Starter 1975/76 (`europe.clubs`) und Ligagrößen/Städte der Länder wirken nicht mehr
  // (Ligen und Europapokal kommen aus den Weltdaten) – keine Prüfung, der Editor zeigt sie nicht.
  for (const [k, list] of Object.entries(d.europe.trends ?? {})) {
    if (!d.europe.countries.some((x) => x.name === k) && !COUNTRY_BY_KEY[k]) warn('Europa', `Entwicklung für unbekanntes Land „${k}“.`, k);
    if (Array.isArray(list)) for (const [y] of list) if (!Number.isFinite(y) || y < 1960 || y > 2100) warn('Europa', `${k}: Jahr ${y} der Entwicklung ist unplausibel.`, k);
  }

  // Ligastruktur je Land (Ebene 3/4, Länder mit nur 1. Liga).
  for (const [cc, eras] of Object.entries(d.leagueTiers ?? {})) {
    const land = COUNTRY_BY_CC[cc]?.name ?? cc;
    const seen = new Set<number>();
    for (const e of eras ?? []) {
      if (seen.has(e.from)) err('Ligasystem', `${land}: Zeitraum ab ${e.from} doppelt.`, cc);
      seen.add(e.from);
      for (const r of e.tiers ?? []) if (!(r.groups >= 1) || (r.teams != null && r.teams < 4)) warn('Ligasystem', `${land} ab ${e.from}: ${r.name} mit ${r.groups} Staffeln zu ${r.teams ?? '–'} Mannschaften ist unplausibel.`, cc);
    }
  }
  for (const [cc, list] of Object.entries(d.leagueSizes ?? {})) {
    for (const [y, n] of list ?? []) if (n < 4 || n > 30) warn('Ligasystem', `${cc}: 1. Liga ab ${y} mit ${n} Vereinen ist unplausibel.`, cc);
  }

  // Jahre plausibel.
  const yr = (area: string, label: string, y: number | undefined) => {
    if (y != null && (y < 1975 || y > 2100)) warn(area, `${label}: Jahr ${y} liegt außerhalb 1975–2100.`);
  };
  const tl = new Set<string>();
  for (const e of d.timeline) {
    yr('Chronik', e.title, e.year);
    if (!/^\d{4}\/\d{2}$/.test(e.season)) err('Chronik', `${e.title}: Saison „${e.season}“ muss die Form 1995/96 haben.`, e.id);
    if (tl.has(e.id)) err('Chronik', `Ereignis-ID „${e.id}“ doppelt.`, e.id);
    tl.add(e.id);
  }
  for (const f of d.facilities) {
    yr('Einrichtungen', f.name, f.unlockYear); yr('Einrichtungen', f.name, f.obsoleteYear);
    if (f.unlockYear && f.obsoleteYear && f.obsoleteYear <= f.unlockYear) err('Einrichtungen', `${f.name}: veraltet vor der Freischaltung.`, f.key);
  }
  for (const r of d.staff) {
    yr('Mitarbeiter', r.name, r.unlockYear); yr('Mitarbeiter', r.name, r.obsoleteYear);
    if (r.obsoleteYear && r.obsoleteYear <= r.unlockYear) err('Mitarbeiter', `${r.name}: veraltet vor der Freischaltung.`, r.id);
  }
  for (const m of d.marketing) {
    yr('Marketing', m.name, m.unlockYear); yr('Marketing', m.name, m.obsoleteYear);
    if (m.obsoleteYear && m.obsoleteYear <= m.unlockYear) err('Marketing', `${m.name}: veraltet vor der Freischaltung.`, m.id);
  }

  // Erlös-Mix: Summe der drei Anteile 50–100 % (Rest = Transfers und Sonstiges, DFL 2024/25 ≈ 27 %).
  for (const m of d.economy.revenueMix) {
    const s = m.matchday + m.tv + m.commercial;
    if (s < 0.5 || s > 1.0001) warn('Wirtschaft', `Erlös-Mix ${m.year}: Summe ${Math.round(s * 100)} % (erwartet 50–100 %).`);
  }
  // Geldentwicklung und Spitzenablösen fallen nie (Wunsch Pascal 12/2026).
  const sortedA = [...d.economy.anchors].sort((a, b) => a.year - b.year);
  for (let i = 1; i < sortedA.length; i++) if (sortedA[i].value < sortedA[i - 1].value) warn('Wirtschaft', `Geldentwicklung ${sortedA[i].year}: niedriger als ${sortedA[i - 1].year} – Preise und Gehälter würden fallen.`);
  const sortedR = [...(d.economy.transferRecords ?? [])].sort((a, b) => a.year - b.year);
  for (let i = 1; i < sortedR.length; i++) for (const k of ['world', 'germany'] as const) {
    if (sortedR[i][k] < sortedR[i - 1][k]) warn('Wirtschaft', `Spitzenablöse ${k === 'world' ? 'international' : 'Deutschland'} ${sortedR[i].year}: niedriger als ${sortedR[i - 1].year} (die Kurve soll nie fallen).`);
  }
  for (const [cc, l] of Object.entries(d.economy.homeFeeFactors ?? {})) for (const [y, f] of l) {
    if (!(f > 0 && f <= 5)) err('Wirtschaft', `Spitzenablöse je Land ${cc} ab ${y}: Faktor ${f} (erlaubt 0–5).`);
  }
  // Namen: Herkünfte der Mischung müssen existieren.
  const origins = new Set(d.names.origins.map((o) => o.id));
  for (const [y, mix] of d.names.mix) for (const k of Object.keys(mix)) if (!origins.has(k)) err('Namen', `Mischung ${y}: Herkunft „${k}“ existiert nicht.`);
  for (const o of d.names.origins) if (!o.first.length || !o.last.length) err('Namen', `Herkunft „${o.id}“ braucht Vor- und Nachnamen.`, o.id);
  for (const o of d.names.origins) {
    const eras = o.firstByEra ?? [];
    for (let i = 0; i < eras.length; i++) {
      if (!eras[i][1]?.length) warn('Namen', `Herkunft „${o.id}“: Jahrgangsstufe ${eras[i][0]} hat keine Vornamen.`);
      if (i > 0 && eras[i][0] <= eras[i - 1][0]) warn('Namen', `Herkunft „${o.id}“: Jahrgangsstufen nicht aufsteigend (${eras[i - 1][0]} → ${eras[i][0]}).`);
    }
  }

  // Aufstellungen je Epoche: nur bekannte Formationen und Jahrzehnte.
  for (const [id, ds2] of Object.entries(d.formationEras ?? {})) {
    if (!FORMATIONS.some((f) => f.id === id)) warn('Aufstellungen', `Unbekannte Aufstellung „${id}“ – wird ignoriert.`, id);
    if (!Array.isArray(ds2) || ds2.some((x) => !FORMATION_DECADES.includes(x))) err('Aufstellungen', `${id}: Jahrzehnte müssen aus ${FORMATION_DECADES.join(', ')} sein.`, id);
  }
  for (const dec of FORMATION_DECADES) {
    if (d.formationEras && !Object.values(d.formationEras).some((v) => Array.isArray(v) && v.includes(dec))) warn('Aufstellungen', `${dec === 1970 ? '1975–79' : dec + 'er'}: keine typische Aufstellung – die KI wählt dann nur nach Kader.`);
  }
  // Legenden (Starspieler): Pflichtfelder, Wertebereiche, Verein passend zum Land.
  const lids = new Set<string>(), lnames = new Set<string>();
  const west = new Set([...d.clubs.tier1, ...d.clubs.secondNord, ...d.clubs.secondSued].map((c) => c.id));
  const east = new Set([...d.clubs.ddrOberliga, ...d.clubs.ddrLiga].map((c) => c.id));
  const starClubs = (d.legendsV2 ?? []).some((l) => l.club || l.career?.length) ? starClubIds(d) : new Set<string>();
  for (const l of d.legendsV2 ?? []) {
    const nm = `${l.firstName ?? ''} ${l.lastName ?? ''}`.trim() || l.id || '?';
    const A = 'Legenden';
    if (!l.id || !SLUG.test(l.id)) err(A, `${nm}: ID „${l.id ?? ''}“ – nur Kleinbuchstaben, Ziffern, _ und -.`, l.id);
    if (lids.has(l.id)) err(A, `ID „${l.id}“ doppelt.`, l.id);
    lids.add(l.id);
    if (l.career?.length && l.birth) for (const m of checkCareer(l.career, l.birth, (id) => starClubs.has(id))) warn(A, `${nm}: Laufbahn – ${m}.`, l.id);
    if (!l.firstName?.trim() || !l.lastName?.trim()) err(A, `${l.id}: Vor- und Nachname fehlen.`, l.id);
    if (l.nickname != null && typeof l.nickname !== 'string') err(A, `${nm}: Spitzname muss ein Text sein.`, l.id);
    else if (l.nickname && l.nickname.trim().length > 24) warn(A, `${nm}: Spitzname „${l.nickname}“ ist sehr lang (höchstens 24 Zeichen passen in Listen).`, l.id);
    if (lnames.has(nm)) warn(A, `Name „${nm}“ doppelt.`, l.id);
    lnames.add(nm);
    const bt = Date.parse(`${l.birth}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(l.birth ?? '') || !Number.isFinite(bt) || new Date(bt).toISOString().slice(0, 10) !== l.birth) err(A, `${nm}: Geburtsdatum „${l.birth ?? ''}“ muss ein gültiges Datum JJJJ-MM-TT sein.`, l.id);
    else {
      const y = Number(l.birth.slice(0, 4));
      // Kaderspieler (echte Kader seit 1975) kommen über ihre Laufbahn und dürfen beim Start bis 40 sein.
      if ((l.squad ? y < 1934 : y < 1940) || y > 2085) warn(A, `${nm}: Geburtsjahr ${y} – ${l.squad ? 'vor 1935 Geborene erscheinen nicht (1975 älter als 40)' : 'vor 1941 Geborene erscheinen nicht (1975 älter als 34)'}.`, l.id);
    }
    if (l.since) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(l.since) || Number.isNaN(Date.parse(l.since))) err(A, `${nm}: „Im Startverein seit“ ${l.since} ist kein Datum (JJJJ-MM-TT).`, l.id);
      else if (Number(l.since.slice(0, 4)) - Number(l.birth.slice(0, 4)) < 10) warn(A, `${nm}: „Im Startverein seit“ ${l.since} – da war er noch keine 10 Jahre alt.`, l.id);
    }
    if (l.spawnYear != null) {
      const by = Number((l.birth ?? '0').slice(0, 4));
      if (!(l.spawnYear >= 1975 && l.spawnYear <= 2100)) err(A, `${nm}: Erscheinungsjahr ${l.spawnYear} muss zwischen 1975 und 2100 liegen.`, l.id);
      else if (l.spawnYear - by < 15) warn(A, `${nm}: Im Erscheinungsjahr ${l.spawnYear} erst ${l.spawnYear - by} – erscheint dann mit 15.`, l.id);
      else if (l.spawnYear - by > 36) err(A, `${nm}: Im Erscheinungsjahr ${l.spawnYear} schon ${l.spawnYear - by} – erscheint nicht mehr.`, l.id);
    }
    const ci = l.clubIf;
    if (ci) {
      for (const k of ['minRep', 'maxRep'] as const) if (ci[k] != null && !(ci[k]! >= 0 && ci[k]! <= 100)) err(A, `${nm}: Ansehen-Bedingung muss zwischen 0 und 100 liegen.`, l.id);
      if (ci.minRep != null && ci.maxRep != null && ci.minRep > ci.maxRep) err(A, `${nm}: Ansehen „ab“ größer als „bis“.`, l.id);
      if (!l.club && (ci.minRep != null || ci.maxRep != null || ci.tier1)) warn(A, `${nm}: Bedingungen ohne Verein wirken nicht.`, l.id);
    }
    if (!ALL_POSITIONS.includes(l.pos)) err(A, `${nm}: unbekannte Position „${l.pos}“.`, l.id);
    for (const p of l.pos2 ?? []) if (!ALL_POSITIONS.includes(p)) err(A, `${nm}: unbekannte Nebenposition „${p}“.`, l.id);
    for (const a of l.parade ?? []) if (!attrKeyOf(a)) warn(A, `${nm}: unbekannter Paradewert „${a}“.`, l.id);
    if ((l.parade ?? []).length > 2) warn(A, `${nm}: höchstens zwei Paradewerte.`, l.id);
    for (const a of [...(l.strengths ?? []), ...(l.weaknesses ?? [])]) if (!attrKeyOf(a)) warn(A, `${nm}: unbekannte Fähigkeit „${a}“ bei Stärken/Schwächen.`, l.id);
    for (const [y, v] of Object.entries(l.ratings ?? {})) if (!/^\d{4}$/.test(y) || !(Number(v) >= 30 && Number(v) <= 99)) warn(A, `${nm}: Stärke je Saison „${y}: ${v}“ ungültig (Jahr JJJJ, Stärke 30–99).`, l.id);
    if (l.squad && !l.career?.length) warn(A, `${nm}: Kaderspieler ohne Laufbahn erscheint nie.`, l.id);
    if (!LEGEND_TYPES.some((t) => t.id === l.type)) err(A, `${nm}: unbekannter Spielertyp „${l.type}“.`, l.id);
    if (l.stars != null && !(l.stars >= (l.squad ? 0.5 : 1) && l.stars <= 5 && Number.isInteger(l.stars * 2))) err(A, `${nm}: Sterne ${l.stars} – erlaubt ${l.squad ? '0,5' : '1'} bis 5 in halben Schritten.`, l.id);
    if (!(l.potential >= 50 && l.potential <= 99)) err(A, `${nm}: Potenzial ${l.potential} muss zwischen 50 und 99 liegen.`, l.id);
    else if (l.potential < 80 && !l.squad) warn(A, `${nm}: Potenzial unter 80 – kein Starspieler.`, l.id);
    for (const k of ['maturity', 'longevity'] as const) if (!(l[k] >= -1 && l[k] <= 1)) err(A, `${nm}: ${k === 'maturity' ? 'Frühreife' : 'Langlebigkeit'} muss zwischen −1 und 1 liegen.`, l.id);
    for (const [k, v] of Object.entries(l.hidden ?? {})) if (!(typeof v === 'number' && v >= 0 && v <= 100)) err(A, `${nm}: Wert „${HIDDEN_FIELD_DE[k] ?? k}“ muss zwischen 0 und 100 liegen.`, l.id);
    if (!l.hidden) err(A, `${nm}: Charakter- und Entwicklungswerte fehlen.`, l.id);
    if (l.club && !starClubs.has(l.club)) err(A, `${nm}: Startverein „${l.club}“ gibt es weder im Datensatz noch in den Weltdaten.`, l.id);
    else if (l.club && l.country !== 'DDR' && east.has(l.club)) warn(A, `${nm}: Startverein in der DDR – vor 1990 kommt er dort nur aus der DDR an.`, l.id);
  }

  // Spielerfotos/Spielerbilder: Bezug (Legende oder Name), bekannte Legende, gültige Bilder, Größe.
  const legIds = new Set((Array.isArray(d.legendsV2) ? d.legendsV2 : BUILTIN_LEGENDS).map((l) => l.id));
  const photoIds = new Set<string>();
  let photoBytes = 0;
  for (const e of d.playerPhotos ?? []) {
    const A = 'Spielerfotos';
    const nm = e.legendId ? `Legende ${e.legendId}` : e.name?.trim() || e.id || '?';
    if (!e.id) err(A, `${nm}: Eintrag ohne ID.`);
    else if (photoIds.has(e.id)) err(A, `ID „${e.id}“ doppelt.`, e.id);
    photoIds.add(e.id);
    if (!e.legendId && !e.name?.trim()) err(A, `${e.id}: weder Spielername noch Legenden-ID – das Foto lässt sich keinem Spieler zuordnen.`, e.id);
    if (e.legendId && !legIds.has(e.legendId)) err(A, `${nm}: Legenden-ID „${e.legendId}“ gibt es nicht.`, e.id);
    if (e.legendId && e.name?.trim()) warn(A, `${nm}: Legenden-ID und Name – es zählt nur die Legenden-ID.`, e.id);
    if (e.name?.trim() && !e.legendId && e.name.trim().split(/\s+/).length < 2) warn(A, `${nm}: bitte den vollen Namen (Vor- und Nachname) wie im Spiel eintragen.`, e.id);
    if (e.born != null && !(e.born >= 1900 && e.born <= 2100)) err(A, `${nm}: Geburtsjahr ${e.born} ist ungültig.`, e.id);
    if (e.club && !all.has(e.club) && !Object.values(d.worldData ?? {}).some((w) => w.clubs?.some((c) => c.id === e.club))) warn(A, `${nm}: Verein „${e.club}“ gibt es im Datensatz nicht.`, e.id);
    if (!e.photos?.length && !e.portrait && !e.face) warn(A, `${nm}: weder Spielerbild, Foto noch Ethnie – der Eintrag wirkt nicht.`, e.id);
    if (e.face != null && e.face !== '' && !isFaceGroup(e.face)) err(A, `${nm}: unbekannte Ethnie „${e.face}“.`, e.id);
    if (e.portrait != null) {
      if (!/^data:image\/(webp|jpeg|png);base64,/.test(e.portrait)) err(A, `${nm}: das Spielerbild ist kein gültiges Bild (WebP/JPEG/PNG).`, e.id);
      photoBytes += e.portrait.length * 0.75;
    }
    for (const ph of e.photos ?? []) {
      if (!/^data:image\/(webp|jpeg|png);base64,/.test(ph.img ?? '')) err(A, `${nm}: ein Foto ist kein gültiges Bild (WebP/JPEG/PNG).`, e.id);
      if (!isPhotoPose(ph.pose)) err(A, `${nm}: unbekannte Art „${ph.pose}“.`, e.id);
      photoBytes += (ph.img?.length ?? 0) * 0.75;
    }
  }
  if (photoBytes > 25 * 1024 * 1024) warn('Spielerfotos', `Die Fotos sind zusammen ${Math.round(photoBytes / 1048576)} MB groß – Datensatz und Editor werden langsam.`);

  // Weltdaten: IDs eindeutig, jede Saison nur bekannte Vereine, gerade Ligagrößen.
  for (const [cc, w] of Object.entries(d.worldData ?? {})) {
    const A = `Weltdaten ${cc}`;
    const ids = new Set<string>();
    // Fehler an einzelnen Vereinen führen zu Vereine (Karteikarte), Saisonfehler zu Ligen je Saison.
    const V = 'Vereine';
    for (const c of w.clubs ?? []) {
      if (!c.id || !SLUG.test(c.id)) err(V, `${cc}: Vereins-ID „${c.id ?? ''}“ – nur Kleinbuchstaben, Ziffern, _ und -.`, c.id);
      if (ids.has(c.id)) err(V, `${cc}: ID „${c.id}“ doppelt.`, c.id);
      ids.add(c.id);
      if (!c.name?.trim()) err(V, `${cc}: Verein „${c.id}“ hat keinen Namen.`, c.id);
      for (const col of [c.colors?.primary, c.colors?.secondary]) if (!/^#[0-9a-fA-F]{6}$/.test(col ?? '')) warn(V, `${c.name || c.id}: Farbe „${col ?? ''}“ ist kein Farbwert wie #1E56A0.`, c.id);
      if (c.capacity != null && (c.capacity < 1000 || c.capacity > 200000)) warn(V, `${c.name || c.id}: Stadion mit ${c.capacity} Plätzen – üblich sind 1.000 bis 200.000.`, c.id);
      if (c.founded != null && (c.founded < 1850 || c.founded > 2100)) warn(V, `${c.name || c.id}: Gründungsjahr ${c.founded} ungewöhnlich.`, c.id);
      for (const [y, n] of c.rename ?? []) if (!Number.isInteger(y) || y < 1850 || y > 2100 || !n?.trim()) warn(V, `${c.name || c.id}: Umbenennung „${y} ${n ?? ''}“ unvollständig.`, c.id);
    }
    // Deutschland nutzt ab 1991/92 die IDs der DDR-Vereine (und umgekehrt).
    const partner = cc === 'ger' ? 'gdr' : cc === 'gdr' ? 'ger' : '';
    const known = new Set([...ids, ...(partner ? (d.worldData?.[partner]?.clubs ?? []).map((c) => c.id) : [])]);
    for (const [y, r] of Object.entries(w.seasons ?? {})) {
      const lists: [string, string[] | undefined][] = [['1. Liga', r.t1], ['2. Liga', r.t2], ['2. Liga (2. Staffel)', r.t2b]];
      const seen = new Set<string>();
      for (const [nm, l] of lists) {
        if (!l) continue;
        // Ungerade Vereinszahl ist erlaubt (12/2026): je Spieltag hat ein Verein spielfrei, wie in echten Ligen mit 21 oder 19.
        for (const id of l) {
          if (!known.has(id)) err(A, `${y}: ${nm} – unbekannte ID „${id}“.`, id, Number(y));
          if (seen.has(id)) err(A, `${y}: „${id}“ steht in mehreren Ligen.`, id, Number(y));
          seen.add(id);
        }
      }
      for (const id of [r.cup, r.cupFinalist, ...Object.values(r.euro ?? {}).flat()]) if (id && !known.has(id)) err(A, `${y}: Pokal/Europapokal – unbekannte ID „${id}“.`, id, Number(y));
    }
  }

  // Leere Listen ersetzt das Spiel beim Anwenden durch den Standard.
  const empties: [string, unknown[]][] = [
    ['DDR-Oberliga', d.clubs.ddrOberliga], ['DDR-Liga', d.clubs.ddrLiga], ['Europa: Teilungen', d.europe.splits],
    ['Europa: Sperren', d.europe.exclusions], ['Chronik', d.timeline], ['Ligareformen', d.leagues.reforms],
    ['Mitarbeiter', d.staff], ['Marketing', d.marketing],
  ];
  for (const [area, list] of empties) if (!list.length) warn(area, 'Leere Liste – das Spiel verwendet dafür die Einträge des Standards.');
  checkCompetitions(d, err, warn);
  // Doppelte Meldung vermeiden (Seiten-Check 12/2026): Die Spielprüfung meldet einen Verein ohne ID/Namen nur
  // allgemein; nennt die Editorprüfung den Verein selbst, fällt die allgemeine Zeile weg.
  if (out.some((i) => i.area === 'Vereine' && i.level === 'error' && / hat keinen Namen\.$/.test(i.text))) {
    return out.filter((i) => !(i.area === 'Allgemein' && /^Ein Verein der .* hat keine ID oder keinen Namen\.$/.test(i.text)));
  }
  return out;
}

type Report = (area: string, text: string, find?: string, year?: number) => void;
const IMG_URL = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

/** Wettbewerbe (Editor › Wettbewerbe): Perioden lückenlos und ohne Überschneidung, gültige Werte. */
function checkCompetitions(d: Dataset, err: Report, warn: Report): void {
  for (const [id, list] of Object.entries(d.competitions ?? {})) {
    const def = compDef(id);
    if (!def) { warn('Wettbewerbe', `Unbekannter Wettbewerb „${id}“ – wird im Spiel ignoriert.`, id); continue; }
    const nm = `${def.label}${def.sub ? ` (${def.sub})` : ''}`;
    if (!Array.isArray(list)) { err('Wettbewerbe', `${nm}: Perioden fehlen.`, id); continue; }
    for (const t of periodProblems(list)) err('Wettbewerbe', `${nm}: ${t}.`, id, list[0]?.from);
    for (const p of list) {
      const y = p.from;
      if (p.name !== undefined && !String(p.name).trim()) warn('Wettbewerbe', `${nm} ab ${y}: leerer Name – es gilt der Standard.`, id, y);
      if (p.trophyImg && !IMG_URL.test(p.trophyImg)) err('Wettbewerbe', `${nm} ab ${y}: Trophäenbild ist kein gültiges Bild.`, id, y);
      if (p.slots) {
        if (!p.slots.length) warn('Wettbewerbe', `${nm} ab ${y}: leere Startplatz-Liste – es gilt der Standard.`, id, y);
        const ups = p.slots.map((b) => b[0]);
        if (new Set(ups).size !== ups.length) err('Wettbewerbe', `${nm} ab ${y}: Startplätze – ein Rang steht doppelt.`, id, y);
        if (p.slots.some((b) => b[1] < 0 || b[1] > 8)) err('Wettbewerbe', `${nm} ab ${y}: Startplätze je Land 0–8.`, id, y);
        if (p.slots.some((b, i) => i > 0 && b[1] > p.slots![i - 1][1])) warn('Wettbewerbe', `${nm} ab ${y}: ein schlechter platziertes Land bekommt mehr Startplätze.`, id, y);
      }
      if (p.legs || p.stageNames) {
        const f = baseValues(def, y).euro;
        const keys = new Set(f?.stages.map((s) => s.key) ?? []);
        for (const k of [...Object.keys(p.legs ?? {}), ...Object.keys(p.stageNames ?? {})]) {
          if (!keys.has(k)) warn('Wettbewerbe', `${nm} ab ${y}: Runde „${k}“ gibt es in dieser Saison nicht – die Angabe wirkt nur in Saisons mit dieser Runde.`, id, y);
        }
      }
      if (p.month !== undefined && (!Number.isInteger(p.month) || p.month < 1 || p.month > 12)) err('Wettbewerbe', `${nm} ab ${y}: Monat 1–12.`, id, y);
    }
  }
}
