// =============================================================================
// Spitznamen (engine/nickname.ts, Wunsch Pascal 12/2026): Häufigkeit je Herkunft/Jahrgang,
// nur erfundene Formen (keine Treffer in der Sperrliste echter Menschen), Anzeige im Spieler.
//   node scripts/run-ts.mjs tests/nickname-test.ts   (läuft in npm run test:names)
// =============================================================================
import { ORIGINS, firstNamesFor } from '../src/data/origins';
import { BLOCKED_NICKS } from '../src/data/namePoolsBlocked';
import { nicknameFor, nickRate, withNickname, legendShownName, civilLast, civilFirst } from '../src/engine/nickname';
import { createPlayer } from '../src/engine/playerFactory';
import { builtinDataset } from '../src/data/dataset/builtin';
import { ATHLETES, FOOTBALL_PEOPLE, POLITICS, HISTORIC } from './realPeopleList';

let fails = 0;
const ok = (c: boolean, msg: string) => { if (!c || process.env.VERBOSE) console.log(`${c ? 'OK  ' : 'FEHL'} ${msg}`); if (!c) fails++; };

const EDGE_L = '(?<![\\p{L}\\p{N}])', EDGE_R = '(?![\\p{L}\\p{N}])';
const REAL = [...ATHLETES, ...FOOTBALL_PEOPLE, ...POLITICS, ...HISTORIC].map((s) => new RegExp(`${EDGE_L}(?:${s})${EDGE_R}`, 'u'));

// 1) Häufigkeit je Herkunft und Jahrgang
for (const [oid, born, lo, hi] of [['bra', 1950, 0.55, 0.69], ['bra', 2003, 0.34, 0.48], ['por', 1990, 0.08, 0.17], ['esp', 2000, 0.06, 0.14], ['ger', 1990, 0, 0], ['arg', 1990, 0, 0]] as const) {
  const o = ORIGINS[oid];
  const firsts = firstNamesFor(o, born);
  let n = 0;
  const N = 4000;
  for (let i = 0; i < N; i++) if (nicknameFor(oid, firsts[i % firsts.length], o.last[i % o.last.length], born, `t${oid}${born}_${i}`)) n++;
  const share = n / N;
  ok(share >= lo && share <= hi, `${oid} Jahrgang ${born}: ${Math.round(share * 100)} % mit Spitznamen (Soll ${Math.round(lo * 100)}–${Math.round(hi * 100)} %)`);
}
ok(nickRate('bra', 1940) > nickRate('bra', 2010), 'Brasilien: früher häufiger als heute');

// 2) Alle möglichen Spitznamen: keine echten Namen, nicht gesperrt, sinnvoll
const all = new Map<string, number>();
for (const oid of ['bra', 'por', 'esp']) {
  const o = ORIGINS[oid];
  for (const born of [1945, 1960, 1975, 1990, 2005, 2020]) {
    const firsts = firstNamesFor(o, born);
    for (let i = 0; i < 3000; i++) {
      const nick = nicknameFor(oid, firsts[i % firsts.length], o.last[(i * 7) % o.last.length], born, `${oid}|${born}|${i}`, i % 3 ? 'lateinamerika' : 'mitteleuropa');
      if (nick) all.set(nick, (all.get(nick) ?? 0) + 1);
    }
  }
}
const nicks = [...all.keys()];
ok(nicks.length > 150, `${nicks.length} verschiedene Spitznamen`);
const real = nicks.filter((s) => REAL.some((r) => r.test(s)));
ok(!real.length, `keine echten Menschen: ${real.slice(0, 12).join(', ') || '–'}`);
const blocked = nicks.filter((s) => BLOCKED_NICKS.has(s));
ok(!blocked.length, `keine gesperrten Spitznamen: ${blocked.join(', ') || '–'}`);
const odd = nicks.filter((s) => s.length < 2 || s.length > 24 || /\s{2}|^\s|\s$/.test(s));
ok(!odd.length, `Länge und Leerzeichen sauber: ${odd.slice(0, 12).join(', ') || '–'}`);
if (process.env.VERBOSE) console.log([...all.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80).map(([k, v]) => `${k} ${v}`).join(' · '));

