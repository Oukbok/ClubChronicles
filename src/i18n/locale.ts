// =============================================================================
// Zahlen und Datumsangaben in der gewählten Sprache. Der Code schreibt überall
// `toLocaleString('de-DE')`; ist eine andere Sprache aktiv, leitet dieser Aufsatz
// 'de-DE'/'de' auf das Gebietsschema der Sprache um (Englisch: en-GB „1,234.5“, Französisch: fr-FR …, siehe NUM_LOCALE in index.ts).
// So bleibt der Code unverändert, und Deutsch läuft ohne den Aufsatz.
// =============================================================================
let current: () => string = () => 'de-DE';
let installed = false;

const map = (loc: unknown): unknown => {
  if (loc === 'de-DE' || loc === 'de') return current();
  if (Array.isArray(loc) && (loc[0] === 'de-DE' || loc[0] === 'de')) return [current(), ...loc.slice(1)];
  return loc;
};

export function installLocalePatch(get: () => string): void {
  current = get;
  if (installed) return;
  installed = true;
  const num = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function (this: number, loc?: unknown, opts?: Intl.NumberFormatOptions) {
    return num.call(this, map(loc) as string, opts);
  } as typeof num;
  const dp = Date.prototype;
  for (const k of ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString'] as const) {
    const f = dp[k];
    dp[k] = function (this: Date, loc?: unknown, opts?: Intl.DateTimeFormatOptions) {
      return f.call(this, map(loc) as string, opts);
    } as typeof f;
  }
  const NF = Intl.NumberFormat;
  const PatchedNF = function (this: unknown, loc?: unknown, opts?: Intl.NumberFormatOptions) {
    return new NF(map(loc) as string, opts);
  } as unknown as typeof Intl.NumberFormat;
  Object.defineProperty(PatchedNF, 'prototype', { value: NF.prototype });
  PatchedNF.supportedLocalesOf = NF.supportedLocalesOf;
  Intl.NumberFormat = PatchedNF;
}
