// Zeichnungen für Runde 2 der Mockups „Tribünenauswahl“ (Wunsch Pascal 15.12.2026: Kurven rund).
// Grundriss A „Ring“, B „Ring mit Rängen“, C „Oval“; Querschnitt Q1 „Stufen“, Q2 „Sitze und Fachwerk“, Q3 „Maßzeichnung“.

const P2 = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Gemeinsame Beschriftung einer Tribüne: Name + Plätze + Änderung. */
function label(x, y, s, on, rot = 0) {
  const g = rot ? `transform="translate(${x} ${y}) rotate(${rot})"` : `transform="translate(${x} ${y})"`;
  const d = s.d ? ` · <tspan class="dd ${on ? 'on' : ''}">${s.d}</tspan>` : '';
  return `<g ${g}><text y="-3" text-anchor="middle" class="n ${on ? 'on' : ''}">${s.name}</text><text y="14" text-anchor="middle" class="s ${on ? 'on' : ''}">${s.places}${d}</text></g>`;
}
const cls = (k, on, hov) => `st ${on.includes(k) ? 'on' : ''} ${hov.includes(k) ? 'hov' : ''}`;
const pitch = (x, y, w, h) => `<rect class="pitch" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>
  <path class="pl" d="M${x + w / 2} ${y} V${y + h}"/><circle class="pl" cx="${x + w / 2}" cy="${y + h / 2}" r="${h * 0.15}"/>
  <path class="pl" d="M${x} ${y + h * 0.3} h${w * 0.11} v${h * 0.4} h${-w * 0.11} M${x + w} ${y + h * 0.3} h${-w * 0.11} v${h * 0.4} h${w * 0.11}"/>`;

/** Ring mit runden Kurven: Seiten gerade, Ecken als Viertelkreis-Bögen. */
function ringPaths({ x0, y0, x1, y1, t, R }) {
  const ri = R - t;
  const c = { tl: [x0 + R, y0 + R], tr: [x1 - R, y0 + R], br: [x1 - R, y1 - R], bl: [x0 + R, y1 - R] };
  const arc = (cx, cy, r, a0, a1) => { const p = (a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)]; const [sx, sy] = p(a0), [ex, ey] = p(a1); return { s: P2(sx, sy), e: P2(ex, ey), r }; };
  const corner = ([cx, cy], a0) => {
    const a1 = a0 + Math.PI / 2, o = arc(cx, cy, R, a0, a1), i = arc(cx, cy, ri, a1, a0);
    return `M${o.s} A${R} ${R} 0 0 1 ${o.e} L${i.s} A${ri} ${ri} 0 0 0 ${i.e} Z`;
  };
  const PI = Math.PI;
  return {
    opposite: `M${x0 + R} ${y0} H${x1 - R} V${y0 + t} H${x0 + R} Z`,
    main: `M${x0 + R} ${y1 - t} H${x1 - R} V${y1} H${x0 + R} Z`,
    north: `M${x0} ${y0 + R} H${x0 + t} V${y1 - R} H${x0} Z`,
    south: `M${x1 - t} ${y0 + R} H${x1} V${y1 - R} H${x1 - t} Z`,
    corners: [corner(c.tl, PI), corner(c.tr, -PI / 2), corner(c.br, 0), corner(c.bl, PI / 2)],
    mid: (k) => {
      const m = (R + ri) / 2, q = Math.SQRT1_2 * m;
      return { tl: [c.tl[0] - q, c.tl[1] - q], tr: [c.tr[0] + q, c.tr[1] - q], br: [c.br[0] + q, c.br[1] + q], bl: [c.bl[0] - q, c.bl[1] + q] }[k];
    },
    inner: { x: x0 + t, y: y0 + t, w: x1 - x0 - 2 * t, h: y1 - y0 - 2 * t },
  };
}

