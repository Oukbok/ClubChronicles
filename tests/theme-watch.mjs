// Wächter für Durchgänge (season-walk u. a.): prüft im Browser alle 1,5 s die sichtbare Seite auf
// zu schwachen Kontrast (Darstellung Nachtholz) und sammelt die Funde – so werden auch Fenster
// erfasst, die der Klicktest (tests/click-all.mjs) nicht öffnet: Vorschau, Textmodus, Spielbericht,
// Halbzeit, Auslosung, Gala …   WATCH=dark node tests/season-walk.mjs
/** Vor page.goto aufrufen: setzt Dunkel und startet den Wächter. */
export async function installWatch(page, file) {
  // Neue Funde laufend in `file` (falls der Durchgang abbricht).
  if (file) { const { appendFileSync } = await import('node:fs'); page.on('console', (m) => { const t = m.text(); if (t.startsWith('[lc] ')) appendFileSync(file, t.slice(5) + '\n'); }); }
  await page.addInitScript(() => {
    try { const k = 'fm1980_settings'; const st = JSON.parse(localStorage.getItem(k) || '{}'); if (st.colorMode !== 'dunkel') localStorage.setItem(k, JSON.stringify({ ...st, colorMode: 'dunkel' })); } catch { /* egal */ }
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const over = (t, b) => { const a = t[3]; return [t[0] * a + b[0] * (1 - a), t[1] * a + b[1] * (1 - a), t[2] * a + b[2] * (1 - a), 1]; };
    const bgOf = (el) => {
      const layers = [];
      for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
        const st = getComputedStyle(e);
        if (st.backgroundImage && st.backgroundImage !== 'none') return null;
        if (st.filter && st.filter !== 'none' && e !== el) return null;
        const c = parse(st.backgroundColor);
        if (c && c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; }
      }
      if (!layers.length || layers[layers.length - 1][3] < 0.99) return null;
      let bg = layers.pop(); while (layers.length) bg = over(layers.pop(), bg); return bg;
    };
    const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    window.__lc = new Map();
    const scan = () => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set(); let k = 0;
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.nodeValue || !/[A-Za-z0-9À-ž]/.test(n.nodeValue)) continue;
        const el = n.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
        if (++k > 2500) break;
        if (el.closest('script, style, svg, .crash-screen, [aria-hidden="true"]')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
        const st = getComputedStyle(el);
        if (st.visibility === 'hidden' || Number(st.opacity) < 0.3) continue;
        let fg = parse(st.color); if (!fg) continue;
        const bg = bgOf(el); if (!bg) continue;
        if (fg[3] < 1) fg = over(fg, bg);
        const L1 = lum(fg), L2 = lum(bg);
        const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        const big = parseFloat(st.fontSize) >= 24 || (parseFloat(st.fontSize) >= 18.6 && Number(st.fontWeight) >= 700);
        if (ratio >= (big ? 2.25 : 3)) continue;
        const cls = String(el.className).split(' ').filter(Boolean).slice(0, 2).join('.');
        const key = `${el.tagName.toLowerCase()}.${cls} ${hex(fg)} auf ${hex(bg)}`;
        if (!window.__lc.has(key)) { const v = `${ratio.toFixed(2)} ${key}: ${n.nodeValue.trim().slice(0, 50)}`; window.__lc.set(key, v); console.log('[lc] ' + v); }
      }
    };
    setInterval(() => { try { scan(); } catch { /* weiter */ } }, 1500);
  });
}

/** Gesammelte Funde (Text je Element-Art/Farbpaar). */
export const readWatch = (page) => page.evaluate(() => [...(window.__lc?.values() ?? [])]).catch(() => []);
