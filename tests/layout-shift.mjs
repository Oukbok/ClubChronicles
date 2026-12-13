// Layout-Sprünge beim Anklicken (Wunsch Pascal 12/2026): Nach einem Klick dürfen Boxen, Karten,
// Spalten und Zeilen weder wachsen noch rutschen (Beispiel: Erstes Training – Spielerkarten
// wurden nach dem ersten Versprechen höher und schoben die untere Reihe nach unten).
// Wird von tests/click-all.mjs mit SHIFT=1 benutzt: vor dem Klick `snapLayout`, danach `diffLayout`.
// Beide Funktionen laufen im Browser (page.evaluate) und dürfen nichts von außen benutzen.

/** Merkt sich Lage und Größe aller „kastenartigen“ Elemente im obersten sichtbaren `rootSel`. */
export function snapLayout(rootSel) {
  const roots = [...document.querySelectorAll(rootSel)].filter((r) => r.getClientRects().length);
  const root = roots[roots.length - 1];
  window.__ls = null;
  if (!root) return 0;
  const scroller = (e) => {
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const st = getComputedStyle(p);
      if (/(auto|scroll)/.test(st.overflowY + st.overflowX) && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) return p;
    }
    return null;
  };
  const boxy = (e, st) => {
    if (/^(TH|TD|TR|LI|BUTTON|TABLE|SECTION|ARTICLE)$/.test(e.tagName)) return true;
    if (parseFloat(st.borderTopWidth) > 0 || parseFloat(st.borderLeftWidth) > 0 || parseFloat(st.borderBottomWidth) > 0) return true;
    const bg = st.backgroundColor;
    if (bg && bg !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(bg)) return true;
    return st.display === 'grid' || (st.display === 'flex' && e.children.length > 1);
  };
  const list = [];
  const all = root.querySelectorAll('*');
  for (let i = 0; i < all.length && list.length < 4000; i++) {
    const e = all[i];
    if (e.closest('svg') && e.tagName !== 'svg') continue;
    const r = e.getBoundingClientRect();
    if (r.width < 24 || r.height < 12) continue;
    const st = getComputedStyle(e);
    if (st.position === 'fixed' || st.visibility === 'hidden') continue;
    if (!boxy(e, st)) continue;
    const sp = scroller(e);
    list.push({ e, sp, ...pos(e, sp) });
  }
  // Tabellen/Listen mit ihrer Zeilenzahl: Filter, Suche oder Verschieben ändert die Zeilen – das ist kein Sprung.
  // Auch Umsortieren (Heim/Auswärts/Form, Torschützen/Vorlagen) ist kein Sprung: Reihenfolge der Kinder merken.
  const rows = new Map();
  for (const t of root.querySelectorAll('tbody, ul, ol')) rows.set(t, [...t.children]);
  for (const t of root.querySelectorAll('div, section')) {
    const k = t.children;
    if (k.length < 3 || k.length > 400) continue;
    const c0 = k[0].className;
    if (typeof c0 === 'string' && c0 && [...k].every((x) => x.className === c0 || (typeof x.className === 'string' && x.className.split(' ')[0] === c0.split(' ')[0]))) rows.set(t, [...k]);
  }
  function pos(e, sp) {
    const r = e.getBoundingClientRect();
    if (!sp) return { x: r.left, y: r.top, w: r.width, h: r.height };
    // Das Spiel wird per transform skaliert (ui/DisplayFrame): scrollTop zählt unskaliert.
    const k = sp.offsetHeight ? sp.getBoundingClientRect().height / sp.offsetHeight : 1;
    return { x: r.left + sp.scrollLeft * k, y: r.top + sp.scrollTop * k, w: r.width, h: r.height };
  }
  // Spaltenköpfe nach Text: wechselt eine Ansicht die Spalten (neue Knoten), muss eine gleichnamige Spalte stehen bleiben.
  const heads = new Map();
  for (const t of root.querySelectorAll('table')) {
    if (!t.getClientRects().length) continue;
    const m = new Map();
    for (const th of t.querySelectorAll(':scope > thead th')) { const r = th.getBoundingClientRect(); const k = th.innerText.trim(); if (k && r.width) m.set(k, { x: r.left, w: r.width }); }
    // Schlüssel = Elternelement: Ansichtswechsel ersetzen oft die ganze Tabelle.
    if (m.size && t.parentElement) heads.set(t.parentElement, m);
  }
  window.__ls = { list, pos, rows, heads };
  return list.length;
}

