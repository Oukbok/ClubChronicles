// =============================================================================
// GRUNDRISS ZUM ANKLICKEN im Planer, Schritt „Tribünen“ (Wahl Pascal 15.12.2026,
// Mockup 01 mit runden Kurven): das Stadion von oben als Ring, Haupttribüne unten
// (Kamera-Seite), Nordtribüne links, die vier Kurven als Viertelkreise wie im
// Modell. Jede Tribüne zeigt Plätze und Änderung zum heutigen Stadion; gewählte
// leuchten lila. Klick/Strg/Shift wie im Dateimanager (standSelect.ts), darüber
// „Ganzes Stadion auswählen“ und „Auswahl aufheben“. Feste Höhe, nichts verschiebt
// sich. CSS: styles/28-plan-tiles.css (.pln-pick).
// =============================================================================
import { useLayoutEffect, useRef, type MouseEvent } from 'react';
import { STAND_KEYS, STAND_LABEL, type StandKey } from '../../../engine/stadiumStands';
import { howOf, type PickHow } from './standSelect';

export interface StandInfo { cap: number; diff: number; built: boolean }
const n0 = (v: number) => Math.round(v).toLocaleString('de-DE');

// Ring: außen 14…406 × 14…306, Tribünentiefe T, Kurvenradius R (Mittelpunkt je Ecke)
const X0 = 14, Y0 = 14, X1 = 406, Y1 = 306, T = 62, R = 84, RI = R - T;
const C = { nw: [X0 + R, Y1 - R], ne: [X0 + R, Y0 + R], se: [X1 - R, Y0 + R], sw: [X1 - R, Y1 - R] } as const;
const pt = (cx: number, cy: number, r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
const quarter = ([cx, cy]: readonly [number, number], a0: number) => {
  const a1 = a0 + Math.PI / 2;
  return `M${pt(cx, cy, R, a0)} A${R} ${R} 0 0 1 ${pt(cx, cy, R, a1)} L${pt(cx, cy, RI, a1)} A${RI} ${RI} 0 0 0 ${pt(cx, cy, RI, a0)} Z`;
};
const PI = Math.PI;
/** Kurven mit ihrem Platz im Ring (standSelect.RING): Nordwest 1, Nordost 3, Südost 5, Südwest 7. */
const CURVES: { pos: number; d: string; at: [number, number] }[] = [
  { pos: 1, d: quarter(C.nw, PI / 2), at: [C.nw[0] - 0.7071 * (R + RI) / 2, C.nw[1] + 0.7071 * (R + RI) / 2] },
  { pos: 3, d: quarter(C.ne, PI), at: [C.ne[0] - 0.7071 * (R + RI) / 2, C.ne[1] - 0.7071 * (R + RI) / 2] },
  { pos: 5, d: quarter(C.se, -PI / 2), at: [C.se[0] + 0.7071 * (R + RI) / 2, C.se[1] - 0.7071 * (R + RI) / 2] },
  { pos: 7, d: quarter(C.sw, 0), at: [C.sw[0] + 0.7071 * (R + RI) / 2, C.sw[1] + 0.7071 * (R + RI) / 2] },
];
const SIDES: { k: StandKey; pos: number; d: string; at: [number, number]; rot: number }[] = [
  { k: 'main', pos: 0, d: `M${X0 + R} ${Y1 - T} H${X1 - R} V${Y1} H${X0 + R} Z`, at: [210, 278], rot: 0 },
  { k: 'north', pos: 2, d: `M${X0} ${Y0 + R} H${X0 + T} V${Y1 - R} H${X0} Z`, at: [46, 160], rot: -90 },
  { k: 'opposite', pos: 4, d: `M${X0 + R} ${Y0} H${X1 - R} V${Y0 + T} H${X0 + R} Z`, at: [210, 46], rot: 0 },
  { k: 'south', pos: 6, d: `M${X1 - T} ${Y0 + R} H${X1} V${Y1 - R} H${X1 - T} Z`, at: [374, 160], rot: 90 },
];
/** Innenkante je Platz im Ring (für die Fan-Markierung: Fankurve/Gästeblock als Band zum Spielfeld hin). */
const arcIn = ([cx, cy]: readonly [number, number], a0: number) => `M${pt(cx, cy, RI + 4, a0)} A${RI + 4} ${RI + 4} 0 0 1 ${pt(cx, cy, RI + 4, a0 + PI / 2)}`;
const INNER: string[] = [
  `M${X0 + R} ${Y1 - T + 4} H${X1 - R}`, arcIn(C.nw, PI / 2), `M${X0 + T - 4} ${Y1 - R} V${Y0 + R}`, arcIn(C.ne, PI),
  `M${X0 + R} ${Y0 + T - 4} H${X1 - R}`, arcIn(C.se, -PI / 2), `M${X1 - T + 4} ${Y0 + R} V${Y1 - R}`, arcIn(C.sw, 0),
];
export type FanMark = 'home' | 'away' | null;
/** Größte Textbreite je Feld (SVG-Einheiten): lange Seiten, kurze Seiten (gedreht, Länge R…R), Kurven. */
const FIT_LONG = X1 - X0 - 2 * R - 16, FIT_SHORT = Y1 - Y0 - 2 * R - 14, FIT_CURVE = T - 10;

/** Text, der länger als data-fit ist, auf die Breite stauchen (Wunsch Pascal 17.12.2026: Text bleibt im Feld).
 *  Läuft nach jedem Rendern und nach der DOM-Übersetzung (MutationObserver), weil andere Sprachen länger sind. */
function fitTexts(svg: SVGSVGElement) {
  svg.querySelectorAll<SVGTextElement>('text[data-fit]').forEach((t) => {
    const max = Number(t.dataset.fit);
    t.removeAttribute('textLength'); t.removeAttribute('lengthAdjust');
    if (t.getComputedTextLength() > max) { t.setAttribute('textLength', String(max)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
  });
}
function useFitTexts() {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => { if (ref.current) fitTexts(ref.current); });
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg || typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(() => fitTexts(svg));
    mo.observe(svg, { subtree: true, childList: true, characterData: true });
    return () => mo.disconnect();
  }, []);
  return ref;
}

