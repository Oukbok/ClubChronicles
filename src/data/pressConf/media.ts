// =============================================================================
// PRESSEKONFERENZ — Reporter, Blätter/Sender je Medienzeit, Reaktionen im Raum
// Alle Namen erfunden (keine echten Sender/Zeitungen, Regeln docs/systems/rules.md).
// =============================================================================
import type { PcFacts, PcReporter, PcTone } from '../../game/pressConf/types';

const FIRST = ['Bernd', 'Klaus', 'Jürgen', 'Uwe', 'Rolf', 'Dieter', 'Hartmut', 'Peter', 'Wolfgang', 'Manfred', 'Günter', 'Heinz', 'Frank', 'Thomas', 'Michael', 'Stefan', 'Andreas', 'Ralf', 'Jens', 'Holger', 'Carsten', 'Sven', 'Tobias', 'Jan', 'Lars', 'Florian', 'Christian', 'Marco', 'Dennis', 'Timo'];
const LAST = ['Kalinke', 'Otterbach', 'Brandner', 'Wiesehöfer', 'Schmalz', 'Kettler', 'Lührs', 'Pfannkuch', 'Dombrowski', 'Haberland', 'Steinmetz', 'Rehbein', 'Vogelsang', 'Mertens', 'Kuhlmann', 'Grevenbrock', 'Brenninger', 'Hollmann', 'Sauerland', 'Wittich', 'Ostermann', 'Fehling', 'Krämer', 'Albrecht', 'Hinrichs', 'Lorenzen', 'Bachmeier', 'Thiele', 'Pohlmann', 'Ziegler'];

/** Blätter und Sender: [Name, Art, ab Jahr, bis Jahr]. */
const OUTLETS: [string, PcReporter['kind'], number, number][] = [
  ['Stadt-Anzeiger', 'zeitung', 1900, 2100], ['Abendpost', 'zeitung', 1900, 2100], ['Sport-Kurier', 'zeitung', 1900, 2100],
  ['Morgenblatt', 'zeitung', 1900, 2100], ['Rundschau', 'zeitung', 1900, 2100], ['Fußball-Woche', 'zeitung', 1900, 2100],
  ['Landesrundfunk', 'radio', 1900, 2100], ['Radio Sportfunk', 'radio', 1900, 2009], ['Abendsport im Ersten Programm', 'tv', 1900, 1995],
  ['Sportkanal', 'tv', 1988, 2100], ['Kanal 7 Sport', 'tv', 1990, 2100], ['Ballkurier TV', 'tv', 1995, 2100], ['Bezahlsender Arena 1', 'tv', 2000, 2100],
  ['Livestream Torfunk', 'netz', 2010, 2100], ['Portal Sportnetz', 'netz', 2008, 2100], ['Podcast „Nachspielzeit“', 'netz', 2014, 2100], ['Fanblog „Kurvenecho“', 'netz', 2010, 2100],
];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Drei Reporter für eine Runde, Mischung nach Medienzeit (fest aus dem Startwert). */
export function pickReporters(seed: string, f: PcFacts, n: number): PcReporter[] {
  const want: PcReporter['kind'][] = f.media === 'print' ? ['zeitung', 'radio', 'zeitung', 'tv'] : f.media === 'tv' ? ['tv', 'zeitung', 'tv', 'radio'] : ['netz', 'tv', 'zeitung', 'netz'];
  const used = new Set<string>();
  const out: PcReporter[] = [];
  for (let i = 0; i < n; i++) {
    const kind = want[i % want.length];
    const pool = OUTLETS.filter(([nm, k, a, b]) => k === kind && f.year >= a && f.year <= b && !used.has(nm));
    const list = pool.length ? pool : OUTLETS.filter(([, , a, b]) => f.year >= a && f.year <= b);
    const o = list[hash(`${seed}|o${i}`) % list.length];
    used.add(o[0]);
    let first = FIRST[hash(`${seed}|f${i}`) % FIRST.length];
    // Vornamen der Zeit: ältere Namen vor 1995, jüngere danach
    if (f.year >= 2005 && hash(`${seed}|y${i}`) % 3 > 0) first = FIRST[15 + (hash(`${seed}|z${i}`) % 15)];
    const last = LAST[hash(`${seed}|l${i}`) % LAST.length];
    out.push({ id: `rep-${first}-${last}`, name: `${first} ${last}`.trim(), outlet: o[0], kind: o[1] });
  }
  return out;
}

/** Reaktionen im Raum nach Ton und Medienzeit (wenn die Antwort keine eigene hat). */
const REACT: Record<PcTone, string[]> = {
  ruhig: ['Kugelschreiber kratzen. Keine Schlagzeile.', 'Die Reporter nicken und schreiben mit.', 'Ruhige Antwort, ruhiger Raum.'],
  kampf: ['Raunen im Raum.', 'Die Fotografen stehen auf.', 'Jemand pfeift leise durch die Zähne.'],
  witz: ['Lacher in der ersten Reihe.', 'Gelächter. Selbst der Pressesprecher grinst.', 'Der Raum lacht.'],
  lob: ['Zustimmendes Nicken.', 'Das kommt gut an.'],
  druck: ['Ein Raunen. Das wird eine Schlagzeile.', 'Stille. Dann klicken die Kameras.'],
  weg: ['Schulterzucken. Nächste Frage.', 'Ein paar Reporter schauen sich an.'],
  fans: ['Applaus aus der hinteren Reihe.', 'Das werden die Fans gern lesen.'],
  mahnung: ['Zustimmendes Murmeln.', 'Ernste Gesichter, ernste Worte.'],
  demut: ['Respekt im Raum.', 'Ehrliche Worte. Das hört man selten.'],
  stolz: ['Starke Worte.', 'Die Kameras halten drauf.'],
};
const REACT_ERA: Record<PcFacts['media'], string[]> = {
  print: ['Zigarettenrauch hängt im Raum. Die Stenoblöcke füllen sich.', 'Der Mann vom Radio hält sein Mikrofon noch näher.'],
  tv: ['Blitzlichtgewitter.', 'Der Kameramann zoomt heran.'],
  net: ['Im Livestream fliegen die Kommentare.', 'Ein Dutzend Handys sind auf dich gerichtet.'],
};

export function reactFor(tone: PcTone, media: PcFacts['media'], seed: string): string {
  const own = REACT[tone];
  const h = hash(seed);
  if (h % 4 === 0 && (tone === 'kampf' || tone === 'druck' || tone === 'stolz')) return REACT_ERA[media][h % REACT_ERA[media].length];
  return own[h % own.length];
}

export const TONE_LABEL: Record<PcTone, string> = {
  ruhig: 'Ruhig', kampf: 'Kampfansage', witz: 'Mit Witz', lob: 'Rückendeckung', druck: 'Klartext', weg: 'Ausweichen',
  fans: 'Für die Fans', mahnung: 'Mahnung', demut: 'Bescheiden', stolz: 'Selbstbewusst',
};

export const MEDIA_LABEL: Record<PcFacts['media'], string> = { print: 'Zeitung und Radio', tv: 'Fernsehen', net: 'Livestream' };
