// Fotokopf der Spielerprofil-Reiter (Wahl Pascal 13.12.2026, Mockups profile-tabs-mockups/runde2):
// Pressefoto der Epoche (ui/photo/PhotoKit.tsx `photoFor`), Schleier von links, Zeile, Titel,
// große Kennzahlen und ein Satz. Darunter folgt der Inhalt des Reiters (`TabFirst`).
// CSS: styles/28-profile-tabs.css (`.ptb-*`).
import type { ReactNode } from 'react';
import type { Player } from '../../types';
import type { PressMotif } from '../../data/pressPhotos';
import { photoFor } from '../../ui/photo/PhotoKit';
import { useClubProfile } from '../club/ClubLink';
import { decSep } from '../../i18n';

export interface StageFig { l: ReactNode; v: ReactNode; s?: ReactNode }

export function TabStage({ p, motif, cap, title, figs = [], sub, pos, small }: {
  p: Player; motif: PressMotif; cap?: ReactNode; title?: ReactNode; figs?: StageFig[]; sub?: ReactNode;
  /** background-position des Fotos */
  pos?: string;
  /** kleinere Kennzahlen (lange Werte wie Spielertyp) */
  small?: boolean;
}) {
  const g = useClubProfile()?.game;
  const year = Number((g?.calendar.currentDate ?? '1975').slice(0, 4));
  // Foto in den Farben des Spielervereins (vereinslos: Pressefoto).
  const colors = g && p.clubId ? g.clubs[p.clubId]?.colors ?? null : null;
  const src = photoFor(year, { press: [motif] }, `${p.id}:${motif}`, colors);
  return (
    <div className="ptb-stage">
      <div className={`pk-stage pk-left ${src ? '' : 'pk-none'}`} style={{ backgroundImage: src ? `url(${src})` : undefined, backgroundPosition: pos ?? 'center 35%' }}>
        <div className="pk-stage-in">
          {cap && <span className="pk-cap">{cap}</span>}
          {title && <span className="pk-title">{title}</span>}
          {figs.length > 0 && (
            <div className={`ptb-figs${small ? ' small' : ''}`}>
              {figs.map((f, i) => <div key={i} className="ptb-fig"><span>{f.l}</span><b>{f.v}</b>{f.s != null && f.s !== '' && <small>{f.s}</small>}</div>)}
            </div>
          )}
          {sub && <span className="pk-sub">{sub}</span>}
        </div>
      </div>
    </div>
  );
}

/** Erste Ansicht eines Reiters: Fotokopf + Inhalt in fester Höhe; `more` folgt darunter (Reiter scrollt). */
export function TabFirst({ stage, cols, children, more, auto }: {
  stage: ReactNode; cols: string; children: ReactNode; more?: ReactNode;
  /** Inhalt bestimmt die Höhe (z. B. Hinweis bei fremden Spielern) */
  auto?: boolean;
}) {
  return (
    <div className="ptb">
      <div className={`ptb-first${auto ? ' auto' : ''}`}>
        {stage}
        <div className="ptb-body" style={{ gridTemplateColumns: cols }}>{children}</div>
      </div>
      {more && <div className="ptb-more">{more}</div>}
    </div>
  );
}

export const Sec = ({ t, r }: { t: ReactNode; r?: ReactNode }) => <div className="ptb-sec">{t}{r != null && r !== '' && <em>{r}</em>}</div>;

export function KV({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return <div className="ptb-kv">{rows.map(([a, b], i) => <div key={i}><span>{a}</span><b>{b}</b></div>)}</div>;
}

/** Note 0–10 im Kästchen: ab 7 Navy, ab 6 grau hinterlegt. */
export const Grade = ({ v }: { v: number }) => (
  <span className={`ptb-grade${v >= 7 ? ' g1' : v >= 6 ? ' g2' : ''}`}>{v > 0 ? v.toFixed(1).replace('.', decSep()) : '–'}</span>
);
