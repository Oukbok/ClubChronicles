// Names that only resemble the real ones (same rules as the 2022+ squads, Wish Pascal 12/2026):
// surname keeps its first syllable and gets a typical ending of the language, first name = different name
// with the same initial from the game's name pool of that origin. Checked against all collected real names.
// The real name must never occur in full in the invented one (scripts/names/realInFake.ts, Wish Pascal 12.12.2026).
import { createHash } from 'crypto';
import { firstOk, realParts, surnameOk } from '../../names/realInFake';

export const H = (s: string): number => parseInt(createHash('md5').update(s).digest('hex').slice(0, 8), 16);

const LANG: Record<string, string> = {};
const setLang = (codes: string, l: string) => { for (const c of codes.split(' ')) LANG[c] = l; };
setLang('GER AUT SUI DDR', 'de');
setLang('ENG SCO WAL IRL NIR USA CAN AUS NZL JAM', 'en');
setLang('ESP ARG URU COL MEX CHI PER ECU PAR VEN CRC BOL HON PAN SLV GUA DOM CUB', 'es');
setLang('ITA', 'it');
setLang('FRA BEL LUX', 'fr');
setLang('POR BRA CPV ANG GNB MOZ', 'pt');
setLang('NED SUR CUW', 'nl');
setLang('POL CZE SVK CRO SRB SVN BIH MNE MKD UKR RUS BLR BUL KOS YUG', 'sl');
setLang('DEN SWE NOR FIN ISL FRO', 'sc');
setLang('TUR AZE', 'tr');
setLang('SEN CIV MLI CMR GUI BFA GAB TOG BEN COD CGO CTA NIG MTN COM MAD EQG GHA NGA GAM SLE LBR KEN UGA RSA ZAM ZIM TAN', 'af');
setLang('MAR ALG TUN EGY LBY KSA QAT UAE IRQ SYR JOR LBN PLE IRN', 'ar');
setLang('GRE CYP', 'gr');
setLang('HUN', 'hu');
setLang('ROU MDA', 'ro');

const SUF: Record<string, string[]> = {
  de: ['mann', 'inger', 'ling', 'bach', 'hofer', 'rath', 'kamp', 'wald', 'berger', 'meier', 'huber', 'sen', 'ke', 'dorf', 'brink', 'lehner', 'stätter'],
  en: ['ton', 'ley', 'field', 'well', 'ford', 'by', 'worth', 'son', 'ham', 'wood', 'more', 'dale', 'stone', 'hurst'],
  es: ['ero', 'ado', 'illa', 'ales', 'era', 'eño', 'ano', 'ares', 'ondo', 'ueta', 'arro', 'ino'],
  it: ['etti', 'ini', 'ello', 'oni', 'ucci', 'ari', 'esi', 'otti', 'ani', 'one', 'uzzi'],
  fr: ['ier', 'ard', 'aud', 'elle', 'ot', 'in', 'eau', 'on', 'ac', 'ette', 'ès'],
  pt: ['eiro', 'inho', 'ares', 'elo', 'alho', 'ado', 'ira', 'ães', 'ito', 'oso'],
  nl: ['sma', 'stra', 'ink', 'ers', 'man', 'huis', 'enga', 'kens', 'veld', 'hout'],
  sl: ['ović', 'ić', 'ski', 'ek', 'ov', 'enko', 'ac', 'iak', 'ar', 'ec'],
  sc: ['sen', 'gren', 'lund', 'berg', 'ström', 'vik', 'dal', 'qvist', 'heim'],
  tr: ['oğlu', 'er', 'kan', 'tan', 'ay', 'soy', 'dağ', 'ci'],
  af: ['é', 'ou', 'ba', 'ko', 'ga', 'mba', 'ra', 'dou', 'ssé', 'ny'],
  ar: ['i', 'aoui', 'ani', 'ari', 'ouni', 'ali', 'imi'],
  gr: ['opoulos', 'idis', 'akis', 'iou', 'atos'],
  hu: ['ai', 'és', 'ényi', 'ász', 'ós'],
  ro: ['escu', 'eanu', 'aru', 'ilă', 'oiu'],
  xx: ['a', 'o', 'ani', 'ez', 'ov'],
};
const LANG_ORIGIN: Record<string, string> = { es: 'esp', pt: 'por', fr: 'fra', it: 'ita', de: 'ger', en: 'eng', nl: 'ned', sl: 'srb', sc: 'swe', tr: 'tur', af: 'civ', ar: 'mar', gr: 'gre', hu: 'hun', ro: 'yug' };
export const DENY = {
  first: ['Matthäus', 'Karl-Heinz', 'Rüdiger', 'Keegan', 'Cristiano', 'Rubens', 'Lothar', 'Jupp', 'Berti', 'Clinton', 'Michelangelo', 'Xavi', 'Brecht', 'Aílton', 'Kennedy'],
  last: ['Neuberger', 'Castilla', 'Herberger'],
};
const VOW = new Set('aeiouyäöüéèáíóúàìòùâêîôûãõ');