/** A · Ring: Namen in den Tribünen, Kurven als runde Bögen. */
export function planRing(S, on, hov = []) {
  const g = ringPaths({ x0: 14, y0: 14, x1: 406, y1: 306, t: 62, R: 84 });
  const curve = g.corners.map((d) => `<path class="${cls('corners', on, hov)}" d="${d}"/>`).join('');
  const kl = ['tl', 'tr', 'br', 'bl'].map((k) => { const [x, y] = g.mid(k); return `<text x="${x}" y="${y + 4}" text-anchor="middle" class="s ${on.includes('corners') ? 'on' : ''}">Kurve</text>`; }).join('');
  const i = g.inner;
  return `<svg viewBox="0 0 420 320" class="mk-pl">${curve}
  <path class="${cls('opposite', on, hov)}" d="${g.opposite}"/><path class="${cls('main', on, hov)}" d="${g.main}"/>
  <path class="${cls('north', on, hov)}" d="${g.north}"/><path class="${cls('south', on, hov)}" d="${g.south}"/>
  ${pitch(i.x + 12, i.y + 12, i.w - 24, i.h - 24)}
  ${label(210, 46, S.opposite, on.includes('opposite'))}${label(210, 278, S.main, on.includes('main'))}
  ${label(46, 160, S.north, on.includes('north'), -90)}${label(374, 160, S.south, on.includes('south'), 90)}${kl}</svg>`;
}

/** B · Ring mit Rängen: jede Tribüne zeigt ihre Ränge als Streifen, Namen außen um das Stadion. */
export function planTiers(S, on, hov = []) {
  const box = { x0: 74, y0: 54, x1: 406, y1: 300 };
  const g = ringPaths({ ...box, t: 56, R: 76 });
  const m = 26, rr = 76 - m, X0 = box.x0 + m, Y0 = box.y0 + m, X1 = box.x1 - m, Y1 = box.y1 - m;
  const mid = `M${X0 + rr} ${Y0} H${X1 - rr} A${rr} ${rr} 0 0 1 ${X1} ${Y0 + rr} V${Y1 - rr} A${rr} ${rr} 0 0 1 ${X1 - rr} ${Y1} H${X0 + rr} A${rr} ${rr} 0 0 1 ${X0} ${Y1 - rr} V${Y0 + rr} A${rr} ${rr} 0 0 1 ${X0 + rr} ${Y0} Z`;
  const parts = (k, d) => `<path class="${cls(k, on, hov)}" d="${d}"/>`;
  const curve = g.corners.map((d) => parts('corners', d)).join('');
  const lines = `<path class="tierline" d="${mid}"/>`;
  const i = g.inner;
  const out = (x, y, s, k, anchor = 'middle', rot = 0) => {
    const o = on.includes(k), d = s.d ? ` <tspan class="dd">${s.d}</tspan>` : '';
    const tr = rot ? `transform="translate(${x} ${y}) rotate(${rot})"` : `transform="translate(${x} ${y})"`;
    return `<g ${tr}><text text-anchor="${anchor}" class="n ${o ? 'hlt' : ''}">${s.name}</text><text y="15" text-anchor="${anchor}" class="s">${s.places}${d}</text></g>`;
  };
  const kl = [[1, 1, -1, -1], [3, 1, 1, -1], [3, 3, 1, 1], [1, 3, -1, 1]].map(([ix, iy, sx, sy]) => { const cx = ix === 1 ? box.x0 + 76 : box.x1 - 76, cy = iy === 1 ? box.y0 + 76 : box.y1 - 76, r = 76 - 9; return `<text x="${cx + sx * r * 0.7071}" y="${cy + sy * r * 0.7071 + 4}" text-anchor="middle" class="s ${on.includes('corners') ? 'on' : ''}">Kurve</text>`; }).join('');
  return `<svg viewBox="0 0 480 344" class="mk-pl">${curve}
  ${parts('opposite', g.opposite)}${parts('main', g.main)}${parts('north', g.north)}${parts('south', g.south)}${lines}
  ${pitch(i.x + 10, i.y + 10, i.w - 20, i.h - 20)}${kl}
  ${out(240, 24, S.opposite, 'opposite')}${out(240, 322, S.main, 'main')}
  ${out(38, 177, S.north, 'north', 'middle', -90)}${out(442, 177, S.south, 'south', 'middle', 90)}</svg>`;
}

