// Prüfung „nichts überlappt“ (Regel Pascal 14.12.2026: das UI darf sich nicht überlappen).
// `overlapIssues(page, roots)` sucht in den sichtbaren Bereichen `roots` (CSS-Auswahl, z. B. '.spl.pln, .sv-bar'):
//   overlap  – zwei Texte/Knöpfe/Felder liegen übereinander (nach Abzug dessen, was ein Rahmen ohnehin abschneidet)
//   clipped  – ein Text/Knopf wird von einem Rahmen ohne Bildlauf teilweise abgeschnitten
//   boxes    – zwei der Bereiche selbst liegen übereinander
// Was ein Bildlauf-Bereich halb verdeckt, zählt nicht (man scrollt dorthin); `scrollCut` zählt es trotzdem mit.
/** Gibt eine Liste von Meldungen zurück (leer = sauber). */
export async function overlapIssues(page, roots, { scrollCut = false, min = 3 } = {}) {
  return page.evaluate(({ roots, scrollCut, min }) => {
    const out = [];
    const rootEls = [...document.querySelectorAll(roots)].filter((e) => e.getClientRects().length);
    const name = (e) => {
      const t = (e.getAttribute('aria-label') || e.value || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      return `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/)[0] : ''} „${t}“`;
    };
    const visible = (e) => {
      const cs = getComputedStyle(e);
      return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
    };
    const inter = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
    const area = (a) => Math.max(0, a.r - a.l) * Math.max(0, a.b - a.t);
    const R = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
    const leaves = [];
    for (const root of rootEls) {
      for (const e of [root, ...root.querySelectorAll('*')]) {
        const tag = e.tagName;
        const ownText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        const ctl = tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'IMG';
        if (!ownText && !ctl) continue;
        if (e.closest('svg') && tag !== 'svg') continue;
        // Knöpfe gelten als ein Ganzes: ihre Texte nicht einzeln
        if (!ctl && e.parentElement?.closest('button')) continue;
        let ok = true;
        for (let x = e; x && x !== document.body; x = x.parentElement) if (!visible(x)) { ok = false; break; }
        if (!ok) continue;
        const r0 = e.getBoundingClientRect();
        if (r0.width < 1 || r0.height < 1) continue;
        // Textbreite: bei Text-Elementen die echte Ausdehnung des Textes (Range), nicht die Box
        let r = R(r0);
        if (!ctl && ownText) {
          const rg = document.createRange(); rg.selectNodeContents(e);
          const rr = rg.getBoundingClientRect();
          if (rr.width > 0) r = R(rr);
        }
        // sichtbarer Ausschnitt nach allen Rahmen, die etwas abschneiden
        let vis = { l: 0, t: 0, r: innerWidth, b: innerHeight }, scrollClip = false, hardClip = null;
        for (let x = e.parentElement; x && x !== document.documentElement; x = x.parentElement) {
          const cs = getComputedStyle(x);
          if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
          const xr = R(x.getBoundingClientRect());
          const before = area(inter(r, vis));
          vis = inter(vis, xr);
          if (area(inter(r, vis)) < before - min * min) {
            const scrolls = /(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1);
            if (scrolls) scrollClip = true; else hardClip ??= x;
          }
        }
        const v = inter(r, vis);
        if (area(v) <= 0) continue;
        if (area(v) < area(r) - min * Math.max(r.r - r.l, r.b - r.t)) {
          if (hardClip) out.push(`clipped: ${name(e)} von ${name(hardClip)}`);
          else if (scrollClip && scrollCut) out.push(`scroll-cut: ${name(e)}`);
        }
        // abgeschnittener Text (Ellipse) in einem Element ohne Kinder
        if (ownText && !e.children.length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') out.push(`truncated: ${name(e)}`);
        leaves.push({ e, v });
      }
    }
    for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i], b = leaves[j];
      if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      const x = inter(a.v, b.v);
      if (x.r - x.l > min && x.b - x.t > min) out.push(`overlap: ${name(a.e)} ⟷ ${name(b.e)}`);
    }
    for (let i = 0; i < rootEls.length; i++) for (let j = i + 1; j < rootEls.length; j++) {
      const a = rootEls[i], b = rootEls[j];
      if (a.contains(b) || b.contains(a)) continue;
      const x = inter(R(a.getBoundingClientRect()), R(b.getBoundingClientRect()));
      if (x.r - x.l > min && x.b - x.t > min) out.push(`boxes: ${name(a)} ⟷ ${name(b)}`);
    }
    return [...new Set(out)];
  }, { roots, scrollCut, min });
}
