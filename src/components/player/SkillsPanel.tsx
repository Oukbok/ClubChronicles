// Block „Fähigkeiten“ links unten im Spielerprofil (Vorbild EA Fussball Manager): alle Attribute
// in zwei Spalten nach Gruppen, Wert rechts (monochrom). Für die gewählte Position wichtige
// Attribute farbig, Name und Wert (dunkelgrün = Schlüsselattribut, hellgrün = wichtig; Engine-Gewichte
// `weightsFor`); Werte ohne Einfluss auf die Position grau (Wunsch Pascal). Trendpfeil = Veränderung seit der vorletzten Bewertung, Hütchen = Schwerpunkt
// des laufenden Wochentrainings (eigener Kader). Schalter: nur wichtige Attribute bzw.
// Trainingsfortschritt seit der ältesten Momentaufnahme.
import { useLayoutEffect, useRef, useState } from 'react';
import type { Player, Position } from '../../types';
import { attrSpan, isEstimated, type Span } from '../../game/knowledge';
import { EstValue } from '../EstValue';
import Icon from '../Icon';
import { RestTip } from '../../ui/RestTip';
import { ATTR_TIP } from '../../data/profileTips';
import { GK_GROUP, GROUPS, attrTiers, sortedKeys, type AttrKey } from './shared';
import { attrChanges } from './profileData';
import { attrLabel } from '../../data/attrNames';

const G = Object.fromEntries(GROUPS.map((g) => [g.title, g])) as Record<string, (typeof GROUPS)[number]>;

/** Gruppen auf Spalten verteilt (Torwart: Torwartgruppe vorn). */
function columns(p: Player, pos: Position) {
  const gk = p.naturalPosition === 'TW' || pos === 'TW';
  // Torwart: sieben Gruppen → drei Spalten, damit alles ohne Scrollen sichtbar bleibt
  return gk
    ? [[GK_GROUP, G.Ballbehandlung, G.Standards], [G.Mental, G.Offensive], [G.Physis, G.Defensive]]
    : [[G.Ballbehandlung, G.Offensive, G.Defensive, G.Standards], [G.Mental, G.Physis]];
}

export default function SkillsPanel({ p, pos, attr, onAttr }: {
  /** Position aus dem Profil-Kopf/Spielfeld (Auswahlfeld „für“ entfernt, Wunsch Pascal 12/2026). */
  p: Player; pos: Position;
  /** Im Reiter Entwicklung gezeigte Fähigkeit (Zeile umrandet). */
  attr?: string;
  /** Klick auf eine Fähigkeit: im Reiter Entwicklung zeigen (fehlt bei fremden Spielern). */
  onAttr?: (k: AttrKey) => void;
}) {
  const [progress, setProgress] = useState(false);
  const tiers = attrTiers(pos);
  // Fremde Spieler (Sicht aus game/knowledge.ts): Spannen, keine Verläufe (die verrieten wahre Werte).
  const est = isEstimated(p);
  const ch = est ? { recent: {}, since: {}, sinceLabel: '' } as ReturnType<typeof attrChanges> : attrChanges(p);
  const hasProgress = !!ch.sinceLabel && Object.keys(ch.since).length > 0;
  const showProg = progress && hasProgress;

  const colsRef = useFitRows([p.id, pos, showProg]);
  return (
    <section className="pp2-skills">
      <div className="pp2-skills-head">
        <h3 className="pp2-h">Fähigkeiten</h3>
      </div>

      <div ref={colsRef} className={`pp2-skill-cols${columns(p, pos).length > 2 ? ' three' : ''}${est ? ' est' : ''}`}>
        {columns(p, pos).map((col, ci) => (
          <div key={ci} className="pp2-skill-col">
            {col.map((grp) => {
              const keys = sortedKeys(grp.keys);
              if (!keys.length) return null;
              return (
                <div key={grp.title} className="pp2-sgroup">
                  <div className="pp2-sgt">{grp.title}</div>
                  {keys.map((k) => <SkillRow key={k} k={k} v={attrSpan(p, k)} tier={tiers.get(k)}
                    trend={ch.recent[k]} prog={showProg ? (ch.since[k] ?? 0) : undefined}
                    on={attr === k} onClick={onAttr ? () => onAttr(k) : undefined} />)}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="pp2-skills-foot">
        <div className="pp-legend">
          <span className="pp2-lg-core">sehr wichtig für {pos}</span>
          <span className="pp2-lg-use">wichtig</span>
          <span className="pp2-lg-none">grau: ohne Einfluss auf {pos}</span>
          {est ? <span>Werte geschätzt (Kenntnis deines Stabs)</span> : <span><Icon name="trendUp" size={12} className="pp2-trend up" />seit letzter Bewertung</span>}
        </div>
        {hasProgress && (
          <label className="pp2-check" title={`Veränderung seit „${ch.sinceLabel}“`}>
            <input type="checkbox" checked={progress} onChange={(e) => setProgress(e.target.checked)} />
            Trainingsfortschritt zeigen
          </label>
        )}
      </div>
    </section>
  );
}

function SkillRow({ k, v, tier, trend, prog, on, onClick }: {
  k: AttrKey; v: Span; tier?: 'core' | 'use'; trend?: number; prog?: number; on?: boolean; onClick?: () => void;
}) {
  return (
    // Erklärung nach 1 s Stillstand über der Zeile (Wunsch Pascal 12/2026, statt „i“);
    // Klick zeigt den Verlauf im Reiter Entwicklung.
    <RestTip className={`pp2-srow pp-tier-${tier ?? 'none'}${onClick ? ' click' : ''}${on ? ' on' : ''}`} onClick={onClick}
      tip={{ title: attrLabel(k), text: onClick ? <>{ATTR_TIP[k]}<br /><span className="dim">Klick: Verlauf im Reiter Entwicklung.</span></> : ATTR_TIP[k] }}>
      <span className="pp-attr-lbl">{attrLabel(k)}</span>
      <span className="pp2-smark">
        {prog === undefined && trend !== undefined && trend !== 0 && (
          <Icon name="trendUp" size={13} className={`pp2-trend ${trend > 0 ? 'up' : 'down'}`} title={`${trend > 0 ? '+' : '−'}${Math.abs(trend)} seit der vorletzten Bewertung`} />
        )}
        {prog !== undefined && <b className={`pp2-prog ${prog > 0 ? 'up' : prog < 0 ? 'down' : ''}`}>{prog > 0 ? `+${prog}` : prog < 0 ? `−${-prog}` : '±0'}</b>}
      </span>
      <EstValue s={v} className="pp2-sval" color={false} />
    </RestTip>
  );
}

/**
 * Fähigkeiten passen immer ohne Scrollen in die Box: Reicht die Höhe nicht (andere Schrift,
 * kleines Fenster), werden die Zeilen schrittweise enger (Variable --sk-pad/--sk-lh). Ist Platz frei
 * (Profil ohne eigenen zoom seit 14.12.2026), werden nur die Abstände größer, die Schrift bleibt.
 * Läuft vor dem Zeichnen, damit nichts springt.
 */
function useFitRows(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const steps: [number, number][] = [[3, 22], [3, 21], [2, 21], [2, 20], [2, 19], [1, 19], [1, 18], [0, 18], [0, 17], [0, 16], [0, 15], [0, 14], [0, 13]];
      for (const [pad, lh] of steps) {
        el.style.setProperty('--sk-pad', `${pad}px`);
        el.style.setProperty('--sk-lh', `${lh}px`);
        if (el.scrollHeight <= el.clientHeight + 0.5) break;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return ref;
}
