// =============================================================================
// Spielerlisten – Bausteine nach dem Design-Vorbild (Wunsch Pascal, Transfermarkt/Spielerpool
// 11/2026: „So soll jetzt der Transfermarkt und auch der Spielerpool angezeigt werden“).
// Künftige Spielerlisten im Spiel bauen ihre Zeilen aus diesen Zellen (CLAUDE.md
// „Design-Vorbild Spielerlisten“). CSS: styles/28-playerlist.css (Präfix `.pl-`).
//
//   <PlayerCell>     Gesicht 34×40 · Info-Knopf · Name fett · darunter Hauptposition ausgeschrieben
//   <ClubCell>       Wappen 26 · Vereinsname fett · darunter „Land · Liga“ (oder freie Unterzeile)
//   <PosCell>        höchstens 2 Positions-Etiketten, weitere als grauer Chip „+N“
//   <StrengthValue>  Stärke fett: Zahl (sicher) oder Spanne (geschätzt)
//   <RecCircle>      Empfehlungsnote im farbigen Kreis, Text beim Zeigen
//   (Sterne: StarRating, Wissensbalken: KnowledgeBar aus components/StarRating.tsx,
//    Nation: NatFlagTip – nur Flagge, Name beim Zeigen)
//   usePlayerListKeys  Klick wählt, Pfeil hoch/runter wechselt, erster Eintrag beim Öffnen gewählt
// Maße = Mockup × 4/3 × --pl-scale (Spiel für 2560 CSS-px gebaut, 1920 = 0,75; Skala 28-playerlist.css): Zeile 74,67 px, Gesicht
// 45,33 px (= 34 auf dem Bildschirm), Wappen 34,67 (= 26); feste Spaltenbreiten `.pl-w-*`.
// =============================================================================
import { useListArrowKeys } from '../../ui/listArrowKeys';
import { useEffect, type ReactNode, type RefObject } from 'react';
import ClubCrest from '../ClubCrest';
import FaceThumb from '../FaceThumb';
import PosBadge from '../PosBadge';
import { ClubLink } from '../club/ClubLink';
import { LeaderName } from '../player/LeaderMark';
import { PlayerInfoButton, PlayerInfoButtonLazy } from '../playerCard/PlayerCardFloat';
import { POSITION_NAMES_DE } from '../../engine/positions';
import type { Estimate } from '../../game/playerPool';
import type { Recommendation } from '../../game/marketView';
import type { Club, Player } from '../../types';
import { vColor } from '../../ui/format';

/** Was eine Spielerzelle braucht: voller Spieler oder die Grunddaten eines Weltspielers. */
export interface PlayerLike {
  id: string; name: string; pos: string; age: number; born?: number; face?: unknown;
  player?: Player | null;
}

/** Spieler: Gesicht · Info-Knopf · Name (fett) · darunter die Hauptposition ausgeschrieben.
 *  `resolve` öffnet die Infokarte für Spieler ohne volles Objekt (Weltspieler, erst beim Klick). */
export function PlayerCell({ r, club, resolve, sub, tag }: {
  r: PlayerLike; club?: Club; resolve?: () => Player | undefined;
  /** Unterzeile statt der Position (z. B. „Leihe bis Juni“) */
  sub?: ReactNode;
  /** Zeichen hinter dem Namen (Kapitän, Jugend-Abstellung) */
  tag?: ReactNode;
}) {
  const who = r.player ?? { id: r.id, face: r.face, dateOfBirth: `${r.born ?? 1950}-07-01`, age: r.age, fullName: r.name };
  return (
    <span className="pl-player">
      <span className="pl-face"><FaceThumb p={who as Player} club={club} size={136 / 3} /></span>
      <span className="pl-who">
        <span className="pl-name">
          {r.player ? <PlayerInfoButton p={r.player} /> : resolve ? <PlayerInfoButtonLazy name={r.name} resolve={resolve} /> : null}
          <LeaderName p={r.player} className="pl-pname">{r.name}</LeaderName>{tag}
        </span>
        <span className="pl-sub">{sub ?? POSITION_NAMES_DE[r.pos] ?? r.pos}</span>
      </span>
    </span>
  );
}

/** Verein: Wappen 26 · Name fett · darunter „Land · Liga“. Ohne Verein: „vereinslos“. */
export function ClubCell({ id, club, sub, link = true }: { id: string; club?: Club; sub?: ReactNode; link?: boolean }) {
  if (!club) return <span className="muted">vereinslos</span>;
  const body = (
    <span className="pl-club"><ClubCrest club={club} size={104 / 3} />
      <span className="pl-who"><span className="pl-cname">{club.name || club.shortName}</span>{sub != null && <span className="pl-sub">{sub}</span>}</span>
    </span>
  );
  return link ? <ClubLink id={id}>{body}</ClubLink> : body;
}

/** Positionen: volle Spieler bis zu zwei Etiketten + Chip „+N“, Weltspieler die Hauptposition. */
export function PosCell({ r }: { r: PlayerLike }) {
  return r.player ? <PosBadge p={r.player} count /> : <PosBadge pos={r.pos} />;
}

/** Stärke fett: Zahl (sicher) bzw. Spanne (geschätzt), Farbe nach Stärke. */
export function StrengthValue({ e }: { e: Estimate }) {
  if (e.exact || e.ovLo === e.ovHi) return <b className="mk-ov" style={{ color: vColor(e.ov) }}>{e.ov}</b>;
  return <b className="mk-ov" style={{ color: vColor(e.ov) }} title={`Geschätzt ${e.ovLo}–${e.ovHi} (wahrscheinlich ${e.ov})`}>{e.ovLo}–{e.ovHi}</b>;
}

/** Empfehlung als Kreis mit Note (Farbe nach Ton), Text beim Zeigen. */
export function RecCircle({ rec, withText = false }: { rec: Recommendation; withText?: boolean }) {
  return (
    <span className={`mk-rec t${rec.tone}`} title={rec.text} aria-label={`Empfehlung ${rec.grade}: ${rec.text}`}>
      <span className="mk-rec-c">{rec.grade}</span>{withText && <span className="mk-rec-t">{rec.text}</span>}
    </span>
  );
}

/** Auswahl per Tastatur: beim Öffnen und wenn die Auswahl aus der Liste fällt (Filter, Reiter,
 *  Seite) der erste Eintrag; Pfeil hoch/runter wechselt – nicht in Eingabefeldern und nicht bei
 *  offenem Fenster/Menü. `body` = tbody mit `tr[data-pid]` (Bildlauf zur gewählten Zeile). */
export function usePlayerListKeys(ids: string[], selectedId: string | null | undefined, onSelect: ((id: string) => void) | undefined, body: RefObject<HTMLElement | null>) {
  const key = ids.join('|');
  useEffect(() => {
    if (onSelect && ids.length && !ids.includes(selectedId ?? '')) onSelect(ids[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSelect, key, selectedId]);
  useListArrowKeys(ids, selectedId, onSelect, (id) => body.current?.querySelector(`tr[data-pid="${CSS.escape(id)}"]`));
}
