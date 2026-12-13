// =============================================================================
// Taktikerstellung, Schritte 2 „Offensiv“ und 3 „Defensiv“ (Wahl Pascal: Mockup runde4/05,
// scrollbar mit allen Formationen der Zeit): Karten in zwei Spalten mit kleinem Feld, Kreis,
// Name, Kurztext, zwei Stichpunkten, Druck vorn / Kompakt (Kästchen) und Vertraut (Balken);
// „Empfohlen“ auch unter „Alle“ markiert. Rechts die Wahl groß: Feld mit Ball und gegen den
// Ball nebeneinander, darunter Plus/Minus. Offensiv = `Tactics.formation`, Defensiv =
// `Tactics.defFormation` (engine/defShape.ts, „Wie mit Ball“ = keine eigene Form).
// =============================================================================
import { useMemo, useState } from 'react';
import type { Tactics } from '../../../types';
import { getFormation, type Formation } from '../../../data/formations';
import { FORMATION_SHORT, formationFit, formationTraits, formationsOfTime, recommendFormations } from '../../../data/formationAdvice';
import { defFormationOf } from '../../../engine/defShape';
import Seg from '../../../ui/Seg';
import Icon from '../../Icon';
import { PRESETS } from '../instructions';
import { ShapePitch, againstSpots, type Dot } from '../ShapePitch';
import { Boxes, OWN_IDEA, PlusMinus, SAME_DEF, Sec, famOf, shapeLevels, type WizCtx } from './wizardShared';

type Filter = 'alle' | 'empf';
interface Item { id: string; f: Formation; label: string; short: string; points: string[]; pro: string[]; con: string[] }

/** Unterschied Form gegen den Ball ↔ mit Ball in Worten (wie engine/defShape.ts `defShapeFx` wirkt). */
function defPoints(off: Formation, def: Formation | null): { points: string[]; pro: string[]; con: string[] } {
  if (!def) return { points: ['Am leichtesten einzuspielen', 'Abläufe wie mit Ball'], pro: ['Keine Umstellung zwischen den Phasen: kostet keine Extra-Kraft'], con: ['Gegen den Ball keine eigene Antwort auf den Gegner'] };
  const a = formationTraits(off), b = formationTraits(def);
  const back = b.back - a.back, front = b.front - a.front;
  const points: string[] = [], pro: string[] = [], con: string[] = [];
  if (back > 0) { points.push(`${back === 1 ? 'Ein Mann' : `${back} Mann`} mehr in der Kette`); pro.push('Mehr Leute hinten: weniger Konter gegen dich'); }
  if (back < 0) { points.push(`${-back === 1 ? 'Ein Mann' : `${-back} Mann`} weniger hinten`); con.push('Weniger Leute hinten: mehr Raum für Konter'); }
  if (front > 0) { points.push('Mehr Spieler laufen vorn an'); pro.push('Mehr Druck auf den Aufbau des Gegners'); }
  if (front < 0) { points.push('Weniger Spieler vorn'); con.push('Nach Ballgewinn weiter weg vom Tor: langsameres Umschalten'); }
  if (!points.length) points.push('Gleiche Reihen, andere Plätze');
  points.push('Umstellen kostet etwas Kraft');
  con.push('Neue Abläufe: anfangs weniger eingespielt');
  return { points: points.slice(0, 2), pro, con };
}

/** Empfehlung der Form gegen den Ball zur Grundidee (höher = besser). */
const DEF_WANT: Record<string, { back: number; front: number; same: number }> = {
  riegel: { back: 2, front: -1, same: 0 }, konter: { back: 1, front: -1, same: 0 }, pressing: { back: -0.5, front: 2, same: 0 },
  gegenpress: { back: -0.5, front: 2, same: 0 }, offensiv: { back: 0, front: 1, same: 0.5 }, rush: { back: 0, front: 1, same: 0.5 },
};

