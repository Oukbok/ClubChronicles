// =============================================================================
// SAISON-BRIEFING — „Neu im Spiel“: automatisch aus den Spieldaten abgeleitet
// -----------------------------------------------------------------------------
// Was ändert sich zur Saison IM SPIEL? Nicht redaktionell, sondern aus denselben
// Tabellen, die die Mechaniken steuern:
//   Chronik-Meilensteine (data/timeline.ts) · Ligareformen (data/reforms.ts) ·
//   Trainingslager-Ziele (data/campDestinations.ts) · Hallenfußball
//   (data/indoorHistory.ts) · Nachwuchs-Bausteine + NLZ-Pflicht
//   (engine/youthAcademy.ts) · Stadionumfeld + Lizenzauflagen
//   (data/groundsCatalog.ts) · Einrichtungen (engine/infrastructure.ts) ·
//   Währung DM → EUR (engine/economy.ts) · Länderturniere (briefingNational.ts).
// Diese Liste ersetzt die früheren Einzel-Nachrichten der Chronik zum
// Saisonstart; die Vorschau am 2. Januar (game/ruleNotice.ts) bleibt.
// =============================================================================
import { CAMP_DESTINATIONS, CAMP_REGION_LABEL, CAMP_REGION_ORDER, CampDestination, CampRegion } from '../data/campDestinations';
import { GROUNDS_BY_KEY, GROUNDS_MODULES, licenseMin, type GroundsLevelDef } from '../data/groundsCatalog';
import { indoorPhaseByMode, type IndoorMode } from './indoorMode';
import { LEAGUE_REFORMS } from '../data/reforms';
import { activeTimeline, TimelineType, seasonStartYear } from '../data/timeline';
import { currencyAt, homeCurrencyCc } from '../engine/economy';
import { CURRENCIES } from '../data/currencies';
import { LED_YEAR, SPONSOR_SLOTS } from '../data/sponsorCatalog';
import { FACILITIES } from '../engine/infrastructure';
import { YOUTH_BLOCKS, nlzDutyYear } from '../engine/youthAcademy';
import { nationalChanges } from './briefingNational';
import { isGerman, numLocale, t as tt, tr } from '../i18n';

/** Fertigen deutschen Datentext in die Spielsprache (Deutsch: unverändert). */
const L = (s: string) => (isGerman() ? s : tr(s));
const num = (n: number) => n.toLocaleString(numLocale());

export type GameChangeKind = 'regel' | 'liga' | 'wettbewerb' | 'geld' | 'technik' | 'training' | 'halle' | 'jugend' | 'umfeld' | 'einrichtung';

export interface GameChange {
  kind: GameChangeKind;
  /** Name eines <Icon>. */
  icon: string;
  title: string;
  text: string;
  /** Herkunft (Chronik, Ligareform …) – kleine Beschriftung. */
  source: string;
  /** Wo du es im Spiel findest (z. B. „Training › Trainingslager“). */
  where?: string;
  /** Wichtig für den Überblick (Regeln, Reformen, Währung). */
  major?: boolean;
}

export const CHANGE_KIND_META: Record<GameChangeKind, { label: string; icon: string }> = {
  regel: { label: 'Spielregeln', icon: 'whistle' },
  liga: { label: 'Ligasystem', icon: 'dashTabelle' },
  wettbewerb: { label: 'Wettbewerbe', icon: 'trophy' },
  geld: { label: 'Geld & Recht', icon: 'finances' },
  technik: { label: 'Technik', icon: 'stats' },
  training: { label: 'Trainingslager', icon: 'weather' },
  halle: { label: 'Hallenfußball', icon: 'trophy' },
  jugend: { label: 'Nachwuchs', icon: 'youth' },
  umfeld: { label: 'Stadionumfeld', icon: 'facilities' },
  einrichtung: { label: 'Einrichtungen', icon: 'stadium' },
};

