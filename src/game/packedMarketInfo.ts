// =============================================================================
// Marktdaten des ganzen Spielerpools dicht gepackt (Leistung 12/2026, Speicher):
// `poolMarket` hält Marktdaten für alle ≈ 150 000 Spieler der Welt. Als einzelne Objekte
// (MarketInfo + Estimate + zwei Spannen-Arrays) kostete das ≈ 450 Byte je Zeile, zusammen
// ≈ 45–60 MB, die das Spiel ständig mitschleppte. Hier liegen die Zahlen in einem Float64Array,
// geteilte Objekte (Sternspannen, Empfehlung, Etiketten) als Verweise; `get` baut das Objekt
// erst beim Abfragen – mit genau denselben Werten und derselben Feldreihenfolge wie
// `marketInfoRows` (Float64Array hält jede Zahl unverändert, auch −0 und NaN).
// =============================================================================
import type { MarketInfo } from './marketView';

/** Was Tabellen und Filter brauchen: Abfrage je Spieler-ID (Map oder gepackte Tabelle). */
export interface MarketInfoLookup { get(id: string): MarketInfo | undefined }

/** Zahlen je Zeile: k, est.k, ov, ovLo, ovHi, st, stLo, stHi, est.value, value[0], value[1], wage[0], wage[1], cur. */
const NUM = 14;

export class PackedMarketInfo implements MarketInfoLookup {
  private idx = new Map<string, number>();
  private num: Float64Array;
  private bits: Uint8Array;
  /** je Zeile 4 Verweise: ability, potential, rec, tags */
  private refs: unknown[] = [];
  private n = 0;

  constructor(capacity = 1024) {
    this.num = new Float64Array(Math.max(1, capacity) * NUM);
    this.bits = new Uint8Array(Math.max(1, capacity));
  }

  get size(): number { return this.n; }

  private grow(): void {
    const cap = this.bits.length * 2;
    const num = new Float64Array(cap * NUM); num.set(this.num); this.num = num;
    const bits = new Uint8Array(cap); bits.set(this.bits); this.bits = bits;
  }

  set(id: string, m: MarketInfo): this {
    let i = this.idx.get(id);
    if (i === undefined) {
      if (this.n >= this.bits.length) this.grow();
      i = this.n++;
      this.idx.set(id, i);
    }
    const o = i * NUM, x = this.num, e = m.est;
    x[o] = m.k; x[o + 1] = e.k; x[o + 2] = e.ov; x[o + 3] = e.ovLo; x[o + 4] = e.ovHi;
    x[o + 5] = e.st; x[o + 6] = e.stLo; x[o + 7] = e.stHi; x[o + 8] = e.value;
    x[o + 9] = m.value[0]; x[o + 10] = m.value[1]; x[o + 11] = m.wage[0]; x[o + 12] = m.wage[1]; x[o + 13] = m.cur;
    this.bits[i] = (e.exact ? 1 : 0) | (m.scouted ? 2 : 0);
    const r = i * 4;
    this.refs[r] = m.ability; this.refs[r + 1] = m.potential; this.refs[r + 2] = m.rec; this.refs[r + 3] = m.tags;
    return this;
  }

  has(id: string): boolean { return this.idx.has(id); }

  /** `value[0] + value[1]` ohne Objekt (Sortierung nach Marktwert). */
  valueSum(id: string): number {
    const o = this.idx.get(id)! * NUM;
    return this.num[o + 9] + this.num[o + 10];
  }

  get(id: string): MarketInfo | undefined {
    const i = this.idx.get(id);
    if (i === undefined) return undefined;
    const o = i * NUM, x = this.num, b = this.bits[i], r = i * 4, refs = this.refs;
    return {
      k: x[o],
      est: { k: x[o + 1], ov: x[o + 2], ovLo: x[o + 3], ovHi: x[o + 4], st: x[o + 5], stLo: x[o + 6], stHi: x[o + 7], value: x[o + 8], exact: (b & 1) !== 0 },
      ability: refs[r] as MarketInfo['ability'],
      potential: refs[r + 1] as MarketInfo['potential'],
      value: [x[o + 9], x[o + 10]],
      wage: [x[o + 11], x[o + 12]],
      cur: x[o + 13],
      rec: refs[r + 2] as MarketInfo['rec'],
      tags: refs[r + 3] as MarketInfo['tags'],
      scouted: (b & 2) !== 0,
    };
  }
}
