// =============================================================================
// Foto-Bausteine der Seiten im Foto-Stil (Wahl Pascal 12.12.2026, Mockup-Runde „Foto“:
// große Bilder und Karten wie beim Trainingslager). Gemeinsam genutzt von Bilanz,
// Kartenverkauf, Familie und den Leerzuständen des Transfermarkts.
// - PhotoStage: Foto füllt eine ganze Box, Schleier unten, weiße Schrift.
// - PhotoCard: Fotokarte mit Etikett oben rechts, Titel und Zeilen unten.
// - PhotoFigure: große Kennzahl auf einem Foto.
// Ohne Foto (Bild fehlt im Verzeichnis) zeigt die Fläche das gezeichnete Navy-Muster.
// CSS: styles/28-photo.css, Farben über Tokens `--pk-*` (00-base.css).
// =============================================================================
import type { ReactNode } from 'react';
import { hashStr, pickPhoto, pressPhoto, PRESS_FILES, type PressMotif } from '../../data/pressPhotos';
import { CLUB_MOTIF_OF, clubPhoto, photoClubColors, type ClubMotif, type PhotoColors } from '../../data/clubPhotos';
import type { NewsKind } from '../../data/newsPhotos';

/** Pressefoto (Motive) oder Nachrichtenbild (Absender-Art) der Epoche zum Jahr; fest je `seed`.
 *  Motive, die es in Vereinsfarben gibt (data/clubPhotos.ts), kommen als Foto in den Farben von
 *  `colors` (Standard: eigener Verein, `null` = keine); `club` nennt Vereinsfarben-Motive ohne Pressemotiv. */
export function photoFor(year: number, src: { press?: PressMotif[]; news?: NewsKind[]; club?: ClubMotif[] }, seed: string,
  colors: PhotoColors | null = photoClubColors()): string | null {
  if (colors) {
    // Gleiche Chance je genanntem Motiv; fällt die Wahl auf ein Motiv in Vereinsfarben, gilt dessen Foto.
    const all: (ClubMotif | null)[] = [...(src.club ?? []), ...(src.press ?? []).map((m) => CLUB_MOTIF_OF[m] ?? null)];
    const m = all.length ? all[hashStr(`club|${seed}`) % all.length] : null;
    const c = m ? clubPhoto(year, colors, m) : null;
    if (c) return c;
  }
  if (src.press?.length) {
    // Mit Vereinsfarben nur Pressefotos mit passenden Trikots (data/pressPhotoKits.ts).
    const p = colors ? pressPhoto(year, src.press, seed, colors) : pickPhoto('press', 'press', year, src.press.map((m) => PRESS_FILES[m]), seed);
    if (p) return p;
  }
  if (src.news?.length) return pickPhoto('news', 'news', year, src.news, seed);
  return null;
}

const bg = (src: string | null | undefined) => (src ? { backgroundImage: `url(${src})` } : undefined);

export function PhotoStage({ src, cap, title, sub, children, align = 'end', shade = 'bottom', pos, className = '' }: {
  src?: string | null; cap?: ReactNode; title?: ReactNode; sub?: ReactNode; children?: ReactNode;
  /** Text unten (Standard) oder mittig */
  align?: 'end' | 'center';
  /** Schleier: unten, von links oder ganz */
  shade?: 'bottom' | 'left' | 'full';
  pos?: string; className?: string;
}) {
  return (
    <div className={`pk-stage pk-${shade} ${src ? '' : 'pk-none'} ${className}`} style={{ ...bg(src), backgroundPosition: pos }}>
      <div className={`pk-stage-in ${align === 'center' ? 'mid' : ''}`}>
        {cap && <span className="pk-cap">{cap}</span>}
        {title && <span className="pk-title">{title}</span>}
        {sub && <span className="pk-sub">{sub}</span>}
        {children}
      </div>
    </div>
  );
}

export function PhotoCard({ src, title, lines = [], big, tag, on, dim, onClick, className = '', drop, children }: {
  src?: string | null; title: ReactNode; lines?: ReactNode[]; big?: ReactNode; tag?: ReactNode;
  on?: boolean; dim?: boolean; onClick?: () => void; className?: string;
  /** Ablageziel beim Münzenziehen (`data-drop`, views/private/SkillUses.tsx). */
  drop?: string; children?: ReactNode;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`pk-card ${on ? 'on' : ''} ${dim ? 'dim' : ''} ${src ? '' : 'pk-none'} ${onClick ? 'click' : ''} ${className}`} style={bg(src)} onClick={onClick} data-drop={drop}>
      {tag != null && tag !== '' && <span className="pk-tag">{tag}</span>}
      <span className="pk-card-t">
        {big != null && <span className="pk-big">{big}</span>}
        <b>{title}</b>
        {lines.filter((l) => l != null && l !== '').map((l, i) => <span key={i}>{l}</span>)}
        {children}
      </span>
    </Tag>
  );
}

export function PhotoFigure({ label, value, sub }: { label: ReactNode; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="pk-fig">
      <span className="pk-fig-l">{label}</span>
      <span className="pk-fig-v">{value}</span>
      {sub && <span className="pk-fig-s">{sub}</span>}
    </div>
  );
}

/** Weißer Balken auf Foto (0–1). */
export function PhotoBar({ v }: { v: number }) {
  return <span className="pk-bar"><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></span>;
}

export interface StageAction { label: string; onClick: () => void; primary?: boolean }

/**
 * Leerzustand als Fotobühne (Wahl Pascal 12.12.2026, Mockup foto/10 Variante 1): Foto füllt die Box,
 * unten Zeile, Titel „was fehlt“, ein Satz „wie es geht“, Knöpfe und bis zu drei Schritte.
 */
export function EmptyStage({ src, cap, title, sub, actions = [], steps = [] }: {
  src?: string | null; cap?: ReactNode; title: ReactNode; sub?: ReactNode; actions?: StageAction[]; steps?: { t: string; s: string }[];
}) {
  return (
    <PhotoStage src={src} cap={cap} title={title} sub={sub} className="pk-empty">
      {actions.length > 0 && (
        <div className="pk-actions">
          {actions.map((a) => <button key={a.label} type="button" className={`b3 b3-xl ${a.primary ? 'b3-primary' : ''}`} onClick={a.onClick}>{a.label}</button>)}
        </div>
      )}
      {steps.length > 0 && (
        <div className="pk-steps" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((st, i) => <div key={i}><b>{i + 1}</b><strong>{st.t}</strong><span>{st.s}</span></div>)}
        </div>
      )}
    </PhotoStage>
  );
}
