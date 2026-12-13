// Rule (Wish Pascal 12.12.2026): an invented name must never contain the real name in full, not even with
// another ending or prefix ("Boateng" → "Boatengsen" is forbidden). Compared without accents and case:
//   - every part of the real surname (3+ letters, no particles like "de", "van") must not occur in the invented surname,
//   - the real first name (3+ letters) must not occur in the invented first name,
//   - single-name players (e.g. Brazilian nicknames): the name must occur in neither part.
// Used by the name generators (scripts/squads/historic/names.ts, fix-real-in-fake.ts) and by tests/real-in-fake-test.ts.

const PARTICLES = new Set(['de', 'van', 'der', 'den', 'da', 'do', 'dos', 'das', 'di', 'del', 'della', 'von', 'le', 'la', 'el', 'al', 'ben', 'mac', 'mc', 'ter', 'ten', 'du', 'des', 'y', 'e', 'dei', 'zu', 'bin', 'ibn', 'abu']);

/** Lower case, accents and every non-letter removed (ß → ss, ø → o …). */
export function norm(s: string): string {
  const t = s.replace(/ß/g, 'ss').replace(/[øØ]/g, 'o').replace(/[æÆ]/g, 'ae').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ı/g, 'i');
  return t.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
}

const parts = (s: string): string[] => s.split(/[\s-]+/).filter((p) => p && !PARTICLES.has(p.toLowerCase())).map(norm).filter((p) => p.length >= 3);

/** Real name ("First Last", Wikipedia titles with "(footballer …)" allowed) → normalized first name and surname parts. */
export function realParts(real: string): { first: string; last: string[]; mono: boolean } {
  const w = real.replace(/\s*\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  if (w.length <= 1) return { first: '', last: parts(w[0] ?? ''), mono: true };
  const f = norm(w[0]);
  return { first: f.length >= 3 ? f : '', last: parts(w.slice(1).join(' ')), mono: false };
}

/** Why the invented name is too close to the real one (empty = fine). */
export function realInFake(real: string, fakeFirst: string, fakeLast: string): string[] {
  const r = realParts(real);
  const fl = norm(fakeLast), ff = norm(fakeFirst);
  const out: string[] = [];
  for (const p of r.last) if (fl.includes(p) || (r.mono && ff.includes(p))) out.push(p);
  if (r.first && ff.includes(r.first)) out.push(r.first);
  return out;
}

/** Surname candidate allowed for these real surname parts? */
export const surnameOk = (cand: string, realLastParts: string[]): boolean => { const c = norm(cand); return realLastParts.every((p) => !c.includes(p)); };
/** First-name candidate allowed for this real first name? */
export const firstOk = (cand: string, realFirst: string): boolean => { const f = norm(realFirst); return f.length < 3 || !norm(cand).includes(f); };