export function StepShape({ c, mode, onPick }: { c: WizCtx; mode: 'off' | 'def'; onPick: (id: string) => void }) {
  const { g, year, d } = c;
  const [filter, setFilter] = useState<Filter>('alle');
  const off = getFormation(d.formation);
  const idea = c.ideaId === OWN_IDEA ? 'neutral' : c.ideaId;
  const ideaName = PRESETS.find((p) => p.id === c.ideaId)?.name ?? 'deiner Idee';
  const { items, rec } = useMemo(() => {
    const time = formationsOfTime(year);
    if (mode === 'off') {
      const all = time.some((f) => f.id === off.id) ? time : [off, ...time];
      const recs = recommendFormations(idea, year, (id) => famOf(g, id));
      const top = recs[0]?.score ?? 0;
      const its: Item[] = all.map((f) => {
        const fit = formationFit(f, idea), r = recs.some((x) => x.f.id === f.id), fam = famOf(g, f.id);
        return {
          id: f.id, f, label: f.label, short: FORMATION_SHORT[f.id] ?? '', points: [fit.why, f.desc].filter(Boolean).slice(0, 1).concat(fam >= 50 ? ['Die Mannschaft kennt sie'] : fam ? ['Schon ab und zu gespielt'] : ['Noch nie gespielt']),
          pro: [r ? fit.why : '', fam >= 50 ? `Gut eingespielt: vertraut ${fam} %` : ''].filter(Boolean),
          con: [fit.score < top - 1 ? `Passt weniger zu ${ideaName}` : '', fam < 30 ? 'Neue Formation: anfangs wenig eingespielt' : ''].filter(Boolean),
        };
      });
      return { items: its, rec: new Set(recs.map((x) => x.f.id)) };
    }
    const w = DEF_WANT[idea] ?? { back: 0.5, front: 0, same: 1 };
    const a = formationTraits(off);
    const cands = time.filter((f) => f.id !== off.id && f.libero === off.libero);
    const score = (f: Formation | null) => { if (!f) return w.same; const b = formationTraits(f); return w.back * (b.back - a.back) + w.front * (b.front - a.front) - 0.3; };
    const its: Item[] = [{ id: SAME_DEF, f: off, label: 'Wie mit Ball', short: 'Keine eigene Form gegen den Ball', ...defPoints(off, null) },
      ...cands.map((f) => ({ id: f.id, f, label: f.label, short: FORMATION_SHORT[f.id] ?? '', ...defPoints(off, f) }))];
    const ranked = [...its].sort((x, y) => score(y.id === SAME_DEF ? null : y.f) - score(x.id === SAME_DEF ? null : x.f));
    return { items: its, rec: new Set(ranked.slice(0, 3).map((x) => x.id)) };
  }, [mode, off.id, idea, year]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = mode === 'off' ? off.id : defFormationOf(d)?.id ?? SAME_DEF;
  const list = filter === 'empf' ? items.filter((x) => rec.has(x.id)) : items;
  const sel = items.find((x) => x.id === cur) ?? items[0];
  // Entwurf so, wie er mit der gewählten Karte aussähe (für das rechte Feld)
  const view: Tactics = mode === 'off' ? d : { ...d, defFormation: sel.id === SAME_DEF ? undefined : sel.id };
  const vf = getFormation(view.formation);
  const names = (id: string) => g.players[view.lineupMap?.[id] ?? '']?.lastName;
  const withDots: Dot[] = vf.slots.map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with', pos: s.position, name: names(s.id) }));
  const agDots: Dot[] = againstSpots(view, year, vf.slots).map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with', pos: s.position, name: names(s.id) }));
  return (
    <>
      <section className="twz-box twz-mid">
        <Sec t={mode === 'off' ? 'Formation mit Ball' : 'Formation gegen den Ball'} sub={mode === 'def' ? `aus ${off.label}` : `zu ${ideaName}`}>
          <Seg<Filter> size="s" value={filter} onChange={setFilter} aria-label="Filter"
            options={[{ v: 'alle', label: `Alle (${items.length})` }, { v: 'empf', label: `Empfohlen (${rec.size})` }]} />
        </Sec>
        <div className="twz-shapes sb-keep">
          {list.map((x) => {
            const on = x.id === cur;
            const lv = shapeLevels(x.f);
            const fam = famOf(g, x.f.id);
            const dots: Dot[] = mode === 'off' || x.id === SAME_DEF
              ? x.f.slots.map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with', pos: s.position }))
              : x.f.slots.map((s) => ({ id: s.id, x: s.x, y: s.y, kind: 'with', pos: s.position }));
            return (
              <button key={x.id} type="button" className={`twz-shape${on ? ' on' : ''}`} data-formation={x.id} aria-pressed={on} onClick={() => onPick(x.id)}>
                <ShapePitch dots={dots} />
                <span className="tx">
                  <span className="hd"><span className={`twz-rad${on ? ' on' : ''}`} /><span className="nm">{x.label.split(' (')[0]}</span></span>
                  {rec.has(x.id) && <span className="twz-tag acc"><Icon name="check" size={12} />Empfohlen</span>}
                  <span className="sh">{x.label.includes(' (') ? x.label.slice(x.label.indexOf(' (') + 2, -1) : x.short}</span>
                  <ul className="twz-ul">{x.points.map((p) => <li key={p}>{p}</li>)}</ul>
                  <span className="ft">
                    <Boxes label="Druck vorn" n={lv.press} />
                    <Boxes label="Kompakt" n={lv.compact} />
                    <span className="twz-bx"><span>Vertraut</span><span className="twz-bar"><i style={{ width: `${fam}%` }} /></span></span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="twz-box twz-detail twz-detail-shape">
        <div className="twz-dh"><h3>{sel.label}</h3>{rec.has(sel.id) && <span className="twz-tag acc"><Icon name="check" size={12} />Empfohlen zur Grundidee</span>}</div>
        <p className="twz-txt">{sel.id === SAME_DEF ? 'Gegen den Ball bleiben alle auf ihren Posten; nur Pressing und Abwehrlinie schieben die Form hoch oder tief.' : sel.f.desc}</p>
        <div className="twz-pair">
          <div><Sec t={`Mit Ball · ${vf.label}`} /><ShapePitch big dots={withDots} /></div>
          <div><Sec t={`Gegen den Ball · ${mode === 'def' ? sel.label : (defFormationOf(view)?.label ?? 'wie mit Ball')}`} /><ShapePitch big dots={agDots} /></div>
        </div>
        <PlusMinus pro={sel.pro} con={sel.con} />
      </section>
    </>
  );
}
