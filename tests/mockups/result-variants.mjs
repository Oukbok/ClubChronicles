// Mockups Ergebnis-Fenster (Kalender-Termine). Jede Variante: { name, css, html(d) } – d aus result-shots.mjs (scrape).
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const big = (face, w) => face
  .replace(/faces-sm\//, 'faces/')
  .replace(/style="width: 40px; height: 47px;"/, `style="width:${w}px;height:${Math.round(w * 1.17)}px"`)
  .replace(/style="width: 40px;"/, `style="width:${w}px"`)
  .replace(/loading="lazy"/, '');
const toneOf = (v) => (/^\+|^[0-9]+ → [0-9]+/.test(v) && !/^\+$/.test(v) ? 'pos' : /^[−-]/.test(v) ? 'neg' : '');
const close = '<button class="modal-close" aria-label="Schließen">×</button>';
const foot = (d, cls = '') => `<div class="mx-foot cpl-foot ${cls}"><span class="cpl-sum"><b>${esc(d.foot)}</b>${d.footSub ? `<i>${esc(d.footSub)}</i>` : ''}</span><button class="b3 b3-primary b3-l mk-done">Fertig</button></div>`;
const isTxt = (v) => v.length > 9 && !/[0-9]/.test(v.slice(0, 3));
const kvTiles = (d, cls) => d.kv.map(([k, v]) => `<div class="${cls}"><i>${esc(k)}</i><b class="${toneOf(v)}${isTxt(v) ? ' txt' : ''}">${esc(v)}</b></div>`).join('');
const extras = (d, h) => `${d.quotes.length ? `${h(d.heads[1] ?? 'Stimmen')}<div class="mk-quotes">${d.quotes.map((q) => `<p class="${q.tone}">${esc(q.text)}<i>${esc(q.who)}</i></p>`).join('')}</div>` : ''}${d.advice ? `${h(d.heads[d.quotes.length ? 2 : 1] ?? 'Rat')}<div class="mk-advice"><p>${esc(d.advice)}</p><i>${esc(d.adviceWho)}</i></div>` : ''}`;
const ROOT = `.cpl-result.mk { position: relative; --np-serif: 'Roboto Serif', Georgia, serif; display: flex; flex-direction: column; overflow: hidden; padding: 0; }
.cpl-result.mk .modal-close { position: absolute; top: 18px; right: 18px; z-index: 5; }
.cpl-result.mk .mk-done { width: 220px; justify-content: center; }
.cpl-result.mk .fthumb { line-height: 0; flex: none; }
.cpl-result.mk .fthumb .pa-photo, .cpl-result.mk .fthumb img { width: 100% !important; height: 100%; object-fit: cover; object-position: top; display: block; }
.cpl-result.mk .pos { color: var(--green); } .cpl-result.mk .neg { color: var(--red); }
.cpl-result.mk b.txt { font-family: var(--font-ui) !important; font-size: 17px !important; line-height: 1.3 !important; white-space: normal !important; font-weight: 700; }
.cpl-result.mk .mk-scroll { overflow: auto; min-height: 0; }
.cpl-result.mk .cpl-foot { flex: none; }`;

export const variants = [
  null,
  // ---------------------------------------------------------------- 1 Bühne: Foto als Kopfband, Kennzahlen-Kacheln, Spielerkarten
  {
    name: 'buehne',
    css: ROOT + `
.mk-v1 .v1-hero { position: relative; flex: none; height: 380px; background-size: cover; background-position: center 40%; }
.mk-v1 .v1-hero::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, rgba(var(--st-shade-rgb), 0.92) 0%, rgba(var(--st-shade-rgb), 0.35) 55%, rgba(var(--st-shade-rgb), 0.1) 100%); }
.mk-v1 .v1-ht { position: absolute; left: 40px; right: 40px; bottom: 26px; z-index: 1; display: flex; align-items: flex-end; gap: 24px; }
.mk-v1 .v1-ht > div { flex: 1; min-width: 0; }
.mk-v1 .v1-sub { font-size: 14px; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 700; color: var(--navy-ink-2); }
.mk-v1 h2 { font-family: var(--font-display); font-size: 46px; line-height: 1.05; text-transform: uppercase; color: var(--navy-ink); margin: 6px 0 0; }
.mk-v1 .v1-grade { flex: none; font-family: var(--font-display); font-size: 22px; letter-spacing: 1px; text-transform: uppercase; padding: 10px 18px; border-radius: 6px; background: rgba(var(--st-shade-rgb), 0.72); border: 1px solid var(--navy-line); color: var(--navy-ink); }
.mk-v1 .v1-grade.pos { color: var(--green); } .mk-v1 .v1-grade.neg { color: var(--red); }
.mk-v1 .v1-body { flex: 1; min-height: 0; display: grid; grid-template-columns: 460px minmax(0, 1fr); gap: 32px; padding: 26px 40px 20px; }
.mk-v1 .v1-left { display: flex; flex-direction: column; gap: 18px; min-height: 0; }
.mk-v1 .v1-text { font-size: 17px; line-height: 1.5; color: var(--text-2); margin: 0; }
.mk-v1 .v1-kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.mk-v1 .v1-kpi { background: var(--panel-2); border-radius: 8px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; }
.mk-v1 .v1-kpi i { font-style: normal; font-size: 13px; color: var(--text-3); text-transform: uppercase; letter-spacing: 1px; font-weight: 700; }
.mk-v1 .v1-kpi b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: var(--font-display); font-size: 32px; line-height: 1; color: var(--text); }
.mk-v1 .v1-kpi b.pos { color: var(--green); } .mk-v1 .v1-kpi b.neg { color: var(--red); }
.mk-v1 h4 { font-size: 13px; letter-spacing: 1.6px; text-transform: uppercase; color: var(--text-3); margin: 0 0 12px; font-weight: 700; }
.mk-v1 .v1-right { display: flex; flex-direction: column; min-height: 0; }
.mk-v1 .v1-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; align-content: start; }
.mk-v1 .v1-card { background: var(--panel-2); border-radius: 8px; padding: 12px; display: grid; grid-template-columns: 58px minmax(0, 1fr); gap: 4px 12px; align-items: start; }
.mk-v1 .v1-card .fthumb { grid-row: span 3; border-radius: 6px; overflow: hidden; }
.mk-v1 .v1-card b { font-size: 15px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mk-v1 .v1-card span { font-size: 13px; line-height: 1.35; color: var(--text-2); }
.mk-v1 .v1-card em { font-style: normal; font-weight: 700; font-size: 14px; }
.mk-v1 .mk-quotes { display: flex; flex-direction: column; gap: 8px; }
.mk-v1 .mk-quotes p, .mk-v1 .mk-advice { margin: 0; background: var(--panel-2); border-radius: 8px; padding: 12px 14px; font-size: 15px; color: var(--text); font-style: italic; }
.mk-v1 .mk-quotes i, .mk-v1 .mk-advice i { display: block; font-size: 13px; color: var(--text-3); margin-top: 4px; }
.mk-v1 .mk-advice p { margin: 0; }
.mk-v1 .v1-extra { margin-top: 18px; display: grid; grid-template-columns: 1fr; gap: 0; }
.mk-v1 .v1-extra h4 { margin-top: 14px; }
.mk-v1 .cpl-foot { padding: 16px 40px; }`,
    html: (d) => `${close}
<div class="v1-hero" style="background-image:url('${d.photo}')"><div class="v1-ht"><div><div class="v1-sub">${esc(d.sub)}</div><h2>${esc(d.title)}</h2></div><span class="v1-grade ${d.tone}">${esc(d.grade)}</span></div></div>
<div class="v1-body">
  <div class="v1-left"><p class="v1-text">${esc(d.text)}</p><div class="v1-kpis">${kvTiles(d, 'v1-kpi')}</div></div>
  <div class="v1-right mk-scroll"><h4>${esc(d.heads[0] ?? 'So kam es an')}</h4>
    <div class="v1-cards">${d.rows.map((r) => `<div class="v1-card">${big(r.face, 58)}<b>${esc(r.name)}</b><span>${esc(r.sub)}${r.note ? ` · ${esc(r.note)}` : ''}</span><em class="${r.tone}">${esc(r.delta)}</em></div>`).join('')}</div>
    <div class="v1-extra">${extras(d, (t) => `<h4>${esc(t)}</h4>`)}</div>
  </div>
</div>${foot(d)}`,
  },
  // ---------------------------------------------------------------- 2 Zeitungsbericht: Papierbogen, Serifen-Schlagzeile, Stimmen als Zitate
  {
    name: 'zeitung',
    css: ROOT + `
.mk-v2 { background: var(--paper) !important; color: var(--paper-ink); }
.mk-v2 .modal-close { color: var(--paper-ink); border-color: var(--paper-2); background: transparent; }
.mk-v2 .v2-mast { flex: none; margin: 0 40px; padding: 22px 0 12px; border-bottom: 3px double var(--paper-ink); display: flex; justify-content: space-between; align-items: baseline; font-family: var(--np-serif); }
.mk-v2 .v2-mast b { font-size: 15px; letter-spacing: 3px; text-transform: uppercase; }
.mk-v2 .v2-mast span { font-size: 14px; color: var(--paper-ink-2); margin-right: 60px; }
.mk-v2 .v2-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 36px; padding: 20px 40px 18px; }
.mk-v2 .v2-left { display: flex; flex-direction: column; gap: 14px; min-height: 0; }
.mk-v2 .v2-kick { font-family: var(--np-serif); font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: var(--paper-ink-2); }
.mk-v2 h2 { font-family: var(--np-serif); font-size: 44px; line-height: 1.08; font-weight: 800; margin: 0; color: var(--paper-ink); text-transform: none; letter-spacing: -0.5px; }
.mk-v2 .v2-photo { height: 300px; background-size: cover; background-position: center 40%; filter: grayscale(0.15) contrast(1.05); }
.mk-v2 .v2-cap { font-family: var(--np-serif); font-size: 13px; font-style: italic; color: var(--paper-ink-2); margin-top: -6px; }
.mk-v2 .v2-lede { font-family: var(--np-serif); font-size: 18px; line-height: 1.55; margin: 0; }
.mk-v2 .v2-lede::first-letter { float: left; font-size: 58px; line-height: 0.9; font-weight: 800; padding: 4px 8px 0 0; }
.mk-v2 .v2-grade { font-weight: 800; }
.mk-v2 .v2-facts { display: flex; border-top: 1px solid var(--paper-ink); border-bottom: 1px solid var(--paper-ink); }
.mk-v2 .v2-facts > div { flex: 1; padding: 10px 12px; border-right: 1px solid var(--paper-2); display: flex; flex-direction: column; gap: 2px; }
.mk-v2 .v2-facts > div:last-child { border-right: none; }
.mk-v2 .v2-facts i { font-style: normal; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: var(--paper-ink-2); font-weight: 700; }
.mk-v2 .v2-facts b { font-family: var(--np-serif); font-size: 26px; font-weight: 800; color: var(--paper-ink); }
.mk-v2 .v2-right { border-left: 1px solid var(--paper-2); padding-left: 32px; display: flex; flex-direction: column; min-height: 0; }
.mk-v2 h4 { font-family: var(--np-serif); font-size: 20px; font-weight: 800; margin: 0 0 10px; color: var(--paper-ink); border-bottom: 1px solid var(--paper-ink); padding-bottom: 6px; }
.mk-v2 .v2-voice { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--paper-2); }
.mk-v2 .v2-voice .fthumb { border-radius: 50%; overflow: hidden; filter: grayscale(0.2); }
.mk-v2 .v2-voice p { margin: 0; font-family: var(--np-serif); font-size: 16px; font-style: italic; line-height: 1.35; }
.mk-v2 .v2-voice p small { display: block; font-style: normal; font-family: var(--font-ui); font-size: 13px; font-weight: 700; color: var(--paper-ink-2); margin-top: 2px; }
.mk-v2 .v2-voice em { font-style: normal; font-family: var(--font-ui); font-weight: 700; font-size: 14px; color: var(--paper-ink); }
.mk-v2 .v2-voice em.pos { color: var(--paper-ink); } .mk-v2 .v2-voice em.neg { color: var(--paper-ink-2); text-decoration: line-through 0; }
.mk-v2 .mk-quotes p, .mk-v2 .mk-advice p { margin: 0; font-family: var(--np-serif); font-size: 19px; font-style: italic; line-height: 1.35; padding: 8px 0; }
.mk-v2 .mk-quotes p i, .mk-v2 .mk-advice i { display: block; font-family: var(--font-ui); font-style: normal; font-size: 13px; font-weight: 700; color: var(--paper-ink-2); margin-top: 2px; }
.mk-v2 .v2-extra h4 { margin-top: 16px; }
.mk-v2 .cpl-foot { background: var(--paper-2); border-top: none; padding: 14px 40px; color: var(--paper-ink); }
.mk-v2 .cpl-foot b { color: var(--paper-ink); } .mk-v2 .cpl-foot i { color: var(--paper-ink-2); }`,
    html: (d) => `${close}
<div class="v2-mast"><b>Vereinsnachrichten</b><span>${esc(d.sub)}</span></div>
<div class="v2-body">
  <div class="v2-left mk-scroll">
    <div class="v2-kick">${esc(d.sub.split(' · ')[0])} · <span class="v2-grade">${esc(d.grade)}</span></div>
    <h2>${esc(d.title)}</h2>
    <div class="v2-photo" style="background-image:url('${d.photo}')"></div>
    <div class="v2-cap">${esc(d.title)} – Foto: Vereinsarchiv</div>
    <p class="v2-lede">${esc(d.text)}</p>
    ${d.kv.length ? `<div class="v2-facts">${kvTiles(d, '')}</div>` : ''}
  </div>
  <div class="v2-right mk-scroll"><h4>${esc(d.heads[0] ?? 'So kam es an')}</h4>
    ${d.rows.map((r) => `<div class="v2-voice">${big(r.face, 48).replace('height:56px', 'height:48px')}<p>„${esc(r.note || r.sub)}“<small>${esc(r.name)}${r.note ? ` · ${esc(r.sub)}` : ''}</small></p><em class="${r.tone}">${esc(r.delta)}</em></div>`).join('')}
    <div class="v2-extra">${extras(d, (t) => `<h4>${esc(t)}</h4>`)}</div>
  </div>
</div>${foot(d)}`,
  },
  // ---------------------------------------------------------------- 3 Foto-Glas: ganzes Fenster als Foto, Inhalt auf Glasflächen
  {
    name: 'fotoglas',
    css: ROOT + `
.mk-v3 { background: var(--bg) !important; position: relative; }
.mk-v3 .v3-bg { position: absolute; inset: 0; background-size: cover; background-position: center; }
.mk-v3 .v3-bg::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to right, rgba(var(--st-shade-rgb), 0.88) 0%, rgba(var(--st-shade-rgb), 0.55) 45%, rgba(var(--st-shade-rgb), 0.78) 100%); }
.mk-v3 .v3-body { position: relative; z-index: 1; flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 560px; gap: 40px; padding: 44px 40px 24px; }
.mk-v3 .v3-left { display: flex; flex-direction: column; justify-content: flex-end; gap: 18px; min-height: 0; }
.mk-v3 .v3-sub { font-size: 14px; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 700; color: var(--navy-ink-2); }
.mk-v3 h2 { font-family: var(--font-display); font-size: 56px; line-height: 1; text-transform: uppercase; color: var(--navy-ink); margin: 0; }
.mk-v3 .v3-grade { align-self: flex-start; font-family: var(--font-display); font-size: 20px; letter-spacing: 1px; text-transform: uppercase; padding: 8px 16px; border-radius: 6px; background: rgba(var(--st-shade-rgb), 0.72); border: 1px solid var(--navy-line); color: var(--navy-ink); }
.mk-v3 .v3-grade.pos { color: var(--green); } .mk-v3 .v3-grade.neg { color: var(--red); }
.mk-v3 .v3-text { font-size: 18px; line-height: 1.5; color: var(--navy-ink); margin: 0; max-width: 560px; }
.mk-v3 .v3-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; max-width: 620px; }
.mk-v3 .v3-kpi { min-width: 0; padding: 12px 16px; border-radius: 10px; background: rgba(var(--st-shade-rgb), 0.55); backdrop-filter: blur(14px); border: 1px solid var(--navy-line); display: flex; flex-direction: column; gap: 4px; }
.mk-v3 .v3-kpi i { font-style: normal; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: var(--navy-ink-2); font-weight: 700; }
.mk-v3 .v3-kpi b { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: var(--font-display); font-size: 28px; line-height: 1; color: var(--navy-ink); }
.mk-v3 .v3-kpi b.pos { color: var(--green); } .mk-v3 .v3-kpi b.neg { color: var(--red); }
.mk-v3 .v3-glass { background: rgba(var(--st-shade-rgb), 0.62); backdrop-filter: blur(18px); border: 1px solid var(--navy-line); border-radius: 12px; padding: 20px 22px; display: flex; flex-direction: column; min-height: 0; }
.mk-v3 h4 { font-size: 13px; letter-spacing: 1.6px; text-transform: uppercase; color: var(--navy-ink-2); margin: 0 0 10px; font-weight: 700; }
.mk-v3 .v3-row { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 9px 0; border-bottom: 1px solid var(--navy-line); }
.mk-v3 .v3-row:last-child { border-bottom: none; }
.mk-v3 .v3-row .fthumb { border-radius: 50%; overflow: hidden; }
.mk-v3 .v3-row b { display: block; font-size: 16px; color: var(--navy-ink); }
.mk-v3 .v3-row span { display: block; font-size: 14px; color: var(--navy-ink-2); line-height: 1.35; }
.mk-v3 .v3-row em { font-style: normal; font-weight: 700; font-size: 15px; padding: 5px 10px; border-radius: 5px; background: rgba(var(--st-shade-rgb), 0.5); }
.mk-v3 .mk-quotes p, .mk-v3 .mk-advice p { margin: 0 0 6px; font-size: 16px; font-style: italic; color: var(--navy-ink); }
.mk-v3 .mk-quotes i, .mk-v3 .mk-advice i { display: block; font-size: 13px; font-style: normal; color: var(--navy-ink-2); }
.mk-v3 .mk-quotes p.neg { color: var(--red); } .mk-v3 .mk-quotes p.pos { color: var(--green); }
.mk-v3 .v3-extra h4 { margin-top: 16px; }
.mk-v3 .cpl-foot { position: relative; z-index: 1; background: rgba(var(--st-shade-rgb), 0.85); border-top: 1px solid var(--navy-line); padding: 16px 40px; }
.mk-v3 .cpl-foot b { color: var(--navy-ink); } .mk-v3 .cpl-foot i { color: var(--navy-ink-2); }`,
    html: (d) => `<div class="v3-bg" style="background-image:url('${d.photo}')"></div>${close}
<div class="v3-body">
  <div class="v3-left"><div class="v3-sub">${esc(d.sub)}</div><h2>${esc(d.title)}</h2><span class="v3-grade ${d.tone}">${esc(d.grade)}</span><p class="v3-text">${esc(d.text)}</p><div class="v3-kpis">${kvTiles(d, 'v3-kpi')}</div></div>
  <div class="v3-glass mk-scroll"><h4>${esc(d.heads[0] ?? 'So kam es an')}</h4>
    ${d.rows.map((r) => `<div class="v3-row">${big(r.face, 52).replace('height:61px', 'height:52px')}<div><b>${esc(r.name)}</b><span>${esc(r.sub)}${r.note ? ` · ${esc(r.note)}` : ''}</span></div><em class="${r.tone}">${esc(r.delta)}</em></div>`).join('')}
    <div class="v3-extra">${extras(d, (t) => `<h4>${esc(t)}</h4>`)}</div>
  </div>
</div>${foot(d)}`,
  },
  // ---------------------------------------------------------------- 4 Stimmungsbild: Foto hochkant links, Wirkung als Balken, Spieler nach Stimmung gruppiert
  {
    name: 'stimmungsbild',
    css: ROOT + `
.mk-v4 .v4-wrap { flex: 1; min-height: 0; display: grid; grid-template-columns: 420px minmax(0, 1fr); }
.mk-v4 .v4-photo { background-size: cover; background-position: center; position: relative; }
.mk-v4 .v4-photo::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top, rgba(var(--st-shade-rgb), 0.9) 0%, rgba(var(--st-shade-rgb), 0) 50%); }
.mk-v4 .v4-pcap { position: absolute; left: 28px; right: 28px; bottom: 24px; z-index: 1; }
.mk-v4 .v4-sub { font-size: 13px; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 700; color: var(--navy-ink-2); }
.mk-v4 h2 { font-family: var(--font-display); font-size: 40px; line-height: 1.05; text-transform: uppercase; color: var(--navy-ink); margin: 6px 0 0; }
.mk-v4 .v4-main { display: flex; flex-direction: column; min-height: 0; padding: 30px 40px 16px 36px; gap: 20px; }
.mk-v4 .v4-verdict { display: flex; flex-direction: column; gap: 8px; padding-right: 60px; }
.mk-v4 .v4-grade { font-family: var(--font-display); font-size: 40px; line-height: 1; text-transform: uppercase; color: var(--hl-fg); }
.mk-v4 .v4-grade.neg { color: var(--red); }
.mk-v4 .v4-verdict p { margin: 0; font-size: 17px; line-height: 1.5; color: var(--text-2); }
.mk-v4 .v4-effects { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.mk-v4 .v4-eff { padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; }
.mk-v4 .v4-eff { border-right: 1px solid var(--border); }
.mk-v4 .v4-eff i { font-style: normal; font-size: 13px; color: var(--text-3); text-transform: uppercase; letter-spacing: 1px; font-weight: 700; }
.mk-v4 .v4-eff b { font-family: var(--font-display); font-size: 30px; line-height: 1; color: var(--text); }
.mk-v4 .v4-eff b.pos { color: var(--green); } .mk-v4 .v4-eff b.neg { color: var(--red); }
.mk-v4 .v4-groups { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 16px; }
.mk-v4 h4 { font-size: 13px; letter-spacing: 1.6px; text-transform: uppercase; color: var(--text-3); margin: 0 0 10px; font-weight: 700; display: flex; gap: 10px; align-items: center; }
.mk-v4 h4 span { font-family: var(--font-display); font-size: 16px; letter-spacing: 0; padding: 1px 8px; border-radius: 4px; background: var(--panel-2); color: var(--text); }
.mk-v4 .v4-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.mk-v4 .v4-tile { background: var(--panel-2); border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; }
.mk-v4 .v4-tile .fthumb { width: 100% !important; height: 120px !important; background: var(--elevated); }
.mk-v4 .v4-tile .fthumb img { object-fit: contain !important; object-position: bottom center !important; }
.mk-v4 .v4-tile div { padding: 8px 10px 10px; display: flex; flex-direction: column; gap: 3px; }
.mk-v4 .v4-tile b { font-size: 14px; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mk-v4 .v4-tile span { font-size: 12.5px; line-height: 1.3; color: var(--text-2); }
.mk-v4 .v4-tile em { font-style: normal; font-weight: 700; font-size: 14px; }
.mk-v4 .v4-two { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.mk-v4 .mk-quotes p, .mk-v4 .mk-advice { margin: 0 0 8px; position: relative; background: var(--panel-2); border-radius: 10px; padding: 12px 14px; font-size: 15px; font-style: italic; color: var(--text); }
.mk-v4 .mk-advice p { margin: 0; }
.mk-v4 .mk-quotes i, .mk-v4 .mk-advice i { display: block; font-size: 13px; font-style: normal; color: var(--text-3); margin-top: 4px; }
.mk-v4 .cpl-foot { padding: 16px 40px; }`,
    html: (d) => {
      const groups = [['pos', d.type === 'tour' ? 'Gut weggekommen' : 'Begeistert'], ['', 'Neutral'], ['neg', d.type === 'tour' ? 'Schattenseiten' : 'Nachdenklich']]
        .map(([t, label]) => [label, d.rows.filter((r) => r.tone === t)]).filter(([, rs]) => rs.length);
      const ex = extras(d, (t) => `<h4>${esc(t)}</h4>`);
      return `${close}
<div class="v4-wrap">
  <div class="v4-photo" style="background-image:url('${d.photo}')"><div class="v4-pcap"><div class="v4-sub">${esc(d.sub)}</div><h2>${esc(d.title)}</h2></div></div>
  <div class="v4-main">
    <div class="v4-verdict"><span class="v4-grade ${d.tone}">${esc(d.grade)}</span><p>${esc(d.text)}</p></div>
    ${d.kv.length ? `<div class="v4-effects">${kvTiles(d, 'v4-eff')}</div>` : ''}
    <div class="v4-groups mk-scroll">
      ${groups.map(([label, rs]) => `<div><h4>${esc(label)}<span>${rs.length}</span></h4><div class="v4-tiles">${rs.map((r) => `<div class="v4-tile">${big(r.face, 150)}<div><b>${esc(r.name)}</b><span>${esc(r.note || r.sub)}</span><em class="${r.tone}">${esc(r.delta)}</em></div></div>`).join('')}</div></div>`).join('')}
      ${ex ? `<div class="v4-ex">${ex}</div>` : ''}
    </div>
  </div>
</div>${foot(d)}`;
    },
  },
];