/** Sonderregeln ohne eigenen Chronik-Eintrag (auch in der Vorschau am 2. Januar). */
export const SPECIAL_RULE_CHANGES: { startYear: number; title: string; text: string }[] = [
  { startYear: 1998, title: 'Europapokal nur mit Sitzplätzen', text: 'Stehränge werden bei Europapokal-Heimspielen bestuhlt und fassen nur noch die Hälfte.' },
];

const TIMELINE_KIND: Record<TimelineType, GameChangeKind> = {
  rule: 'regel', competition: 'wettbewerb', law: 'geld', tech: 'technik', finance: 'geld', reform: 'liga',
};

const seasonOf = (y: number) => `${y}/${String((y + 1) % 100).padStart(2, '0')}`;

/** Kleinste Ansehens-Schwelle, ab der ein Ziel im Jahr buchbar ist (null = gar nicht). */
function campMinRep(d: CampDestination, year: number): number | null {
  if (year < d.access[0].from || d.closed?.includes(year)) return null;
  return [...d.access].reverse().find((a) => a.from <= year)!.minRep;
}
/** Sommerlager liegen im Juli des Startjahres, Winterlager im Januar danach. */
function campSeasonRep(d: CampDestination, startYear: number): number | null {
  const reps = d.seasons.map((s) => campMinRep(d, s === 'summer' ? startYear : startYear + 1)).filter((r): r is number => r != null);
  return reps.length ? Math.min(...reps) : null;
}
const campWhen = (d: CampDestination) => tt(d.seasons.length === 2 ? 'Sommer & Winter' : d.seasons[0] === 'summer' ? 'Sommer' : 'Winter');
const campAt = (d: CampDestination) => `${L(d.place)} (${L(d.country)})`;

function campChanges(y: number, first: boolean): GameChange[] {
  const out: GameChange[] = [];
  const base = { kind: 'training' as const, icon: 'weather', source: 'Trainingslager', where: 'Training › Trainingslager' };
  if (first) {
    const open = CAMP_DESTINATIONS.filter((d) => campSeasonRep(d, y) != null);
    const regions = CAMP_REGION_ORDER.filter((r) => open.some((d) => d.region === r)).map((r) => L(CAMP_REGION_LABEL[r]));
    out.push({
      ...base, title: tt('{0} Trainingslager-Ziele buchbar', open.length),
      text: tt('{0} – je Ziel mehrere Unterkünfte und ein frei wählbarer Schwerpunkt. Der Süden kommt mit den Jahren dazu, Fernreisen erst viel später.', regions.join(', ')),
    });
    return out;
  }
  // Je Region höchstens eine Meldung (sonst überflutet die Vielzahl der Ziele das Briefing).
  const added = new Map<CampRegion, { d: CampDestination; rep: number; again: boolean }[]>();
  const wider: { d: CampDestination; now: number; prev: number }[] = [];
  const shut: CampDestination[] = [];
  for (const d of CAMP_DESTINATIONS) {
    const now = campSeasonRep(d, y);
    const prev = campSeasonRep(d, y - 1);
    if (now != null && prev == null) {
      const again = d.access[0].from < y - 1 && !!d.closed?.length;
      added.set(d.region, [...(added.get(d.region) ?? []), { d, rep: now, again }]);
    } else if (now != null && prev != null && now < prev) wider.push({ d, now, prev });
    else if (now == null && prev != null) shut.push(d);
  }
  for (const r of CAMP_REGION_ORDER) {
    const list = added.get(r);
    if (!list) continue;
    if (list.length === 1) {
      const { d, rep, again } = list[0];
      out.push({ ...base, title: tt(again ? 'Wieder buchbar: {0}' : 'Neues Ziel: {0}', L(d.name)),
        text: `${campAt(d)}, ${campWhen(d)}.${rep > 0 ? ' ' + tt('Zunächst nur für Vereine ab Ansehen {0}.', rep) : ''}` });
    } else {
      const again = list.every((x) => x.again);
      out.push({ ...base, title: `${tt(again ? 'Wieder buchbar' : 'Neue Ziele')} (${L(CAMP_REGION_LABEL[r])}): ${list.map((x) => L(x.d.name)).join(', ')}`,
        text: list.map((x) => `${campAt(x.d)}${x.rep > 0 ? ', ' + tt('ab Ansehen {0}', x.rep) : ''}`).join(' · ') + '.' });
    }
  }
  if (wider.length) {
    out.push({ ...base, title: wider.length === 1 ? tt('{0} für mehr Vereine', L(wider[0].d.name)) : tt('Mehr Vereine können reisen: {0}', wider.map((x) => L(x.d.name)).join(', ')),
      text: wider.map((x) => x.now > 0 ? tt('{0} jetzt ab Ansehen {1} (bisher {2})', L(x.d.place), x.now, x.prev) : tt('{0} steht jetzt allen Vereinen offen', L(x.d.place))).join(' · ') + '.' });
  }
  if (shut.length) {
    out.push({ ...base, title: tt('Nicht buchbar: {0}', shut.map((d) => L(d.name)).join(', ')),
      text: tt('{0} – in dieser Saison nicht verfügbar (Reisebeschränkungen).', shut.map((d) => L(d.place)).join(', ')) });
  }
  return out;
}