const PX = X0 + T + 12, PY = Y0 + T + 12, PW = X1 - X0 - 2 * T - 24, PH = Y1 - Y0 - 2 * T - 24;

export function StandPicker({ sel, info, isNew, fans, curveName, onPick, onAll, onClear }: {
  sel: StandKey[]; info: Record<StandKey, StandInfo>; isNew: boolean;
  /** Fankurve/Gästeblock je Platz im Ring (Reihenfolge wie StandId: haupt, ecke1, tor1 …), Wunsch Pascal 15.12.2026. */
  fans?: FanMark[]; curveName?: string;
  onPick: (k: StandKey, how: PickHow, pos: number) => void; onAll: () => void; onClear: () => void;
}) {
  const svgRef = useFitTexts();
  const all = STAND_KEYS.every((k) => sel.includes(k));
  const click = (k: StandKey, pos: number) => (e: MouseEvent) => { e.preventDefault(); onPick(k, howOf(e), pos); };
  // Strg-/Shift-Klick soll keinen Text markieren
  const noSelect = (e: MouseEvent) => { if (e.shiftKey || e.ctrlKey || e.metaKey) e.preventDefault(); };
  const diff = (k: StandKey, on: boolean, sep: string) => {
    const d = info[k].diff;
    if (isNew || !d) return null;
    return <tspan className={`spk-d ${d > 0 ? 'pos' : 'neg'} ${on ? 'on' : ''}`}>{`${sep}${d > 0 ? '+' : '−'}${n0(Math.abs(d))}`}</tspan>;
  };
  const cOn = sel.includes('corners');
  return (
    <section className="pln-pick" data-sec="pick">
      <div className="pln-pick-btns">
        <button type="button" className={`b3 ${all ? 'on' : ''}`} onClick={onAll}>Ganzes Stadion auswählen</button>
        <button type="button" className="b3" disabled={!sel.length} onClick={onClear}>Auswahl aufheben</button>
      </div>
      <div className="pln-pick-keys">
        <span><kbd>Klick</kbd>nur diese</span><span><kbd>Strg</kbd>einzeln dazu / weg</span><span><kbd>Shift</kbd>alle bis hierher</span>
      </div>
      <div className="pln-pick-map">
        <div className="pln-pick-cap"><span>Tribünen wählen</span>
          {fans?.some(Boolean) && <span className="spk-fans">
            {fans.includes('home') && <span><i className="spf-sw home" />{curveName ?? 'Fankurve'}</span>}
            {fans.includes('away') && <span><i className="spf-sw away" />Gästeblock</span>}
          </span>}
          <em>{all ? 'Ganzes Stadion' : sel.length ? `${sel.length} gewählt` : 'nichts gewählt'}</em></div>
        <svg ref={svgRef} viewBox="0 0 420 320" role="group" aria-label="Grundriss des Stadions" onMouseDown={noSelect}>
          {CURVES.map((c) => (
            <path key={c.pos} className={`spk-st ${cOn ? 'on' : ''} ${info.corners.built ? '' : 'open'}`} d={c.d} data-stand="corners" data-pos={c.pos} onClick={click('corners', c.pos)}>
              <title>{`${STAND_LABEL.corners}: ${info.corners.built ? `${n0(info.corners.cap)} Plätze` : 'offen'}`}</title>
            </path>
          ))}
          {SIDES.map((s) => <path key={s.k} className={`spk-st ${sel.includes(s.k) ? 'on' : ''} ${info[s.k].built ? '' : 'open'}`} d={s.d} data-stand={s.k} data-pos={s.pos} onClick={click(s.k, s.pos)} />)}
          {fans?.map((f, i) => f && <path key={`f${i}`} className={`spk-fan ${f}`} d={INNER[i]}><title>{f === 'home' ? curveName ?? 'Fankurve' : 'Gästeblock'}</title></path>)}
          <rect className="spk-pitch" x={PX} y={PY} width={PW} height={PH} rx="3" />
          <path className="spk-line" d={`M${PX + PW / 2} ${PY} V${PY + PH} M${PX} ${PY + PH * 0.3} h${PW * 0.11} v${PH * 0.4} h${-PW * 0.11} M${PX + PW} ${PY + PH * 0.3} h${-PW * 0.11} v${PH * 0.4} h${PW * 0.11}`} />
          <circle className="spk-line" cx={PX + PW / 2} cy={PY + PH / 2} r={PH * 0.15} />
          {SIDES.map((s) => {
            const on = sel.includes(s.k), i = info[s.k];
            const cap = i.built ? `${n0(i.cap)} Plätze` : 'nicht gebaut';
            const g = (kids: JSX.Element) => <g key={s.k} className={`spk-lab ${on ? 'on' : ''}`} transform={`translate(${s.at[0]} ${s.at[1]})${s.rot ? ` rotate(${s.rot})` : ''}`}>{kids}</g>;
            if (!s.rot) return g(<>
              <text y="-3" className="spk-n" data-fit={FIT_LONG}>{STAND_LABEL[s.k]}</text>
              <text y="14" className="spk-s" data-fit={FIT_LONG}><tspan>{cap}</tspan>{diff(s.k, on, ' · ')}</text>
            </>);
            // Kurze Seiten (gedreht): Plätze und Änderung je eigene Zeile, sonst ragt der Text über die Kurven
            const d = diff(s.k, on, '');
            return g(<>
              <text y={d ? -10 : -3} className="spk-n" data-fit={FIT_SHORT}>{STAND_LABEL[s.k]}</text>
              <text y={d ? 6 : 14} className="spk-s" data-fit={FIT_SHORT}>{cap}</text>
              {d && <text y="21" className="spk-s" data-fit={FIT_SHORT}>{d}</text>}
            </>);
          })}
          {CURVES.map((c) => <text key={c.pos} className={`spk-k ${cOn ? 'on' : ''}`} x={c.at[0]} y={c.at[1] + 4} data-fit={FIT_CURVE}>Kurve</text>)}
        </svg>
      </div>
    </section>
  );
}