/** C · Oval: Schüssel als Ellipse, acht Teile (vier Tribünen, vier Kurven). */
export function planOval(S, on, hov = []) {
  const cx = 210, cy = 165, RX = 200, RY = 152, rx = 128, ry = 84;
  const pt = (a, X, Y) => [cx + X * Math.cos(a), cy + Y * Math.sin(a)];
  const deg = (d) => (d * Math.PI) / 180;
  const sector = (a0, a1) => {
    const [o0x, o0y] = pt(deg(a0), RX, RY), [o1x, o1y] = pt(deg(a1), RX, RY), [i1x, i1y] = pt(deg(a1), rx, ry), [i0x, i0y] = pt(deg(a0), rx, ry);
    const big = a1 - a0 > 180 ? 1 : 0;
    return `M${P2(o0x, o0y)} A${RX} ${RY} 0 ${big} 1 ${P2(o1x, o1y)} L${P2(i1x, i1y)} A${rx} ${ry} 0 ${big} 0 ${P2(i0x, i0y)} Z`;
  };
  // Winkel: 0° = rechts (Süd), 90° = unten (Haupttribüne)
  const W = { south: [-28, 28], main: [62, 118], north: [152, 208], opposite: [242, 298] };
  const C = [[28, 62], [118, 152], [208, 242], [298, 332]];
  const p = (k, a) => `<path class="${cls(k, on, hov)}" d="${sector(a[0], a[1])}"/>`;
  const mid = (a, f = 0.5) => pt(deg((a[0] + a[1]) / 2), rx + (RX - rx) * f, ry + (RY - ry) * f);
  const kl = C.map((a) => { const [x, y] = mid(a); return `<text x="${x}" y="${y + 4}" text-anchor="middle" class="s ${on.includes('corners') ? 'on' : ''}">Kurve</text>`; }).join('');
  const [mx, my] = mid(W.main), [ox, oy] = mid(W.opposite), [nx, ny] = mid(W.north), [sx, sy] = mid(W.south);
  return `<svg viewBox="0 0 420 330" class="mk-pl">${C.map((a) => p('corners', a)).join('')}
  ${p('south', W.south)}${p('main', W.main)}${p('north', W.north)}${p('opposite', W.opposite)}
  ${pitch(cx - 92, cy - 52, 184, 104)}${kl}
  ${label(ox, oy + 2, S.opposite, on.includes('opposite'))}${label(mx, my + 2, S.main, on.includes('main'))}
  ${label(nx, ny, S.north, on.includes('north'), -90)}${label(sx, sy, S.south, on.includes('south'), 90)}</svg>`;
}

// ---------------- Querschnitte ----------------
const T = [{ name: 'Unterrang', seat: 'Stehplätze', rows: 30, steh: true }, { name: 'Oberrang', seat: 'Schalensitze', rows: 26 }];

/** Q1 · Stufen: Ränge als Treppen, Dach als Kragarm mit Stütze, Logen als Fenster. */
export function secSteps(pick = 1) {
  const base = 196, x0 = 70;
  const tiers = [{ x: x0, y: base, w: 170, h: 62, n: 10 }, { x: 262, y: base - 82, w: 150, h: 64, n: 9 }];
  const stairs = (t) => { let d = `M${t.x} ${t.y}`; const sw = t.w / t.n, sh = t.h / t.n; for (let i = 0; i < t.n; i++) d += ` h${sw.toFixed(1)} v${(-sh).toFixed(1)}`; return `${d} V${t.y} Z`; };
  const back = 418;
  return `<svg viewBox="0 0 480 252" class="mk-sec">
  <path class="ground" d="M10 ${base} H${back}"/><text x="12" y="${base + 16}" class="s">Spielfeld</text>
  <path class="struct" d="M240 ${base} V${base - 82} H${back} M${back} ${base} V${base - 168}"/>
  ${tiers.map((t, i) => `<path class="tier ${pick === i ? 'on' : ''}" d="${stairs(t)}"/>`).join('')}
  <g class="loge">${[0, 1, 2, 3].map((j) => `<rect x="${250 + j * 22}" y="${base - 74}" width="16" height="12" rx="1.5"/>`).join('')}</g>
  <text x="250" y="${base - 50}" class="s">Logen 16</text>
  <path class="roof" d="M120 ${base - 178} L${back + 6} ${base - 168}"/>
  <text x="124" y="${base - 186}" class="s">Volles Dach</text>
  ${tiers.map((t, i) => `<text x="${t.x + t.w / 2}" y="${base + 34}" text-anchor="middle" class="cap ${pick === i ? 'on' : ''}">${T[i].name.toUpperCase()}</text><text x="${t.x + t.w / 2}" y="${base + 50}" text-anchor="middle" class="s">${T[i].seat} · ${T[i].rows} Reihen</text>`).join('')}
</svg>`;
}