const INDOOR_TEXT: Record<string, { title: string; text: string }> = {
  invitational: { title: 'Hallenturniere im Winter', text: 'In der Winterpause laden Veranstalter zu Hallenturnieren ein – Antrittsgeld, Prämien und Spielpraxis, aber auch Verletzungsrisiko.' },
  masters: { title: 'Hallenfinale', text: 'Der Verband richtet ein offizielles Hallenfinale aus: Über die Turniere der Tour qualifizieren sich acht Teams für die Endrunde im Januar.' },
  regional: { title: 'Hallenfinale eingestellt', text: 'Das Hallenfinale gibt es nicht mehr. Im Winter laufen nur noch einzelne regionale Hallenturniere.' },
  none: { title: 'Keine Profi-Hallenturniere mehr', text: 'Die Profis bleiben im Winter draußen: Statt Hallenturnieren gibt es nur noch Trainingslager im Süden.' },
};

function indoorChanges(y: number, first: boolean, mode?: IndoorMode): GameChange[] {
  const now = indoorPhaseByMode(mode, y + 1);
  const prev = first ? 'none' : indoorPhaseByMode(mode, y);
  if (now === prev) return [];
  const t = INDOOR_TEXT[now];
  return [{ kind: 'halle', icon: 'trophy', source: 'Hallenfußball', where: 'Wettbewerbe › Halle', ...t }];
}

/** Was eine neue Stufe eines Nachwuchs-Bausteins bringt (Klartext für „Neu im Spiel“). */
const YOUTH_GAIN: Record<string, string> = {
  coaches: 'Bringt besser ausgebildete Talente – wirkt über Jahre.',
  pitches: 'Bringt mehr Trainingszeit und mehr Talente je Jahrgang.',
  boarding: 'Bringt Talente von außerhalb in deine Akademie.',
  school: 'Bringt mehr Trainingszeit, und Eltern vertrauen dem Verein eher.',
  science: 'Bringt kleine Vorteile in der Entwicklung deiner Talente.',
  scouting: 'Du entdeckst mehr Talente, wenn um sie geworben wird.',
  reserve: 'Bringt Spielpraxis für Eigengewächse bis 23.',
};
const sentence = (t: string) => { const s = L(t.trim()); return /[.!?…]$/.test(s) ? s : `${s}.`; };

