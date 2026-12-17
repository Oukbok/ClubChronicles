// =============================================================================
// Bereichskopf (Wunsch Pascal, Vorlage Transfermarkt-Mockup): EINE dunkelblaue Leiste
// unter der Kopfleiste für jeden Hauptbereich – links Zurück/Vor und groß der Name des
// Bereichs, daneben die Unterseiten als Reiter (aktive Seite = helles Rechteck mit
// kleinem Eckenradius, keine Pille), rechts bis zu zwei Kennzahlen (shell/areaFacts.ts)
// und das Datum. Nichts bricht um: reicht die Breite nicht, entfällt zuerst die zweite,
// dann die erste Kennzahl, zuletzt rücken die Reiter enger (`data-fit="tight"`).
// Rechts fest (Wunsch Pascal: nichts springt): `.ah-right` = Suche (shell/search/HeaderSearch.tsx) + Datum,
// außerhalb des eingepassten Teils `.ah-left`. Die Suche steht linksbündig genau unter dem ersten Element
// rechts in der Kopfleiste (Wunsch Pascal 1.12./6.12.: Umschalter Verein/Nationalteam, sonst Kontostand):
// `.ah-right` beginnt an dessen gemessener x-Position, das
// offene Feld wächst nach rechts bis vor das Datum (`--srch-w`).
// CSS: 14-navigation.css (Aufbau), 31-dossier.css (Farben), 33-compact.css (kleine Flächen).
// =============================================================================
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import type { Game } from '../game/state';
import { InfoTip } from '../ui/InfoTip';
import { areaFacts } from './areaFacts';
import { HeaderSearch } from './search/HeaderSearch';
import { MENU_STRUCTURE, type MainCat, type Screen } from './navigation';
import { PROFILE_LABEL, backTopProfile, useProfileStack } from '../ui/profilePage';
import { t, tr } from '../i18n';

