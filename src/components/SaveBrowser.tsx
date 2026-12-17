import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useBusy } from '../ui/useBusy';
import { CalendarEngine } from '../engine/calendar';
import { formatMoney } from '../engine/economy';
import { eraImageFile, newGameImage } from '../data/newgameImages';
import { resolveCrestImage } from '../data/clubOverrides';
import { useCenteredCrest } from '../ui/crestTrim';
import type { Club } from '../types';
import type { SaveCard } from '../game/saveCard';
import {
  BuiltinSave, SaveMeta, builtinSlotOf, deleteSave, fetchBuiltinSavesStatus, importBuiltinSave, isBuiltinSlot, listSaves, nextFreeSlot,
} from '../engine/save';

/** Ausgeblendete Test-Vorlagen (Löschen-Knopf, Wunsch Pascal 17.12.2026) – Dateinamen in localStorage. */
const HIDDEN_TPL_KEY = 'fm1975_hiddenTemplates';
function hiddenTemplates(): string[] {
  try { const v = JSON.parse(localStorage.getItem(HIDDEN_TPL_KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
function hideTemplate(file: string): void {
  try { localStorage.setItem(HIDDEN_TPL_KEY, JSON.stringify([...new Set([...hiddenTemplates(), file])])); } catch { /* voll */ }
}

// =============================================================================
// SPIELSTÄNDE – ein gemeinsames Fenster für alle Stellen, an denen man lädt oder
// speichert (Wunsch Pascal 12/2026: überall dieselbe Anzeige): Startbildschirm ›
// Spiel laden (screens/LoadGameScreen.tsx) und im Spiel › Zahnrad › Laden/Speichern
// (views/modals/SaveLoadModal.tsx).
// Seit 17.12.2026 (Wahl Pascal, Mockup 06 „Reihe hell“): eine waagerechte Reihe großer Karten mit
// Epochenfoto, Spieljahr, Wappen, Platz, Form, Kontostand, Manager und nächstem Spiel. Links der
// neueste Stand, rechts der älteste; Pfeile oben und die Leiste unten blättern. Test-Vorlagen stehen
// wie normale Spielstände in der Reihe (die Steam-Fassung hat keine). Angaben der Karte: `SaveMeta.card`
// (game/saveCard.ts), bei Vorlagen aus saves/index.json. Feste Größe, die Reihe scrollt intern.
// CSS: styles/31-saves.css.
// =============================================================================

type Ask = { slot: string; kind: 'del' | 'over' } | null;

interface Item {
  key: string;
  name: string;
  clubName: string;
  season: string;
  gameDate: string;
  savedAt: string;
  card?: SaveCard;
  managerName?: string;
  ironman?: boolean;
  own?: SaveMeta;
  tpl?: BuiltinSave;
}

const savedAtLabel = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};
const genDay = (b: BuiltinSave) => b.generated ?? /\d{4}-\d{2}-\d{2}/.exec(b.note ?? '')?.[0];
const yearOf = (iso: string) => +iso.slice(0, 4) || 1975;
/** Epochenfoto des Spieljahrs (alle 5 Jahre ein Bild, wie im Spielstart). */
const eraPhoto = (y: number) => newGameImage(eraImageFile(Math.min(2030, Math.max(1975, Math.floor(y / 5) * 5))));
const FORM_CH: Record<string, string> = { W: 'S', D: 'U', L: 'N' };
const FORM_TIP: Record<string, string> = { W: 'Sieg', D: 'Remis', L: 'Niederlage' };
const shortDate = (iso: string) => CalendarEngine.formatDate(iso).replace(/^[^,]+,\s*/, '');

/** Wappen über die Vereins-ID (Override, Datensatz, KI-Wappen) – ohne Spielstand; nichts, wenn keins da ist. */
function CardCrest({ id, name, colors }: { id: string; name: string; colors?: { primary: string; secondary: string } }) {
  const src = useCenteredCrest(resolveCrestImage({ id, name, shortName: '', colors } as unknown as Club));
  return src ? <div className="svb-crest"><img src={src} alt={name} /></div> : null;
}

function SaveCardView({ it, sel, tag, onPick, actions }: {
  it: Item; sel: boolean; tag?: string; onPick: () => void; actions: React.ReactNode;
}) {
  const c = it.card ?? {};
  const year = yearOf(it.gameDate);
  const photo = eraPhoto(year);
  const crestId = c.club?.id ?? it.own?.clubId;
  const sub = [it.clubName, c.league, c.league ? it.season : `Saison ${it.season}`].filter(Boolean).join(' · ');
  return (
    <div className={`svb-row svb-card${sel ? ' sel' : ''}`} onClick={onPick}>
      <div className="svb-ph" style={photo ? { backgroundImage: `url(${photo})` } : undefined}>
        <div className="svb-yr">{year}</div>
        <div className="svb-tags">
          {tag && <span className="svb-tag hl">{tag}</span>}
          {it.ironman && <span className="svb-tag hl" title="Ironman: ein Spielstand, kein Neuladen">Ironman</span>}
          {it.tpl && <span className="svb-tag">Test-Vorlage</span>}
          {c.chapter ? <span className="svb-tag">Kapitel {c.chapter}</span> : null}
        </div>
        {crestId && <CardCrest id={crestId} name={c.club?.name ?? it.clubName} colors={c.club?.colors} />}
      </div>
      <div className="svb-bd">
        <div className="svb-name" translate="no">{it.name}</div>
        <div className="svb-meta">{sub}</div>
        <div className="svb-kv">
          <div><div className="svb-k">Platz</div><div className="svb-v">{c.pos ? `${c.pos}.` : '–'}{c.pts != null && <small> · {c.pts} Pkt.</small>}</div></div>
          <div><div className="svb-k">Spieltag</div><div className="svb-v">{shortDate(it.gameDate)}</div></div>
          <div><div className="svb-k">Kontostand</div><div className="svb-v">{c.balance != null ? formatMoney(c.balance, year, true, c.cc) : '–'}</div></div>
          <div><div className="svb-k">Form</div><div className="svb-v">
            {c.form ? <span className="svb-form">{[...c.form].map((r, i) => <b key={i} className={`svb-fr-${r}`} title={FORM_TIP[r]}>{FORM_CH[r] ?? r}</b>)}</span> : '–'}
          </div></div>
        </div>
        <div className="svb-mgr">
          {c.face ? <img className="svb-face" src={c.face} alt="" /> : <span className="svb-face svb-face-empty" />}
          <div>
            <b translate="no">{it.managerName || 'Manager'}</b>
            <span>{c.clubSeasons ? `${c.clubSeasons}. Saison im Verein` : ' '}</span>
          </div>
        </div>
        <div className="svb-next">
          <span>Nächstes Spiel</span>
          <b>{c.next ? <>{shortDate(c.next.date).replace(/ \d{4}$/, '')} · <span translate="no">{c.next.opp}</span> ({c.next.home ? 'H' : 'A'})</> : '–'}</b>
        </div>
        <div className="svb-saved">{it.tpl ? `erzeugt ${savedAtLabel(it.savedAt).slice(0, 10)}` : `gespeichert ${savedAtLabel(it.savedAt)}`}</div>
        <div className="svb-act" onClick={(e) => e.stopPropagation()}>{actions}</div>
      </div>
    </div>
  );
}

export function SaveBrowser({ mode, currentSlot = null, onClose, onLoad, onSave, closeLabel = 'Schließen' }: {
  mode: 'load' | 'save';
  currentSlot?: string | null;
  onClose: () => void;
  /** Darf ein Promise liefern: dann bleibt der Knopf gesperrt, bis das Spiel geladen ist. */
  onLoad: (slot: string) => unknown;
  onSave?: (slot: string, name: string) => void;
  closeLabel?: string;
}) {
  const [saves, setSaves] = useState<SaveMeta[]>(() => listSaves());
  const current = saves.find((s) => s.slot === currentSlot);
  const [name, setName] = useState<string>(current && !isBuiltinSlot(current.slot) ? current.name ?? '' : '');
  const [ask, setAsk] = useState<Ask>(null);
  const [templates, setTemplates] = useState<BuiltinSave[]>([]);
  // Warum keine Test-Vorlagen da sind (statt stiller Leere, 12/2026: online fehlten sie unbemerkt).
  const [tplMissing, setTplMissing] = useState<'desktop' | 'unreachable' | null>(null);
  const [busy, run] = useBusy();
  const [err, setErr] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    if (mode !== 'load') return;
    let on = true;
    fetchBuiltinSavesStatus().then((r) => { if (on) { setTemplates(r.list.filter((b) => !hiddenTemplates().includes(b.file))); setTplMissing(r.missing); } });
    return () => { on = false; };
  }, [mode]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || busy) return; if (ask) setAsk(null); else onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ask, busy, onClose]);

  // Eigene Stände: Vorlagen-Kopien erscheinen als Vorlage, nicht als eigener Stand –
  // außer der gerade gespielte (der lässt sich so weiter speichern).
  const own = saves.filter((s) => !isBuiltinSlot(s.slot) || s.slot === currentSlot);
  const items: Item[] = [
    ...own.map((s): Item => ({ key: s.slot, name: s.name || s.clubName, clubName: s.clubName, season: s.season, gameDate: s.gameDate, savedAt: s.savedAt, card: s.card, managerName: s.managerName, ironman: s.ironman, own: s })),
    ...(mode === 'load' ? templates.map((b): Item => ({
      key: b.file, name: b.name, clubName: b.clubName, season: b.season, gameDate: b.gameDate,
      savedAt: b.savedAt ?? `${genDay(b) ?? '2026-01-01'}T06:00:00Z`, card: b.card, managerName: b.managerName, tpl: b,
    })) : []),
  ].sort((a, b) => b.savedAt.localeCompare(a.savedAt) || b.gameDate.localeCompare(a.gameDate));
  const selKey = pick ?? currentSlot ?? items[0]?.key ?? null;

  const del = (slot: string) => {
    const tpl = templates.find((b) => b.file === slot);
    if (tpl) {
      // Test-Vorlage „löschen“ = ausblenden (die Datei liegt auf dem Server); ihre Kopie im Speicher fällt mit weg.
      hideTemplate(tpl.file);
      const copy = builtinSlotOf(tpl);
      if (copy !== currentSlot) deleteSave(copy);
      setTemplates((t) => t.filter((b) => b.file !== slot));
    } else deleteSave(slot);
    setSaves(listSaves()); setAsk(null);
  };
  const load = (slot: string) => run(slot, () => onLoad(slot));
  const loadTemplate = (b: BuiltinSave) => run(b.file, async () => {
    setErr(null);
    try { await onLoad(await importBuiltinSave(b)); } catch (e) { setErr(e instanceof Error ? e.message : 'Laden fehlgeschlagen'); }
  });
  /** Laden-Knopf: bleibt mit Ladekreis gesperrt, bis das Spiel wirklich geladen ist. */
  const loadBtn = (key: string, onClick: () => void, wide = false) => (
    <button className={`b3 b3-primary svb-btn${wide ? ' svb-btn-full' : ''}${busy === key ? ' is-loading' : ''}`} disabled={busy !== null} aria-busy={busy === key} onClick={onClick}>
      {busy === key ? <><span className="svb-spin" aria-hidden />Lädt …</> : 'Laden'}
    </button>
  );
  const actionsOf = (it: Item) => {
    const s = it.own ?? { slot: it.key, ironman: false, name: it.name };
    const asking = ask?.slot === s.slot ? ask.kind : null;
    if (asking) return (
      <>
        <span className="svb-ask">{asking === 'del' ? 'Wirklich löschen?' : 'Überschreiben?'}</span>
        <button className={`b3 svb-btn-yn ${asking === 'del' ? 'b3-danger' : 'b3-primary'}`}
          onClick={() => (asking === 'del' ? del(s.slot) : onSave?.(s.slot, name || s.name))}>Ja</button>
        <button className="b3 svb-btn-yn" onClick={() => setAsk(null)}>Nein</button>
      </>
    );
    return (
      <>
        {it.tpl ? loadBtn(it.key, () => void loadTemplate(it.tpl!))
          : mode === 'save'
          // Ironman-Stände (game/ironman.ts) schreibt nur ihr eigenes Spiel.
          ? <button className="b3 b3-primary svb-btn" disabled={!!s.ironman && s.slot !== currentSlot}
            onClick={() => setAsk({ slot: s.slot, kind: 'over' })}>Überschreiben</button>
          : loadBtn(s.slot, () => void load(s.slot))}
        <button className="b3 svb-btn" disabled={busy !== null || (s.slot === currentSlot && mode === 'save')}
          onClick={() => setAsk({ slot: s.slot, kind: 'del' })}>Löschen</button>
      </>
    );
  };

  // --- Waagerechtes Blättern: Pfeile oben, Leiste unten (Daumen folgt dem Bildlauf) ---
  const rowRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ left: 0, frac: 1, first: 1, last: 0 });
  const measure = useCallback(() => {
    const el = rowRef.current;
    if (!el) return;
    const cards = [...el.querySelectorAll<HTMLElement>('.svb-card')];
    const l = el.scrollLeft, r = l + el.clientWidth;
    const vis = cards.map((c, i) => [i, c.offsetLeft - el.offsetLeft, c.offsetWidth] as const).filter(([, x, w]) => x + w / 2 >= l && x + w / 2 <= r + 1);
    const max = Math.max(1, el.scrollWidth - el.clientWidth);
    setView({ left: el.scrollWidth > el.clientWidth ? l / max : 0, frac: Math.min(1, el.clientWidth / Math.max(1, el.scrollWidth)),
      first: vis.length ? vis[0][0] + 1 : 0, last: vis.length ? vis[vis.length - 1][0] + 1 : 0 });
  }, []);
  // Neuester Stand steht links: beim Öffnen und wenn die Vorlagen nachkommen, an den Anfang.
  const touched = useRef(false);
  useLayoutEffect(() => {
    const el = rowRef.current;
    if (el && !touched.current) el.scrollLeft = 0;
    measure();
  }, [measure, items.length]);
  useEffect(() => { window.addEventListener('resize', measure); return () => window.removeEventListener('resize', measure); }, [measure]);
  const step = (dir: 1 | -1) => {
    touched.current = true;
    const el = rowRef.current;
    const card = el?.querySelector<HTMLElement>('.svb-card');
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 22), behavior: 'smooth' });
  };
  // Mausrad blättert waagerecht (die Reihe hat keinen senkrechten Bildlauf). Eigener, nicht passiver
  // Hörer, damit preventDefault greift; Zeilen-/Seiten-Schritte (Firefox) in Pixel umgerechnet.
  const hasRow = items.length > 0;
  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? el.clientWidth : 1;
      const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
      if (!d || el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      touched.current = true;
      el.scrollLeft += d;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [hasRow]);
  // Daumen der Leiste mit der Maus ziehen.
  const drag = useRef<{ x: number; left: number } | null>(null);
  const onThumbDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = rowRef.current;
    if (!el) return;
    e.stopPropagation(); e.preventDefault();
    touched.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, left: el.scrollLeft };
  };
  const onThumbMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = rowRef.current, d = drag.current;
    const bar = e.currentTarget.parentElement;
    if (!el || !d || !bar) return;
    // Bildschirm-Pixel (das Fenster ist skaliert), deshalb über getBoundingClientRect.
    const free = bar.getBoundingClientRect().width - e.currentTarget.getBoundingClientRect().width;
    const max = el.scrollWidth - el.clientWidth;
    if (free > 0) el.scrollLeft = d.left + ((e.clientX - d.x) / free) * max;
  };
  const onThumbUp = () => { drag.current = null; };
  // Leiste: Klick springt an die Stelle.
  const onTrack = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = rowRef.current;
    if (!el || e.target !== e.currentTarget) return;
    touched.current = true;
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    el.scrollTo({ left: f * (el.scrollWidth - el.clientWidth), behavior: 'smooth' });
  };
  const atStart = view.left <= 0.001, atEnd = view.frac >= 1 || view.left >= 0.999;
  const emptyText = mode === 'save' ? 'Noch keine Spielstände – oben neu speichern.'
    : tplMissing === 'desktop' ? 'Noch keine Spielstände.'
    : tplMissing === 'unreachable' ? 'Noch keine eigenen Spielstände. Test-Vorlagen sind gerade nicht erreichbar (offline?).'
    : 'Noch keine Spielstände.';

  return (
    <div className={`svb svb-${mode}`} role="dialog" aria-label={mode === 'save' ? 'Spiel speichern' : 'Spiel laden'} onClick={(e) => e.stopPropagation()}>
      <header className="svb-head">
        <h2 className="svb-title">{mode === 'save' ? 'Spiel speichern' : 'Spiel laden'}</h2>
        <span className="svb-count">{items.length === 1 ? '1 Spielstand' : `${items.length} Spielstände`}</span>
        <span className="svb-nav">
          <button className="b3 svb-arr svb-arr-l" aria-label="Neuere Spielstände" disabled={atStart} onClick={() => step(-1)} />
          <button className="b3 svb-arr svb-arr-r" aria-label="Ältere Spielstände" disabled={atEnd} onClick={() => step(1)} />
        </span>
        <button className="b3 svb-close" disabled={busy !== null} onClick={onClose}>{closeLabel}</button>
      </header>
      <div className="svb-body">
        {mode === 'save' && (
          <section className="svb-new">
            <div className="svb-sec">Neuer Spielstand</div>
            <div className="svb-new-row">
              <input className="svb-input" placeholder="Name des Spielstands (optional)" maxLength={60}
                value={name} onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && onSave) onSave(nextFreeSlot(), name); }} />
              <button className="b3 b3-primary svb-btn-wide" onClick={() => onSave?.(nextFreeSlot(), name)}>Neu speichern</button>
            </div>
          </section>
        )}
        {items.length === 0 ? (
          <div className="svb-empty">{emptyText}</div>
        ) : (
          <div className="svb-list" ref={rowRef} onScroll={measure} onPointerDown={() => { touched.current = true; }}>
            {items.map((it, i) => (
              <SaveCardView key={it.key} it={it} sel={it.key === selKey} onPick={() => setPick(it.key)}
                tag={it.key === currentSlot ? 'Aktuell' : i === 0 && !currentSlot && it.own ? 'Zuletzt gespielt' : undefined}
                actions={actionsOf(it)} />
            ))}
          </div>
        )}
        <div className="svb-track">
          <div className="svb-hint"><span>Neuester</span><i aria-hidden /><span>Ältester</span></div>
          <div className="svb-bar" onClick={onTrack}>
            <div className="svb-thumb" onPointerDown={onThumbDown} onPointerMove={onThumbMove} onPointerUp={onThumbUp} onPointerCancel={onThumbUp} style={{ width: `${view.frac * 100}%`, left: `${view.left * (1 - view.frac) * 100}%` }} />
          </div>
          <div className="svb-pos">{items.length ? `${view.first}–${view.last} von ${items.length}` : ''}</div>
        </div>
        {err && <div className="svb-err">{err}</div>}
      </div>
    </div>
  );
}
