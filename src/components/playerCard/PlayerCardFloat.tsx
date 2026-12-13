// =============================================================================
// Spieler-Infokarte als schwebendes Fenster (Wunsch Pascal, Vorbild EA Fussball Manager)
//  - <PlayerInfoButton p={…} />: kleines i zwischen Gesicht und Name in Spielerlisten;
//    Hover öffnet die Karte nach dem Ladekreis (ui/hoverRing.ts), Fokus sofort; Verlassen
//    schließt sie, Tippen schaltet um.
//  - useDelayedPlayerCard(gesperrt): Hover mit Ladekreis (Aufstellung: Karten auf dem Feld
//    und der Bank); Drücken/Ziehen schließt sofort und öffnet nie.
// Die Karte hängt per Portal an <body>, ist so groß wie ihr Inhalt, wächst mit der UI-Skalierung (ui/floating.ts),
// liegt neben dem Auslöser und ragt nie aus dem Bildschirm (sonst kleiner skaliert).
// Sie ist reine Anzeige (`pointer-events: none`), damit sie nie den Hover stört.
// Immer nur eine Karte offen.
// =============================================================================
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPE, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Player } from '../../types';
import Icon from '../Icon';
import { useClubProfile } from '../club/ClubLink';
import { fitScale, placeBeside } from '../../ui/floating';
import PlayerInfoCard from './PlayerInfoCard';
import { cancelRest, claimHover, restAt } from '../../ui/hoverRing';

/** Schließt die gerade offene Karte (nur eine zur Zeit). */
let closeActive: (() => void) | null = null;
function claim(close: () => void) {
  if (closeActive && closeActive !== close) closeActive();
  closeActive = close;
}
function release(close: () => void) { if (closeActive === close) closeActive = null; }

/** Die Karte am Auslöser `anchor`; schließt bei Esc, Scrollen, Größenänderung und jedem Klick. */
export function PlayerCardPortal({ p, anchor, onClose }: { p: Player; anchor: HTMLElement; onClose: () => void }) {
  const g = useClubProfile()?.game;
  const [pos, setPos] = useState<{ left: number; top: number; s: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // Erst unsichtbar ohne Skalierung messen, dann neben den Auslöser setzen.
  useLayoutEffect(() => {
    const card = box.current?.firstElementChild as HTMLElement | null;
    const w = card?.offsetWidth || 760, h = card?.offsetHeight || 460;
    const s = fitScale(w, h, 8);
    const { left, top } = placeBeside(anchor.getBoundingClientRect(), w * s, h * s);
    setPos({ left, top, s });
  }, [anchor, p.id]);
  useEffect(() => {
    claim(onClose);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    // Klick auf den Auslöser selbst regelt dieser (Tippen schaltet um)
    const onDown = (e: PointerEvent) => { if (!anchor.contains(e.target as Node)) onClose(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('pointerdown', onDown, true);
    return () => {
      release(onClose);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('pointerdown', onDown, true);
    };
  }, [onClose, anchor]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    // Immer die angehobene Schrift (Wunsch Pascal 13.12.2026), unabhängig von der Einstellung „Schrift anheben“
    // (data-fs, 34-compact-fonts.css + 28-playercard.css: Karte 980 × 960).
    <div ref={box} className="pc-float" data-fs="lift" role="tooltip" aria-label={`Infokarte ${p.fullName}`}
      style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, transform: `scale(${pos?.s ?? 1})`, visibility: pos ? 'visible' : 'hidden' }}>
      <PlayerInfoCard p={p} g={g} />
    </div>,
    document.body,
  );
}

/** Info-Knopf für Spielerzeilen: zwischen Gesicht und Name setzen. */
export function PlayerInfoButton({ p, className }: { p: Player; className?: string }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => { cancelRest(btn); setOpen(false); }, []);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  // Maustaste gedrückt = es wird gerade gezogen → nicht öffnen
  const hoverIn = (e: React.MouseEvent) => { if (claimHover(e.nativeEvent) && !open && !e.buttons) restAt(btn, e.clientX, e.clientY, () => setOpen(true)); };
  return (
    <>
      <button ref={btn} type="button" className={`pc-ibtn${open ? ' open' : ''}${className ? ` ${className}` : ''}`}
        aria-label={`Infokarte ${p.fullName}`} aria-expanded={open}
        onMouseEnter={hoverIn} onMouseMove={hoverIn}
        onMouseLeave={close}
        onFocus={() => setOpen(true)} onBlur={close}
        // Kein Ziehen/Profil der Zeile auslösen; Tippen (Touch) schaltet die Karte um
        onPointerDown={stop} onMouseDown={stop}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpen((o) => !o); }}>
        <Icon name="info" size={15} title="Infokarte" />
      </button>
      {open && btn.current && <PlayerCardPortal p={p} anchor={btn.current} onClose={close} />}
    </>
  );
}