/** Vergleicht mit `snapLayout`; liefert null (nichts verschoben) oder eine kurze Beschreibung. */
export function diffLayout(tol = 1.5) {
  const snap = window.__ls;
  if (!snap) return null;
  const desc = (e) => {
    const cls = (typeof e.className === 'string' ? e.className : '').split(' ').filter(Boolean).slice(0, 2).join('.');
    const t = (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return `${e.tagName.toLowerCase()}${cls ? '.' + cls : ''}${t ? ` „${t}“` : ''}`;
  };
  const grown = []; const moved = [];
  const changed = new Set();
  const relisted = [...snap.rows].filter(([t, was]) => t.isConnected && (t.children.length !== was.length || was.some((c, i) => t.children[i] !== c))).map(([t]) => t.closest('table') || t);
  const inRelisted = (e) => relisted.some((t) => t === e || t.contains(e));
  for (const it of snap.list) {
    if (inRelisted(it.e)) continue;
    if (!it.e.isConnected || !it.e.getClientRects().length) continue;
    const n = snap.pos(it.e, it.sp);
    const dw = n.w - it.w, dh = n.h - it.h, dx = n.x - it.x, dy = n.y - it.y;
    if (Math.abs(dw) > tol || Math.abs(dh) > tol) { grown.push({ e: it.e, dw, dh }); changed.add(it.e); }
    else if (Math.abs(dx) > tol || Math.abs(dy) > tol) { moved.push({ e: it.e, dx, dy }); changed.add(it.e); }
  }
  const cols = [];
  for (const [par, m] of snap.heads ?? []) {
    const t = par.isConnected ? par.querySelector(':scope > table') : null;
    if (!t || inRelisted(t)) continue;
    for (const th of t.querySelectorAll(':scope > thead th')) {
      const o = m.get(th.innerText.trim()); const r = th.getBoundingClientRect();
      if (o && r.width && (Math.abs(r.left - o.x) > tol || Math.abs(r.width - o.w) > tol)) cols.push(`${th.innerText.trim().slice(0, 12)} x${Math.round(r.left - o.x)} B${Math.round(r.width - o.w)}`);
    }
  }
  // Nur Breite eines Inhalts geändert (Chips, Legende), ohne dass etwas rutscht: kein Sprung.
  const tall = grown.filter((g) => Math.abs(g.dh) > tol);
  if (!moved.length && !tall.length && !cols.length) return null;
  // Auslöser = tiefste gewachsene Elemente (kein gewachsenes Kind), Folge = äußerste gewachsene.
  const deep = grown.filter((g) => !grown.some((o) => o !== g && g.e.contains(o.e)));
  const outer = grown.filter((g) => !grown.some((o) => o !== g && o.e.contains(g.e)));
  const fmt = (g) => `${desc(g.e)} ${g.dw ? `B${g.dw > 0 ? '+' : ''}${Math.round(g.dw)}` : ''}${g.dh ? ` H${g.dh > 0 ? '+' : ''}${Math.round(g.dh)}` : ''}`.trim();
  const parts = [];
  if (grown.length) parts.push(`${grown.length} gewachsen: ${outer.slice(0, 2).map(fmt).join('; ')}${deep[0] && !outer.includes(deep[0]) ? ` ⇐ ${fmt(deep[0])}` : ''}`);
  const mo = moved.filter((m) => !moved.some((o) => o !== m && o.e.contains(m.e)));
  if (cols.length) parts.push(`Spalten verrutscht: ${cols.slice(0, 3).join('; ')}`);
  if (moved.length) parts.push(`${moved.length} verschoben: ${mo.slice(0, 2).map((m) => `${desc(m.e)} ${Math.round(m.dx) ? `x${m.dx > 0 ? '+' : ''}${Math.round(m.dx)}` : ''}${Math.round(m.dy) ? ` y${m.dy > 0 ? '+' : ''}${Math.round(m.dy)}` : ''}`.trim()).join('; ')}`);
  return { n: changed.size, d: parts.join(' · ') };
}
