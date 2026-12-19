// =============================================================================
// Vereinslegenden ernennen – ein Fenster für alle Stellen (Wunsch Pascal 19.12.2026):
// Finanzen › Sponsoring › Stadion (Tribüne nach Legende benennen) und
// Verein › Erfolge › Ruhmeshalle. Links die ernannten Legenden (höchstens 11),
// rechts die Kandidaten (mindestens 120 Pflichtspiele, game/standNames.ts).
// Feste Fenstergröße, Listen scrollen intern.
// =============================================================================
import { useEffect, useState } from 'react';
import type { Game } from '../../../game/state';
import { MAX_LEGENDS, appointLegend, legendCandidates } from '../../../game/standNames';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';

const fmtD = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

export function LegendsModal({ g, onClose, onChange }: { g: Game; onClose: () => void; onChange?: () => void }) {
  const [note, setNote] = useState<string | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    const key = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);
  const club = g.clubs[g.managedClubId];
  const legends = club.clubLegends ?? [];
  const cands = legendCandidates(g);
  const full = legends.length >= MAX_LEGENDS;
  const appoint = (id: string) => { setNote(appointLegend(g, id)); tick((x) => x + 1); onChange?.(); };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl lgm-modal" onClick={(ev) => ev.stopPropagation()} role="dialog" aria-label="Vereinslegenden">
        <div className="mx-head">
          <div><div className="mx-sub">{legends.length} von {MAX_LEGENDS} ernannt · Tribünen benennen unter Finanzen › Sponsoring › Stadion</div>
            <h2>Vereinslegenden</h2></div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body lgm-body">
          <section className="lgm-col">
            <div className="dsec">Ernannt</div>
            <div className="lgm-list sb-out">
              {legends.length ? legends.map((l) => (
                <div key={l.id} className="lgm-row">
                  <span><b><PlayerLink id={l.id}>{l.name}</PlayerLink></b><small>{l.apps} Spiele · {l.goals} Tore · ernannt {fmtD(l.since)}</small></span>
                </div>
              )) : <p className="dnote">Noch keine Vereinslegende ernannt.</p>}
            </div>
          </section>
          <section className="lgm-col">
            <div className="dsec">Kandidaten · mindestens 120 Pflichtspiele für den Verein</div>
            {note && <div className="sp-warn">{note}</div>}
            <div className="lgm-list sb-out">
              {cands.length ? cands.map((c) => (
                <div key={c.id} className="lgm-row">
                  <span><b><PlayerLink id={c.id}>{c.name}</PlayerLink></b><small>{c.apps} Spiele · {c.goals} Tore{c.active ? ' · im Kader' : ''}</small></span>
                  <button type="button" className="b3 b3-xl" disabled={full} onClick={() => appoint(c.id)}>Zur Legende ernennen</button>
                </div>
              )) : <p className="dnote">Noch hat niemand 120 Pflichtspiele für den Verein bestritten.</p>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
