// =============================================================================
// Vereinslegenden ernennen – ein Fenster für alle Stellen (Wunsch Pascal 19.12.2026):
// Finanzen › Sponsoring › Stadion (Tribüne nach Legende benennen) und
// Verein › Erfolge › Ruhmeshalle. Links die Ehrenwand (höchstens 11 Plätze, freie Plätze
// sichtbar), rechts die Kandidaten (mindestens 120 Pflichtspiele, game/standNames.ts).
// Jede Karte mit Kopf, Jahren im Verein, Spielen/Toren und den gewonnenen Titeln
// (game/legendInfo.ts). Feste Fenstergröße, Listen scrollen intern; Inhalt in Seitengröße
// (hebt den Zoom 1,3 großer Fenster auf, wie das Taktik-Fenster).
// =============================================================================
import { useEffect, useState } from 'react';
import type { Game } from '../../../game/state';
import { MAX_LEGENDS, appointLegend, legendCandidates } from '../../../game/standNames';
import { legendInfo, type LegendInfo } from '../../../game/legendInfo';
import { PlayerLink } from '../../../components/playerMenu/PlayerLink';
import FaceThumb from '../../../components/FaceThumb';
import { PosTag } from '../../../components/PosBadge';
import Icon from '../../../components/Icon';

const fmtD = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

function Cups({ info }: { info: LegendInfo }) {
  if (!info.titles.length) return <div className="lgm-cups lgm-none">Ohne Titel mit dem Verein</div>;
  return (
    <div className="lgm-cups">
      {info.titles.map((t) => (
        <span key={t.kind} className="lgm-cup"><Icon name="trophy" size={14} />{t.n > 1 ? `${t.n}× ` : ''}{t.label}</span>
      ))}
    </div>
  );
}

function Who({ id, name, info, meta }: { id: string; name: string; info: LegendInfo; meta: string }) {
  return (
    <>
      <span className="lgm-face"><FaceThumb p={info.p} size={76} /></span>
      <span className="lgm-who">
        <span className="lgm-name">{info.pos && <PosTag pos={info.pos} compact />}<b><PlayerLink id={id}>{name}</PlayerLink></b></span>
        <small>{meta}</small>
        <Cups info={info} />
      </span>
    </>
  );
}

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
  const free = Math.max(0, MAX_LEGENDS - legends.length);
  const appoint = (id: string) => { setNote(appointLegend(g, id)); tick((x) => x + 1); onChange?.(); };
  const yrs = (i: LegendInfo) => (i.years ? `${i.years} · ` : '');
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl lgm-modal" onClick={(ev) => ev.stopPropagation()} role="dialog" aria-label="Vereinslegenden">
        <div className="mx-head">
          <div><div className="mx-sub">{club.name} · Tribünen benennen unter Finanzen › Sponsoring › Stadion</div>
            <h2>Vereinslegenden</h2></div>
          <button className="modal-close" onClick={onClose} aria-label="Schließen">×</button>
        </div>
        <div className="mx-body lgm-body">
          <section className="lgm-col">
            <div className="dsec">Ehrenwand · {legends.length} von {MAX_LEGENDS} Plätzen</div>
            <div className="lgm-wall sb-out">
              {legends.map((l) => {
                const info = legendInfo(g, l.id);
                return (
                  <div key={l.id} className="lgm-card">
                    <Who id={l.id} name={l.name} info={info} meta={`${yrs(info)}${l.apps} Spiele · ${l.goals} Tore · ernannt ${fmtD(l.since)}`} />
                  </div>
                );
              })}
              {Array.from({ length: free }, (_, i) => (
                <div key={`f${i}`} className="lgm-card lgm-free"><Icon name="star" size={22} /><span>Freier Platz</span></div>
              ))}
            </div>
          </section>
          <section className="lgm-col">
            <div className="dsec">Kandidaten · mindestens 120 Pflichtspiele für den Verein</div>
            {note && <div className="sp-warn">{note}</div>}
            <div className="lgm-list sb-out">
              {cands.length ? cands.map((c) => {
                const info = legendInfo(g, c.id);
                return (
                  <div key={c.id} className="lgm-card lgm-row">
                    <Who id={c.id} name={c.name} info={info} meta={`${yrs(info)}${c.apps} Spiele · ${c.goals} Tore${c.active ? ' · im Kader' : ''}`} />
                    <button type="button" className="b3 b3-xl" disabled={full} onClick={() => appoint(c.id)}>Ernennen</button>
                  </div>
                );
              }) : <p className="dnote">Noch hat niemand 120 Pflichtspiele für den Verein bestritten.</p>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