/**
 * Info-Knopf für Zeilen ohne vollen Spieler (Weltspieler im Spielerpool, Wunsch Pascal: Info-Knopf
 * für alle Spieler): `resolve` legt den Spieler erst beim Öffnen an (z. B. `worldPreviewPlayer`).
 */
export function PlayerInfoButtonLazy({ resolve, name, className }: { resolve: () => Player | undefined; name: string; className?: string }) {
  const btn = useRef<HTMLButtonElement>(null);
  const [p, setP] = useState<Player | null>(null);
  const close = useCallback(() => { cancelRest(btn); setP(null); }, []);
  const open = () => setP(resolve() ?? null);
  const hoverIn = (e: React.MouseEvent) => { if (claimHover(e.nativeEvent) && !p && !e.buttons) restAt(btn, e.clientX, e.clientY, open); };
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <>
      <button ref={btn} type="button" className={`pc-ibtn${p ? ' open' : ''}${className ? ` ${className}` : ''}`}
        aria-label={`Infokarte ${name}`} aria-expanded={!!p}
        onMouseEnter={hoverIn} onMouseMove={hoverIn} onMouseLeave={close}
        onFocus={open} onBlur={close} onPointerDown={stop} onMouseDown={stop}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); if (p) close(); else open(); }}>
        <Icon name="info" size={15} title="Infokarte" />
      </button>
      {p && btn.current && <PlayerCardPortal p={p} anchor={btn.current} onClose={close} />}
    </>
  );
}

/**
 * Hover mit Ladekreis (Aufstellung: Spieler auf dem Feld/der Bank). `bind(p)` an das Element
 * hängen; `blocked` (z. B. während des Ziehens) schließt sofort und verhindert das Öffnen.
 */
export function useDelayedPlayerCard(blocked: boolean): { bind: (p?: Player) => Record<string, unknown>; card: ReactNode } {
  const [cur, setCur] = useState<{ p: Player; el: HTMLElement } | null>(null);
  const owner = useRef<HTMLElement | null>(null);
  const cancel = useCallback(() => { if (owner.current) cancelRest(owner.current); owner.current = null; setCur(null); }, []);
  useEffect(() => { if (blocked) cancel(); }, [blocked, cancel]);
  useEffect(() => () => { if (owner.current) cancelRest(owner.current); }, []);
  const hover = (p: Player) => (e: RPE<HTMLElement>) => {
    if (blocked || e.pointerType !== 'mouse' || e.buttons || !claimHover(e.nativeEvent)) return;
    const el = e.currentTarget;
    if (cur?.el === el) return;
    owner.current = el;
    restAt(el, e.clientX, e.clientY, () => setCur({ p, el }));
  };
  const bind = (p?: Player) => (!p ? {} : {
    onPointerEnter: hover(p),
    onPointerMove: hover(p),
    onPointerLeave: cancel,
    onPointerDownCapture: cancel,
  });
  const card = cur && !blocked ? <PlayerCardPortal p={cur.p} anchor={cur.el} onClose={cancel} /> : null;
  return { bind, card };
}