export function AreaHead({ g, screen, setScreen, dateLabel, onBack, onForward, menu = MENU_STRUCTURE }: {
  g: Game; screen: Screen; setScreen: (s: Screen) => void; dateLabel?: string;
  onBack?: () => void; onForward?: () => void; menu?: MainCat[];
}) {
  const matched = menu.find((c) => c.dash === screen || c.subs.some((s) => s.screen === screen));
  const cat = matched ?? menu[0];
  const facts = areaFacts(cat.key, g);
  // Profil als Seite offen (ui/profilePage.ts): Name „Spielerprofil“ usw. + Herkunft, Zurück schließt das oberste Profil.
  const profiles = useProfileStack();
  const top = profiles[profiles.length - 1];
  const sub = cat.subs.find((s) => s.screen === screen);
  const here = sub && sub.label !== cat.label ? `${tr(cat.label)} › ${tr(sub.label)}` : tr(cat.label);
  const from = !top ? '' : profiles.length > 1 ? profiles[profiles.length - 2].name : top.mode === 'talk' ? 'Verhandlungstisch' : here;

  // Einpassen (nur `.ah-left`, Suche + Datum stehen fest): `n` = gezeigte Kennzahlen, −1 = keine und Reiter enger. Neu gemessen, sobald sich
  // Bereich, Werte, Datum, Fenstergröße oder die geladenen Schriften ändern.
  const row = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLSpanElement>(null);
  const [bump, setBump] = useState(0);
  // Linke Kante des Umschalters bzw. Kontostands in der Kopfleiste → Breite von `.ah-right`.
  const [anchor, setAnchor] = useState<{ w: number; field: number } | null>(null);
  const measureAnchor = () => {
    const box = right.current?.parentElement;
    // Seit das eigene Wappen oben links steht (PR #207), führt rechts der Umschalter Verein/Nationalteam (falls da),
    // sonst der Kontostand: dessen linke Kante setzt die Suche (Wunsch Pascal: Suche verrutschte nach links).
    const mark = document.querySelector('.hd-bar .hd-right .hd-club > :first-child') ?? document.querySelector('.hd-bar .hd-right .hd-balance');
    const date = right.current?.querySelector<HTMLElement>('.tn-date');
    if (!box || !mark || !date) { if (anchor) setAnchor(null); return; }
    // Die Oberfläche ist skaliert (Bildschirm-px ≠ CSS-px): Abstand in Bildschirm-px messen, in CSS-px umrechnen.
    const r = box.getBoundingClientRect();
    const scale = box.offsetWidth ? r.width / box.offsetWidth : 1;
    const end = r.right - parseFloat(getComputedStyle(box).paddingRight) * scale;
    const w = Math.round(((end - mark.getBoundingClientRect().left) / scale) * 4) / 4;
    const field = w - date.offsetWidth - 14;
    if (w > 0 && (!anchor || anchor.w !== w || anchor.field !== field)) setAnchor({ w, field });
  };
  useLayoutEffect(measureAnchor);
  const sig = `${cat.key}|${anchor?.w ?? ''}|${facts.map((f) => f.label + f.value + (f.suffix ?? '')).join('|')}|${dateLabel ?? ''}|${bump}`;
  const [fit, setFit] = useState({ sig, n: facts.length });
  const n = fit.sig === sig ? fit.n : facts.length;
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth + 1 && n > -1) setFit({ sig, n: n - 1 });
    else if (fit.sig !== sig) setFit({ sig, n });
  });
  useEffect(() => {
    const again = () => setBump((b) => b + 1);
    window.addEventListener('resize', again);
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) again(); }).catch(() => {});
    // Kopfleiste ändert ihre Breite (z. B. Kontostand): Wappen neu messen.
    const hd = document.querySelector('.hd-bar .hd-right');
    const ro = hd && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(again) : null;
    if (hd) ro?.observe(hd);
    return () => { alive = false; ro?.disconnect(); window.removeEventListener('resize', again); };
  }, []);

  return (
    <nav className="top-nav sub-only area-head" aria-label={`Bereich ${cat.label}`}>
      <div className="tn-sub" data-fit={n < 0 ? 'tight' : undefined}>
       <div className="ah-left" ref={row}>
        {/* Zurück/Vorwärts (je bis zu 20 Seiten, Alt+←/→); ausgegraut ohne Verlauf, z. B. nach Zeitlauf. */}
        {top ? (
          <span className="tn-hist">
            <button className="tn-back" onClick={backTopProfile} title={t('Zurück: {0} (Esc)', from)} aria-label="Zurück">
              <Icon name="navPrev" size={18} />
            </button>
            <button className="tn-back tn-fwd" disabled title="Keine nächste Seite" aria-label="Vorwärts">
              <Icon name="navNext" size={18} />
            </button>
          </span>
        ) : (
        <span className="tn-hist">
          <button className="tn-back" disabled={!onBack} onClick={onBack} title={onBack ? 'Zurück zur vorherigen Seite (Alt+←)' : 'Keine vorherige Seite'} aria-label="Zurück">
            <Icon name="navPrev" size={18} />
          </button>
          <button className="tn-back tn-fwd" disabled={!onForward} onClick={onForward} title={onForward ? 'Vorwärts (Alt+→)' : 'Keine nächste Seite'} aria-label="Vorwärts">
            <Icon name="navNext" size={18} />
          </button>
        </span>
        )}
        <span className="ah-name">{top ? PROFILE_LABEL[top.kind] : cat.label}</span>
        {top && <span className="ah-from">aus <b>{from}</b></span>}
        {!top && <span className="ah-tabs">
          {cat.subs.map((s) => (
            <button key={s.screen} className={`tn-sub-item ${screen === s.screen ? 'active' : ''}`} data-popup={s.screen === 'chronicle' ? '' : undefined} aria-current={screen === s.screen ? 'page' : undefined} onClick={() => setScreen(s.screen)}>
              <span>{s.label}</span>
            </button>
          ))}
        </span>}
        <span className="ah-fill" />
        {!top && facts.slice(0, Math.max(0, n)).map((f) => (
          <span key={f.label} className="ah-fact">
            <span className="ah-fact-l">{f.label}</span>
            <b>{f.value}</b>
            {f.suffix && <span className="ah-fact-l">{f.suffix}</span>}
            {f.infoKey && <InfoTip k={f.infoKey} />}
          </span>
        ))}
       </div>
        {/* Suche (unter dem Wappen) + Datum mit fester Breite: springen nie, egal welche Kennzahlen gerade passen */}
        <span className={`ah-right${anchor ? ' at-crest' : ''}`} ref={right}
          style={anchor ? { width: anchor.w, ['--srch-w' as string]: `${anchor.field}px` } : undefined}>
          <HeaderSearch g={g} setScreen={setScreen} />
          <span className="tn-date">{dateLabel ?? ''}</span>
        </span>
      </div>
    </nav>
  );
}