/** Q2 · Sitze und Fachwerk: Stufen mit Sitz- bzw. Stehzeichen, Dach als Fachwerkträger. */
export function secSeats(pick = 1) {
  const base = 196, x0 = 70, back = 418;
  const tiers = [{ x: x0, y: base, w: 170, h: 62, n: 10, steh: true }, { x: 262, y: base - 82, w: 150, h: 64, n: 9 }];
  const parts = (t, i) => {
    const sw = t.w / t.n, sh = t.h / t.n; let d = `M${t.x} ${t.y}`; let marks = '';
    for (let s = 0; s < t.n; s++) {
      d += ` h${sw.toFixed(1)} v${(-sh).toFixed(1)}`;
      const px = t.x + s * sw, py = t.y - s * sh;
      marks += t.steh ? (s % 3 === 1 ? `<path d="M${(px + sw * 0.5).toFixed(1)} ${py.toFixed(1)} v-9 m-4 0 h8"/>` : '')
        : `<path d="M${(px + sw * 0.25).toFixed(1)} ${(py - 1).toFixed(1)} h${(sw * 0.45).toFixed(1)} v-7"/>`;
    }
    return `<path class="tier ${pick === i ? 'on' : ''}" d="${d} V${t.y} Z"/><g class="mark ${pick === i ? 'on' : ''}">${marks}</g>`;
  };
  const truss = (() => { const x0r = 110, x1r = back + 6, yT = (x) => base - 182 + (x - x0r) * 0.03, yB = (x) => yT(x) + 15; let d = `M${x0r + 24} ${yT(x0r + 24)} L${x1r} ${yT(x1r)} M${x0r + 24} ${yB(x0r + 24)} L${x1r} ${yB(x1r)}`; let up = true; for (let x = x0r + 24; x < x1r - 1; x += 28) { const n = Math.min(x1r, x + 28); d += up ? ` M${x} ${yB(x)} L${n} ${yT(n)}` : ` M${x} ${yT(x)} L${n} ${yB(n)}`; up = !up; } return d; })();
  return `<svg viewBox="0 0 480 252" class="mk-sec">
  <path class="ground" d="M10 ${base} H${back}"/><text x="12" y="${base + 16}" class="s">Spielfeld</text>
  <path class="struct" d="M240 ${base} V${base - 82} H${back} M${back} ${base} V${base - 157}"/>
  ${tiers.map(parts).join('')}
  <g class="loge">${[0, 1, 2, 3].map((j) => `<rect x="${250 + j * 22}" y="${base - 74}" width="16" height="12" rx="1.5"/>`).join('')}</g><text x="250" y="${base - 50}" class="s">Logen 16</text>
  <path class="truss" d="${truss}"/><text x="134" y="${base - 186}" class="s">Volles Dach · Fachwerk</text>
  ${tiers.map((t, i) => `<text x="${t.x + t.w / 2}" y="${base + 34}" text-anchor="middle" class="cap ${pick === i ? 'on' : ''}">${T[i].name.toUpperCase()}</text><text x="${t.x + t.w / 2}" y="${base + 50}" text-anchor="middle" class="s">${T[i].seat}</text>`).join('')}
</svg>`;
}