/** Wirkungen einer Stufe des Stadionumfelds in Worten. */
function groundsGain(lv: GroundsLevelDef): string {
  const p: string[] = [];
  if (lv.lux) p.push(tt('{0} Lux für Abend- und TV-Spiele', num(lv.lux)));
  if (lv.spaces) p.push(tt('{0} Parkplätze', num(lv.spaces)));
  if (lv.transitCap) p.push(tt('schnellere Anreise für {0} Fans', num(lv.transitCap)));
  if (lv.att) p.push('mehr Zuschauer');
  if (lv.vipMult) p.push('mehr und zahlungskräftigere Gäste in Business-Seats und Logen');
  if ((lv.perHead ?? 0) > 0 || (lv.perMatch ?? 0) > 0) p.push('mehr Umsatz am Spieltag');
  if ((lv.monthly ?? 0) > 0) p.push('Einnahmen auch ohne Spiel');
  if ((lv.mood ?? 0) > 0) p.push('bessere Stimmung bei den Fans');
  if (lv.risk) p.push('weniger Ausschreitungen und Strafen');
  if ((lv.mood ?? 0) < 0) p.push('aber etwas Unmut in der Kurve');
  if (lv.brand) p.push('eine stärkere Marke');
  return p.length ? tt('Bringt {0}.', p.slice(0, 3).map((x) => L(x)).join(', ')) : '';
}

function youthChanges(y: number, tier: number): GameChange[] {
  const out: GameChange[] = [];
  for (const b of YOUTH_BLOCKS) {
    for (const lv of b.levels) {
      if (lv.from !== y || y <= 1975) continue;
      const title = /^[a-zäöü]/.test(lv.name) ? (isGerman() ? `${b.name} ${lv.name}` : L(`${b.name} ${lv.name}`)) : L(lv.name);
      out.push({ kind: 'jugend', icon: 'youth', source: 'Nachwuchs', where: 'Jugend › Akademie', title,
        text: tt('Neu in der Akademie: {0} {1}', sentence(lv.desc), L(YOUTH_GAIN[b.key] ?? '')).trim() });
    }
  }
  const duty = nlzDutyYear(tier);
  if (duty === y) {
    out.push({
      kind: 'jugend', icon: 'youth', source: 'Lizenz', where: 'Jugend › Akademie', major: true,
      title: 'Leistungszentrum ist Pflicht',
      text: `Ab dieser Saison bekommt in deiner Liga nur noch eine Lizenz, wer ein Nachwuchsleistungszentrum betreibt.`,
    });
  }
  return out;
}

function groundsChanges(y: number, tier: number): GameChange[] {
  const out: GameChange[] = [];
  if (y > 1975) {
    for (const m of GROUNDS_MODULES) {
      for (const lv of m.levels) {
        if (lv.unlock !== y) continue;
        const short = lv.name.toLowerCase().includes(m.name.split(/[ &]/)[0].toLowerCase());
        const firstLv = lv === m.levels[0];
        const gain = groundsGain(lv);
        out.push({ kind: 'umfeld', icon: 'facilities', source: 'Stadionumfeld', where: 'Verein › Stadion & Gelände', title: short ? L(lv.name) : `${L(m.name)}: ${L(lv.name)}`,
          text: firstLv ? tt('Neu auf dem Vereinsgelände baubar: {0}', L(m.desc)) : tt('Neue Ausbaustufe für {0} auf dem Vereinsgelände. {1}', L(m.name), gain || L(m.desc)) });
      }
    }
  }
  for (const key of ['floodlight', 'press'] as const) {
    const now = licenseMin(key, tier, y);
    const prev = licenseMin(key, tier, y - 1);
    if (now <= prev || y <= 1975) continue;
    const mod = GROUNDS_BY_KEY[key];
    out.push({
      kind: 'umfeld', icon: 'facilities', source: 'Lizenzauflage', where: 'Verein › Stadion & Gelände',
      title: tt('Lizenz: {0} „{1}“', L(mod.name), mod.levels[now - 1] ? L(mod.levels[now - 1].name) : tt('Stufe {0}', now)),
      text: 'Für die Lizenz musst du mindestens diese Stufe haben (Verein › Stadion & Gelände). Sonst droht jede Saison eine Geldstrafe.',
    });
  }
  return out;
}