export function lev(a0: string, b0: string): number {
  const a = [...a0.toLowerCase()], b = [...b0.toLowerCase()];
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] !== b[j - 1] ? 1 : 0));
      prev = cur;
    }
  }
  return d[b.length];
}
function stem(s0: string): string {
  const s = [...s0.trim()];
  if (s.length <= 4) return s.slice(0, Math.max(2, s.length - 1)).join('');
  const n = Math.max(3, Math.min(s.length - 2, Math.floor((s.length + 1) / 2)));
  let st = s.slice(0, n);
  while (st.length > 3 && VOW.has(st[st.length - 1].toLowerCase()) && st.length > n - 1) st = st.slice(0, -1);
  return st.join('');
}
function fit(st: string, suf: string): string {
  if (st && suf && VOW.has(st.slice(-1).toLowerCase()) && VOW.has(suf[0].toLowerCase())) st = st.slice(0, -1);
  if (st && suf && st.slice(-1).toLowerCase() === suf[0].toLowerCase()) suf = suf.slice(1);
  return st + suf;
}
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1).toLowerCase() : s);

export interface NameData { corigin: Record<string, string>; origins: Record<string, { first: string[] }> }
const realSur = new Set<string>();
const realFull = new Set<string>();
let data: NameData = { corigin: {}, origins: { eng: { first: ['John'] } } };

/** All real names seen (TM) plus the names already used in the game. */
export function setReal(names: string[], d: NameData, used: string[]): void {
  data = d;
  for (const n of names) {
    const p = n.split(/\s+/);
    if (p.length > 1) realSur.add(p[p.length - 1].toLowerCase());
    realFull.add(n.toLowerCase());
  }
  for (const n of used) realFull.add(n.toLowerCase());
}

export function alias(first: string, last: string, nat: string, pid: string): [string, string] {
  const lang = LANG[nat] ?? 'xx';
  const sufs = SUF[lang];
  const h = H(pid);
  const m = /^((?:(?:de|van|der|den|da|do|dos|di|del|della|von|le|la|el|al|ben|mac|mc|ter|ten)\s+)*)(.+)$/i.exec(last);
  const part = m ? m[1] : '';
  let core = m ? m[2] : last;
  core = lang !== 'es' && lang !== 'pt' ? core.split('-')[0].split(' ')[0] : core.split(' ')[0];
  const banned = realParts(`${first || 'X'} ${last}`).last;
  let cand: string | null = null;
  const st0 = stem(core);
  for (let k = 0; k < sufs.length * 4 && !cand; k++) {
    const suf = sufs[(h + k) % sufs.length];
    const cut = Math.floor(k / sufs.length);
    const st = [...st0].slice(0, Math.max(2, [...st0].length - cut)).join('');
    let c = fit(st, suf);
    c = c[0].toUpperCase() + c.slice(1);
    if (lev(c, core) >= 3 && c.toLowerCase() !== core.toLowerCase() && !realSur.has(c.toLowerCase()) && !DENY.last.includes(c) && surnameOk(c, banned)) cand = c;
  }
  for (let k = 0; !cand && k < 40; k++) { // short or awkward names: other language endings on a short stem
    const all = Object.values(SUF).flat();
    const c = cap(fit([...st0].slice(0, 2).join(''), all[(h + k * 7) % all.length]));
    if (surnameOk(c, banned) && lev(c, core) >= 3 && !realSur.has(c.toLowerCase())) cand = c;
  }
  if (!cand) cand = cap(fit(stem(core), sufs[h % sufs.length]));
  let newLast = (part + cand).trim();
  const org = data.corigin[nat] ?? LANG_ORIGIN[lang] ?? 'eng';
  const pool = (data.origins[org] ?? data.origins.eng).first;
  const f0 = (first || 'A')[0].toUpperCase();
  let same = pool.filter((x) => !DENY.first.includes(x) && x.slice(0, 1).toUpperCase() === f0 && x.toLowerCase() !== (first || '').toLowerCase() && lev(x, first || '') >= 2 && firstOk(x, first || ''));
  if (!same.length) same = pool.filter((x) => !DENY.first.includes(x) && x.toLowerCase() !== (first || '').toLowerCase() && firstOk(x, first || ''));
  const newFirst = same.length ? same[(h >>> 4) % same.length] : first;
  if (realFull.has(`${newFirst} ${newLast}`.toLowerCase())) newLast += lang === 'it' ? 'i' : 'e';
  return [newFirst, newLast];
}