/** Q3 · Maßzeichnung: gefüllte Ränge mit Beschriftung darin, Maßlinien für Höhe und Tiefe. */
export function secPlan(pick = 1) {
  const base = 196, x0 = 70, back = 412;
  const t0 = `${x0},${base} 240,${base - 64} 240,${base}`, t1 = `262,${base - 84} ${back},${base - 150} ${back},${base - 84}`;
  return `<svg viewBox="0 0 480 252" class="mk-sec">
  <path class="ground" d="M10 ${base} H${back}"/><text x="12" y="${base + 16}" class="s">Spielfeld</text>
  <rect class="struct" x="240" y="${base - 84}" width="${back - 240}" height="84"/>
  <polygon class="tier ${pick === 0 ? 'on' : ''}" points="${t0}"/><polygon class="tier ${pick === 1 ? 'on' : ''}" points="${t1}"/>
  <text x="232" y="${base - 22}" text-anchor="end" class="cap ${pick === 0 ? 'on' : ''}">UNTERRANG</text><text x="232" y="${base - 8}" text-anchor="end" class="s in">30 Reihen</text>
  <text x="404" y="${base - 108}" text-anchor="end" class="cap ${pick === 1 ? 'on' : ''}">OBERRANG</text><text x="404" y="${base - 94}" text-anchor="end" class="s in">26 Reihen</text>
  <g class="loge">${[0, 1, 2, 3, 4, 5].map((j) => `<rect x="${256 + j * 24}" y="${base - 66}" width="18" height="13" rx="1.5"/>`).join('')}</g><text x="256" y="${base - 38}" class="s">Logenreihe · 16 Logen</text>
  <path class="roof" d="M110 ${base - 176} L${back + 4} ${base - 168} V${base}"/><text x="112" y="${base - 182}" class="s">Volles Dach</text>
  <g class="dim"><path d="M${back + 26} ${base} V${base - 168} M${back + 20} ${base} h12 M${back + 20} ${base - 168} h12"/><text x="${back + 32}" y="${base - 80}" class="s" transform="rotate(90 ${back + 32} ${base - 80})" text-anchor="middle">31 m hoch</text>
  <path d="M${x0} ${base + 26} H${back} M${x0} ${base + 20} v12 M${back} ${base + 20} v12"/><text x="${(x0 + back) / 2}" y="${base + 44}" class="s" text-anchor="middle">48 m tief · Stehplätze unten, Schalensitze oben</text></g>
</svg>`;
}

export const ART_CSS = `
.mk-plan, .mk-secbox { display: flex; flex-direction: column; gap: 8px; padding: 12px 12px 10px; border: 1px solid var(--border-soft); border-radius: var(--r-l); background: var(--elevated); }
.mk-plan svg, .mk-secbox svg { width: 100%; display: block; }
.mk-pl .st { fill: var(--text); fill-opacity: .05; stroke: var(--border); stroke-width: 1.5; stroke-linejoin: round; }
.mk-pl .st.on { fill: var(--hl); fill-opacity: .45; stroke: var(--hl-fg); stroke-width: 2.4; filter: drop-shadow(0 0 7px var(--hl)); }
.mk-pl .st.hov { fill-opacity: .11; stroke: var(--text-3); stroke-dasharray: 5 4; }
.mk-pl text, .mk-sec text { font-family: var(--font-ui); fill: var(--text-2); stroke: none; }
.mk-pl text.n { font-weight: 700; fill: var(--text); font-size: 14px; } .mk-pl text.s, .mk-sec text.s { font-size: 12px; }
.mk-pl text.on { fill: #fff; } .mk-pl text.hlt { fill: var(--hl-fg); }
.mk-pl .dd { fill: var(--pos); font-weight: 700; } .mk-pl .dd.on { fill: #c9f2d4; }
.mk-pl .pitch { fill: var(--pos); fill-opacity: .15; stroke: var(--text-4); stroke-width: 1.2; }
.mk-pl .pl { fill: none; stroke: var(--text-4); stroke-width: 1; }
.mk-pl .tierline { fill: none; stroke: var(--text-3); stroke-width: 1; stroke-dasharray: 3 3; opacity: .8; }
.mk-sec { color: var(--navy-fg); }
.mk-sec .ground { stroke: currentColor; stroke-width: 2; opacity: .45; fill: none; }
.mk-sec .struct { fill: none; stroke: currentColor; stroke-width: 1.2; opacity: .45; }
.mk-sec .tier { fill: currentColor; fill-opacity: .1; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; cursor: pointer; }
.mk-sec .tier.on { fill: var(--hl); fill-opacity: .4; stroke: var(--hl-fg); }
.mk-sec .mark path { fill: none; stroke: currentColor; stroke-width: 1.3; opacity: .7; } .mk-sec .mark.on path { stroke: var(--hl-fg); opacity: 1; }
.mk-sec .loge rect { fill: none; stroke: currentColor; stroke-width: 1.2; }
.mk-sec .roof { fill: none; stroke: currentColor; stroke-width: 2.8; stroke-linecap: round; }
.mk-sec .truss { fill: none; stroke: currentColor; stroke-width: 1.4; }
.mk-sec .dim path { fill: none; stroke: var(--text-3); stroke-width: 1; }
.mk-sec text.cap { font-size: 11.5px; font-weight: 700; letter-spacing: .06em; fill: var(--text-2); } .mk-sec text.cap.on { fill: var(--hl-fg); }
.mk-sec text.s.in { fill: var(--text-3); }
`;