// 2b) Star- und Kaderspieler des eingebauten Datensatzes: übliche Quote, keine echten Namen, keine Doppelformen
{
  const ds = builtinDataset();
  for (const [c, lo, hi] of [['BRA', 0.4, 0.62], ['POR', 0.08, 0.18], ['ESP', 0.04, 0.12]] as const) {
    const ls = (ds.legendsV2 ?? []).filter((l) => l.country === c);
    const nn = ls.map((l) => legendShownName(l)).filter((s) => s.birthName).map((s) => s.last);
    ok(!ls.length || (nn.length / ls.length >= lo && nn.length / ls.length <= hi), `Datensatz ${c}: ${nn.length} von ${ls.length} mit Spitznamen`);
    const realHit = nn.filter((s) => REAL.some((r) => r.test(s)) || BLOCKED_NICKS.has(s));
    ok(!realHit.length, `Datensatz ${c}: keine echten/gesperrten Spitznamen: ${realHit.slice(0, 10).join(', ') || '–'}`);
    const dbl = nn.filter((s) => /(inh|ão|zinh)(inh|ão|zinh)/.test(s) || /ãão/.test(s));
    ok(!dbl.length, `Datensatz ${c}: keine Doppelformen: ${dbl.slice(0, 10).join(', ') || '–'}`);
  }
  ok(legendShownName({ id: 'x', firstName: 'Carlos', lastName: 'Lins', country: 'BRA', birth: '1960-01-01', nickname: '-' }).last === 'Lins', '„-“ = kein Spitzname');
}

// 3) Anzeige: Spitzname ersetzt den Namen, bürgerlicher Name bleibt
const n = withNickname({ firstName: 'Fábio', lastName: 'da Silva' }, 'Fabinho Teste');
ok(n.firstName === '' && n.lastName === 'Fabinho Teste' && n.birthName === 'Fábio da Silva', 'withNickname: Vorname leer, Spitzname als Name');
ok(civilFirst({ firstName: '', birthName: 'Fábio da Silva' }) === 'Fábio' && civilLast({ lastName: 'X', birthName: 'Fábio da Silva' }) === 'da Silva', 'bürgerlicher Vor-/Nachname');
const ln = legendShownName({ firstName: 'Ademir', lastName: 'Costa', nickname: ' Didão ' });
ok(ln.first === '' && ln.last === 'Didão' && ln.birthName === 'Ademir Costa', 'Datensatz-Spitzname (Starspieler)');
ok(legendShownName({ firstName: 'Ademir', lastName: 'Costa', nickname: '' }).last === 'Costa', 'leerer Spitzname = Vor- und Nachname');

// 4) Erzeugte Spieler aus Brasilien
let withNick = 0, bad = 0;
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
for (let i = 0; i < 400; i++) {
  const p = createPlayer({ id: `nt${i}`, clubId: 'x', pos: 'ZM', age: 24, strength: 60, year: 1980, date: '1980-07-01', rng: rng(i + 1), origin: ORIGINS.bra });
  if (p.birthName) {
    withNick++;
    if (p.firstName !== '' || p.fullName !== p.lastName || !p.fullName || p.fullName.startsWith(' ')) bad++;
  } else if (p.fullName !== `${p.firstName} ${p.lastName}`) bad++;
}
ok(withNick > 150 && withNick < 280, `Brasilianer 1980: ${withNick} von 400 mit Spitznamen`);
ok(!bad, `Namen der erzeugten Spieler stimmig (${bad} Fehler)`);

console.log(fails ? `\n${fails} Fehler` : '\nSpitznamen: alles in Ordnung');
process.exit(fails ? 1 : 0);
