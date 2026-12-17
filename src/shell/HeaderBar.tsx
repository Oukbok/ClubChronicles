// Kopfleiste des laufenden Spiels: Logo, Hauptnavigation, Kontostand, Zahnrad-Menü und
// der Weiter-Knopf (feste Breite in allen Zuständen, CSS 18-header.css).
import { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n';
import ClubCrest from '../components/ClubCrest';
import Icon from '../components/Icon';
import type { OwnMatchInfo } from '../game/ownMatch';
import type { Game } from '../game/state';
import { fmtBalance } from '../ui/format';
import { MENU_STRUCTURE, Screen, type MainCat } from './navigation';
import { CountryFlag, NatFlag } from '../components/competition/CountryFlag';
import { divisionTitle } from '../engine/leagues';
import { homeCountryKey, homeCountryOf } from '../game/state';
import { COUNTRY_BY_CC } from '../data/world/countries';
import { natName } from '../game/national/nationalGame';
import type { AppSettings } from '../engine/save';
import { personOf } from '../game/person';
import { setBackdropArea, setBackdropEra } from '../ui/backdrop';

export interface HeaderMenu {
  settings: () => void; wiki: () => void; achievements: () => void;
  save: () => void; load: () => void; exit: () => void;
  /** Ironman (game/ironman.ts): kein Laden, Verlassen speichert selbst. */
  ironman?: boolean;
}

export function HeaderBar({ g, settings, onSettings, screen, setScreen, saveMsg, menu, running, seasonOver, due, prematchOn, mustRead,
  onOpenPrematch, onQuickSim, onStartText, onReadMail, onContinue, cats = MENU_STRUCTURE, view = 'club', natCode, onView, natOnly, hotseat }: {
  g: Game; settings: AppSettings; onSettings: (s: AppSettings) => void; screen: Screen; setScreen: (s: Screen) => void; saveMsg: string; menu: HeaderMenu;
  running: boolean; seasonOver: boolean; due: OwnMatchInfo | null; prematchOn: boolean; mustRead: boolean;
  onOpenPrematch: () => void; onQuickSim: () => void; onStartText: () => void; onReadMail: () => void; onContinue: () => void;
  /** Menü der Ansicht (shell/navigation.tsx `menuFor`), Ansicht und Nation des Nationaltrainers. */
  cats?: MainCat[]; view?: 'club' | 'national'; natCode?: string; onView?: (v: 'club' | 'national') => void;
  /** Nur Nationaltrainer (game/national/nationalOnly.ts): Nation (auch zwischen zwei Ämtern) – kein Verein, kein Kontostand. */
  natOnly?: string;
  /** Hot Seat (game/hotseat.ts): alle Menschen + Zug weitergeben (nur bei stehender Zeit). */
  hotseat?: { roster: { id: string; name: string; clubId: string; active: boolean }[]; onPass: (id: string) => void };
}) {
  const myClub = g.clubs[g.managedClubId];
  const league = natOnly === undefined && myClub ? ownLeague(g) : null;
  // Das Zahnrad-Menü öffnet/schließt NUR per Klick (kein Hover); Klick außerhalb schließt es.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);
  useEffect(() => { if (running) setMenuOpen(false); }, [running]);
  const pick = (fn: () => void) => () => { setMenuOpen(false); fn(); };
  // Hot Seat: Liste „Zug weitergeben“ (öffnet per Klick, Klick außerhalb schließt).
  const [turnOpen, setTurnOpen] = useState(false);
  const turnRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!turnOpen) return;
    const onDocClick = (e: MouseEvent) => { if (turnRef.current && !turnRef.current.contains(e.target as Node)) setTurnOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [turnOpen]);
  useEffect(() => { if (running) setTurnOpen(false); }, [running]);
  const meHs = hotseat?.roster.find((r) => r.active);
  // Aktive Hauptkategorie für die Navigation.
  const navMatched = cats.find((c) => c.dash === screen || c.subs.some((s) => s.screen === screen));
  // Hintergrundfoto je Bereich und Epoche (ui/backdrop.ts, heller Look 38-sapphire.css). Seiten außerhalb
  // des Menüs behalten das Bild des zuletzt besuchten Bereichs.
  useEffect(() => { if (navMatched) setBackdropArea(navMatched.key.replace(/^nt-/, '')); }, [navMatched?.key]);
  const gameYear = new Date(g.calendar.currentDate).getUTCFullYear();
  useEffect(() => { setBackdropEra(settings.backdropEra, gameYear); }, [settings.backdropEra, gameYear]);
  // Abstieg aus der untersten Liga ohne neuen Verein: der Saisonwechsel führt zum Abschluss-Bildschirm (game/relegationGame.ts).
  const ends = seasonOver && personOf(g).career?.releg?.season === g.season && !personOf(g).career.pendingMove && !personOf(g).career.offers?.length;
  const hdrBtnLabel = seasonOver ? (ends ? 'Abschluss' : 'Neue Saison') : running ? 'Pause' : 'Weiter';

  return (
    <header className={`hd-bar ${screen === 'dashboard' ? 'hd-bar--zentrale' : ''}`}>
      {/* Oben links Wappen + Name des eigenen Vereins statt eines Spielnamens (Wunsch Pascal 6.12.2026);
          reiner Nationaltrainer: Flagge + Nation. */}
      <div className="hd-logo" title={natOnly !== undefined ? (natOnly ? `Nationalteam ${natName(natOnly)}` : 'Ohne Amt') : myClub?.name}>
        {natOnly !== undefined ? <>
          {natOnly ? <NatFlag nat={natOnly} height={44} /> : null}
          <span className="hd-logo-name">{natOnly ? natName(natOnly) : 'Ohne Amt'}</span>
        </> : myClub ? <>
          <ClubCrest club={myClub} size={76} />
          <span className="hd-logo-text">
            <span className="hd-logo-name">{myClub.name}</span>
            {/* Darunter klein Flagge + Liga des Vereins (Wunsch Pascal 6.12.2026), Klick auf die Liga führt zur Ligaseite, auf die Flagge zum Länderprofil. */}
            {league && <button type="button" className="hd-logo-league" title={`${league.name} – zur Tabelle`} onClick={() => setScreen('table')}>
              <CountryFlag country={league.country} height={14} />
              <span>{league.name}</span>
            </button>}
          </span>
        </> : null}
      </div>

      <nav className="hd-nav">
        {cats.map((cat) => (
          <button key={cat.key} className={`hd-nav-item ${navMatched && cat.key === navMatched.key ? 'active' : ''}`} onClick={() => setScreen(cat.dash)}>
            {cat.label}
          </button>
        ))}
      </nav>

      {/* Rechter Block: Verein, Kontostand, Einstellungen, Weiter */}
      <div className="hd-right">
        {saveMsg && <span className="save-toast">{saveMsg}</span>}
        {/* Suche: jetzt im Bereichskopf links neben dem Datum (shell/AreaHead.tsx, Wunsch Pascal) */}
        {natOnly !== undefined ? null : natCode && onView ? <>
          {/* Umschalter Verein ↔ Nationalteam (Wunsch Pascal): die gerade nicht gewählte Seite ist ausgegraut, bei Hover in Farbe. */}
          <button type="button" className={`hd-club hd-switch ${view === 'club' ? 'on' : 'off'}`} title={view === 'club' ? myClub.name : `Zur Ansicht ${myClub.name}`}
            aria-pressed={view === 'club'} onClick={() => onView('club')}>
            <ClubCrest club={myClub} size={60} />
            <span className="hd-club-name">{myClub.name}</span>
          </button>
          <button type="button" data-nocountry className={`hd-nat hd-switch ${view === 'national' ? 'on' : 'off'}`} title={view === 'national' ? `Nationalteam ${natName(natCode)}` : `Zur Ansicht Nationalteam ${natName(natCode)}`}
            aria-pressed={view === 'national'} onClick={() => onView('national')}>
            <NatFlag nat={natCode} height={30} />
            <span className="hd-club-name">{natName(natCode)}</span>
          </button>
        </> : null}
        {hotseat && meHs && <>
          <div className="hd-turn" ref={turnRef}>
            <button type="button" className="hd-turn-btn" disabled={running} aria-haspopup="true" aria-expanded={turnOpen}
              title={running ? 'Zug weitergeben geht nur bei stehender Zeit' : 'Zug an einen anderen Manager weitergeben'} onClick={() => setTurnOpen((o) => !o)}>
              <Icon name="person" size={22} /><span className="hd-turn-lbl">Am Zug</span><span translate="no">{meHs.name}</span>
            </button>
            {turnOpen && (
              <div className="menu-dropdown hd-turn-menu" role="menu">
                {hotseat.roster.filter((r) => !r.active).map((r) => (
                  <button key={r.id} className="menu-dd-item" role="menuitem" onClick={() => { setTurnOpen(false); hotseat.onPass(r.id); }}>
                    {g.clubs[r.clubId] ? <ClubCrest club={g.clubs[r.clubId]} size={26} /> : null}
                    <span>Zug an <span translate="no">{r.name}</span></span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <span className="hd-sep" aria-hidden="true" />
        </>}
        {natOnly === undefined && <>{natCode && onView ? <span className="hd-sep" aria-hidden="true" /> : null}
        <div className="hd-balance">
          <span className="hd-balance-ico"><Icon name="finances" /></span>
          <span className="hd-balance-lbl">Kontostand:</span>
          <span className={`hd-balance-val ${myClub.finances.balance < 0 ? 'neg' : 'pos'}`}>{fmtBalance(myClub.finances.balance)}</span>
        </div></>}
        <span className="hd-sep" aria-hidden="true" />
        <div className="hdr-menu" ref={menuRef}>
          <button className="hd-gear" aria-haspopup="true" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)} title="Menü & Einstellungen">
            <Icon name="settings" />
          </button>
          {menuOpen && (
            <div className="menu-dropdown" role="menu">
              <button className="menu-dd-item" role="menuitem" onClick={pick(menu.settings)}><Icon name="settings" /> <span>Einstellungen</span></button>
              <button className="menu-dd-item" role="menuitem" onClick={pick(menu.wiki)}><Icon name="wiki" /> <span>Wiki / Spielhilfe</span></button>
              <button className="menu-dd-item" role="menuitem" onClick={pick(menu.achievements)}><Icon name="trophy" /> <span>Erfolge</span></button>
              <div className="menu-dd-sep" />
              <button className="menu-dd-item" role="menuitem" onClick={pick(menu.save)}><Icon name="save" /> <span>Speichern</span></button>
              {!menu.ironman && <button className="menu-dd-item" role="menuitem" onClick={pick(menu.load)}><Icon name="loadGame" /> <span>Laden</span></button>}
              <div className="menu-dd-sep" />
              <button className="menu-dd-item" role="menuitem" onClick={pick(() => { if (confirm(tr(menu.ironman ? 'Zurück zum Hauptmenü? Das Spiel wird vorher gespeichert.' : 'Zurück zum Hauptmenü? Nicht gespeicherter Fortschritt geht verloren.'))) menu.exit(); })}>
                <Icon name="mainmenu" /> <span>Hauptmenü</span>
              </button>
              <button className="menu-dd-item danger" role="menuitem" onClick={pick(() => { if (confirm(tr(menu.ironman ? 'Spiel beenden? Das Spiel wird vorher gespeichert.' : 'Spiel wirklich beenden? Nicht gespeicherter Fortschritt geht verloren.'))) menu.exit(); })}>
                <Icon name="quit" /> <span>Spiel beenden</span>
              </button>
            </div>
          )}
        </div>
        <span className="hd-sep" aria-hidden="true" />
        {due && prematchOn ? (
          <button className="hd-continue pm-next" onClick={onOpenPrematch} title="Vorschau öffnen und Spielart wählen">
            <span className="hd-continue-ico" aria-hidden="true"><Icon name="matchball" size={34} /></span>
            <span className="hd-continue-txt"><span className="hd-continue-lbl">Nächstes Spiel</span></span>
          </button>
        ) : due ? (
          <div className="hd-match-btns">
            <button className="hd-continue compact" onClick={onQuickSim} title="Sofortiges Ergebnis">
              <span className="hd-continue-ico" aria-hidden="true"><Icon name="skip" size={34} /></span>
              <span className="hd-continue-lbl">Schnell simulieren</span>
            </button>
            <button className="hd-continue compact text" onClick={onStartText} title="Spiel im Textmodus verfolgen und eingreifen">
              <span className="hd-continue-ico" aria-hidden="true"><Icon name="matchball" size={34} /></span>
              <span className="hd-continue-lbl">Textmodus</span>
            </button>
          </div>
        ) : mustRead ? (
          <button className="hd-continue mail" onClick={onReadMail} title="Bitte überprüfe deine Nachrichten – eine Entscheidung ist offen.">
            <span className="hd-continue-ico" aria-hidden="true">
              <Icon name="mail" size={44} />
            </span>
            <span className="hd-continue-txt"><span className="hd-continue-lbl long">Nachrichten</span></span>
          </button>
        ) : (
          <button className={`hd-continue ${running ? 'running' : ''} ${seasonOver ? 'season' : ''}`} onClick={onContinue}
            title={seasonOver ? (ends ? 'Karrierebilanz ansehen' : 'Nächste Saison starten') : 'Leertaste'}>
            <span className="hd-continue-ico" aria-hidden="true">
              {running ? (
                <svg viewBox="0 0 24 24" width="38" height="38"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="45" height="45"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
              )}
            </span>
            <span className="hd-continue-txt"><span className="hd-continue-lbl" data-tx="season">{hdrBtnLabel}</span></span>
          </button>
        )}
      </div>
    </header>
  );
}

/** Liga des eigenen Vereins für die Kopfleiste: Land (Flagge) + Name ohne vorangestellten Ländernamen. */
function ownLeague(g: Game): { country: string; name: string } | null {
  const pd = g.leagues?.playerDivision;
  if (!pd || !g.table?.rows.some((r) => r.clubId === g.managedClubId)) return null;
  const country = pd.tier === 101 || pd.tier === 102 ? 'DDR' : homeCountryKey(g);
  const title = divisionTitle(pd);
  const label = COUNTRY_BY_CC[homeCountryOf(g)]?.name ?? country;
  const name = [label, country].reduce((t, p) => t.startsWith(`${p} `) ? t.slice(p.length + 1) : t, title);
  return { country, name };
}
