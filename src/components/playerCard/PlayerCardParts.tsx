// Bausteine der Spieler-Infokarte: Attribute (gleiche Gruppen/Namen/Farben wie im Spielerprofil,
// `player/shared.ts` + `player/SkillsPanel.tsx`) und Positionstabelle (Vertrautheit je Position
// aus `positionSkill` als Farbe, Eignung aus `positionSuitability` als Zahl).
import type { Player, Position } from '../../types';
import { attrSpan, famSpan, isEstimated, spanText, suitSpan } from '../../game/knowledge';
import { famStyle, famView } from '../player/famView';
import { EstValue } from '../EstValue';
import { GK_GROUP, GROUPS, sortedKeys, type AttrKey } from '../player/shared';
import { attrLabel } from '../../data/attrNames';

const G = Object.fromEntries(GROUPS.map((g) => [g.title, g])) as Record<string, (typeof GROUPS)[number]>;

/** Gruppen auf drei Spalten verteilt (Torwart: Torwartgruppe vorn) – alles ohne Scrollen; beide Aufteilungen
 *  sind höchstens 13 Werte + 3 Überschriften hoch, damit die Karte eine feste Höhe hat. */
function columns(p: Player) {
  return p.naturalPosition === 'TW'
    ? [[GK_GROUP, G.Defensive, G.Standards], [G.Ballbehandlung, G.Physis], [G.Mental, G.Offensive]]
    : [[G.Ballbehandlung, G.Offensive], [G.Defensive, G.Standards, G.Physis], [G.Mental]];
}

export function CardAttributes({ p }: { p: Player }) {
  const gk = p.naturalPosition === 'TW';
  return (
    <section className={`pc-attrs${gk ? ' gk' : ''}${isEstimated(p) ? ' est' : ''}`}>
      {columns(p).map((col, ci) => (
        <div key={ci} className="pc-acol">
          {col.map((grp) => (
            <div key={grp.title} className="pc-agroup">
              <div className="pc-sh">{grp.title}</div>
              {sortedKeys(grp.keys).map((k: AttrKey) => {
                return (
                  <div key={k} className="pc-arow">
                    <span>{attrLabel(k)}</span><b><EstValue s={attrSpan(p, k)} /></b>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

/** Drei feste Positionsplätze (Wunsch Pascal 13.12.2026: Karte sieht immer gleich aus): die bis zu drei
 *  besten beherrschten Positionen, Kasten nach Vertrautheit eingefärbt (natürlich/gut/solide), darunter
 *  die Eignung. Freie Plätze bleiben als gestrichelter Rahmen stehen. */
export function CardPositions({ p, best }: { p: Player; best: { pos: Position; value: number }[] }) {
  return (
    <div className="pc-slots">
      {[0, 1, 2].map((i) => {
        const b = best[i];
        if (!b) return <div key={i} className="pc-slot empty"><span>–</span></div>;
        // Fremde Spieler: sichere Stufe, weißer Streifen = unbekannter Rest (famView.ts).
        const fs = famSpan(p, b.pos), f = famView(fs);
        return (
          <div key={i} className={`pc-slot pc-t-${f.tier}${f.unsure ? ' unsure' : ''}`} style={famStyle(f)}
            title={`${b.pos}: ${f.label}${fs.exact ? '' : ` (Vertrautheit geschätzt ${spanText(fs)})`}`}>
            <b>{b.pos}</b><span><EstValue s={suitSpan(p, b.pos)} color={false} /></span>
          </div>
        );
      })}
    </div>
  );
}