function facilityChanges(y: number): GameChange[] {
  const out: GameChange[] = [];
  for (const f of FACILITIES) {
    if (f.unlockYear === y) out.push({ kind: 'einrichtung', icon: f.iconName ?? 'facilities', source: 'Einrichtungen', where: 'Verein › Stadion & Gelände', title: tt('Neu baubar: {0}', L(f.name)), text: L(f.desc) });
    if (f.obsoleteYear === y) out.push({ kind: 'einrichtung', icon: 'facilities', source: 'Einrichtungen', where: 'Verein › Stadion & Gelände', title: tt('Veraltet: {0}', L(f.name)), text: 'Nicht mehr bau- oder ausbaubar.' });
  }
  return out;
}

/** Sponsoring 2.0: neue Werbeflächen, Verbote, LED-Banden (data/sponsorCatalog.ts). */
function sponsorChanges(y: number, tier: number, first: boolean): GameChange[] {
  const out: GameChange[] = [];
  const where = 'Finanzen › Sponsoring';
  const add = (title: string, text: string, major = false) => out.push({ kind: 'geld', icon: 'sponsoring', source: 'Sponsoring', where, title, text, major });
  if (first) { add('Werbeflächen 1975: Brust, Ausrüster, Banden, Regionalpartner', 'Trikotwerbung ist seit 1973 erlaubt. Angebote liegen unter Finanzen › Sponsoring – annehmen oder nachverhandeln.'); return out; }
  for (const sl of SPONSOR_SLOTS) {
    if (sl.unlock === y && sl.count(y, tier) > 0) add(tt('Neue Werbefläche: {0}', L(sl.name)), tt('Ab jetzt verkaufst du eine weitere Werbefläche (Finanzen › Sponsoring): {0}', sentence(sl.desc)));
    if (sl.until != null && sl.until + 1 === y) add(tt('Vorbei: {0}', L(sl.name)), 'Diese Werbefläche gibt es nicht mehr – laufende Verträge enden, neue Angebote kommen nicht.');
  }
  if (y === LED_YEAR) add('LED-Banden', 'Wechselnde Motive auf LED-Banden: Die Bandenwerbung ist rund 20 % mehr wert.');
  if (y === 2000) add('Keine Spirituosen mehr auf dem Trikot', 'Werbung für Hochprozentiges verschwindet von der Spielkleidung (Banden bleiben).');
  if (y === 2006) add('Werbeverbot für private Wettanbieter', 'Wettpartner müssen von Trikot und Bande – laufende Verträge enden vorzeitig.', true);
  if (y === 2007) add('Tabakwerbung verboten', 'Die EU-Tabakwerberichtlinie beendet Tabak-Sponsoring auch auf den Banden.');
  if (y === 2011) add('Sponsoren vom Golf', 'Staatsfonds und Fluggesellschaften aus Katar und den Emiraten suchen Partner – oft mit Pflicht-Trainingslager im Winter.');
  if (y === 2012) add('Wettanbieter wieder erlaubt', 'Mit dem Glücksspieländerungsstaatsvertrag dürfen lizenzierte Wettanbieter wieder werben.');
  return out;
}

/** Währungsname ohne den Datenzusatz „(alt)“. */
const plain = (name: string) => L(name.replace(' (alt)', ''));
function currencyChanges(y: number, first: boolean): GameChange[] {
  // Heimatwährung (data/currencies.ts): Umstellungen in dieser Saison (1.7.y – 30.6.y+1) taggenau.
  const cc = homeCurrencyCc();
  const eras = CURRENCIES[cc] ?? CURRENCIES.ger;
  const cur = currencyAt(y, `${y}-07-01`);
  const fmtD = (iso: string) => `${Number(iso.slice(8, 10))}.${Number(iso.slice(5, 7))}.${iso.slice(0, 4)}`;
  const out: GameChange[] = [];
  if (first) out.push({ kind: 'geld', icon: 'finances', source: 'Währung', title: tt('Gerechnet wird in {0}', plain(cur.name)), text: 'Alle Preise, Gehälter und Ablösen erscheinen in der Währung deines Landes und ihrer Zeit – mit den Wechselkursen des jeweiligen Jahres.' });
  for (const [i, e] of eras.entries()) {
    if (i > 0 && eras[i - 1].code === e.code && !e.note) continue; // dieselbe Währung läuft weiter (Rubelzone 1992)
    if (e.from > `${y}-07-01` && e.from <= `${y + 1}-06-30`) {
      out.push({
        kind: 'geld', icon: 'finances', source: 'Währung', major: true, title: e.code === 'EUR' ? 'Der Euro kommt' : tt('Neue Währung: {0}', plain(e.name)),
        text: tt(cc === 'ger' ? 'Zum {0} stellt das Spiel auf {1} um{2}. Kontostand und Preise werden umgerechnet.' : 'Zum {0} stellt dein Land auf {1} um{2}. Kontostand und Preise werden umgerechnet.',
          isGerman() ? fmtD(e.from) : new Date(`${e.from}T00:00:00Z`).toLocaleDateString(numLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
          plain(e.name), e.note ? ` (${L(e.note)})` : ''),
      });
    }
  }
  if (!first && !out.length) {
    const prev = currencyAt(y - 1, `${y - 1}-07-01`);
    if (prev.code !== cur.code) out.push({ kind: 'geld', icon: 'finances', source: 'Währung', major: true, title: tt('Erste ganze Saison in {0}', plain(cur.name)), text: tt('Alle Beträge – Gehälter, Ablösen, Eintritt – laufen jetzt in {0}.', plain(cur.name)) });
  }
  return out;
}

/**
 * Alle Änderungen im Spiel zur Saison mit Startjahr `y`.
 * `first` = Spielbeginn (statt „neu“ wird der Startzustand beschrieben),
 * `tier` = Liga-Ebene des eigenen Vereins (Lizenzauflagen, NLZ-Pflicht).
 */
export function gameChangesFor(y: number, opts: { first?: boolean; tier?: number; indoorMode?: IndoorMode } = {}): GameChange[] {
  const first = !!opts.first;
  const tier = opts.tier ?? 1;
  const out: GameChange[] = [];
  for (const e of activeTimeline()) {
    if (seasonStartYear(e.season) !== y) continue;
    const kind = TIMELINE_KIND[e.type];
    out.push({ kind, icon: CHANGE_KIND_META[kind].icon, source: 'Chronik', title: e.title, text: e.description, major: e.type === 'rule' || e.type === 'reform' || !!e.effect?.pointSystem });
  }
  for (const r of LEAGUE_REFORMS) {
    if (seasonStartYear(r.effectiveSeason) !== y) continue;
    out.push({ kind: 'liga', icon: 'dashTabelle', source: 'Ligareform', where: 'Wettbewerbe › Liga', title: r.title, text: `${L(r.description)} ${L(r.qualificationRule)}`.trim(), major: true });
  }
  for (const s of SPECIAL_RULE_CHANGES) if (s.startYear === y) out.push({ kind: 'regel', icon: 'whistle', source: 'Reglement', title: s.title, text: s.text, major: true });
  out.push(...nationalChanges(y, first));
  out.push(...currencyChanges(y, first));
  out.push(...indoorChanges(y, first, opts.indoorMode));
  out.push(...campChanges(y, first));
  out.push(...youthChanges(y, tier));
  out.push(...groundsChanges(y, tier));
  out.push(...facilityChanges(y));
  out.push(...sponsorChanges(y, tier, first));
  // Fertige Einzeltexte (Chronik, Reformen, Turniere, Sponsoren …) in die Spielsprache;
  // zusammengesetzte Texte sind oben schon aus übersetzten Teilen gebaut.
  return isGerman() ? out : out.map((c) => ({ ...c, title: L(c.title), text: L(c.text), source: L(c.source), where: c.where && L(c.where) }));
}

export { seasonOf as briefingSeasonLabel };
