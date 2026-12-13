// =============================================================================
// Bausteine der Starspieler-Seite (Liste + Karteikarte): Gesicht wie im Spiel (ganzer
// Kopf, Wunsch Pascal 6.12.2026: Profilbilder nie abschneiden), Flagge des Landes,
// Verein zum Spielstart.
// =============================================================================
import FaceThumb from '../../components/FaceThumb';
import { CountryFlag } from '../../components/competition/CountryFlag';
import type { Dataset } from '../../data/dataset/schema';
import { CAREER_END, COUNTRY_FACE, COUNTRY_ORIGIN, LEGEND_COUNTRIES, stationAt, type LegendDef } from '../../data/legends';
import { ORIGINS } from '../../data/origins';

import { decSep } from '../../i18n';
import { legendShownName } from '../../engine/nickname';
/** Gesichtsgruppe wie im Spiel (game/legendFactory.ts `applyIdentity`). */
export function legendFaceGroup(l: LegendDef): string {
  return l.face ?? COUNTRY_FACE[l.country] ?? ORIGINS[COUNTRY_ORIGIN[l.country] ?? '']?.face ?? 'mitteleuropa';
}

/** Gesicht eines Eintrags: eigenes Spielerbild aus dem Datensatz, sonst das Gesichtsbild des Spiels
 *  (Alter 27; die Bildwahl folgt der ID, im Spiel kann ein anderes Bild derselben Gruppe erscheinen). */
export function LegendFace({ ds, l, size }: { ds: Dataset; l: LegendDef; size: number }) {
  const own = (ds.playerPhotos ?? []).find((x) => x.legendId === l.id)?.portrait;
  if (own) {
    return (
      <span className="fthumb ed-face-own" style={{ width: size, height: Math.round(size * 600 / 512) }} aria-hidden="true">
        <img src={own} alt="" />
      </span>
    );
  }
  const p = { id: `ed-${l.id}`, face: legendFaceGroup(l), dateOfBirth: l.birth, age: 27, fullName: `${l.firstName} ${l.lastName}` };
  return <FaceThumb key={`${l.id}|${p.face}|${l.birth}`} p={p as never} size={size} />;
}

/** Flaggen-Schlüssel (CountryFlag) eines Listen-Landes: Anzeigename ohne Zusatz. */
export const legendFlag = (code: string): string => (code === 'DDR' ? 'DDR' : (LEGEND_COUNTRIES[code] ?? code).replace(/\s*\(.*\)$/, ''));
export const legendCountry = (code: string): string => LEGEND_COUNTRIES[code] ?? code;

export function LegendFlag({ code, h = 12 }: { code: string; h?: number }) {
  return <CountryFlag country={legendFlag(code)} height={h} noLink />;
}

/** Verein beim Spielstart `year` (1. Juli): Startverein, sonst Station der Laufbahn; '' = nach Regeln/noch nicht im Profifußball. */
export function clubAtStart(l: LegendDef, year: number): { id: string; how: 'fix' | 'career' | 'rules' | 'end' | 'young' } {
  if (l.club) return { id: l.club, how: 'fix' };
  if (!l.career?.length) return { id: '', how: 'rules' };
  const st = stationAt(l.career, `${year}-07-01`);
  if (!st) return { id: '', how: 'young' };
  if (st.club === CAREER_END) return { id: '', how: 'end' };
  return { id: st.club, how: 'career' };
}

export const starNum = (x: number | string | undefined): number => (x == null || x === '' ? 0 : Number(x));
export const starWord = (x: number): string => String(x).replace('.', decSep());

/** Spitzname, wie ihn das Spiel zeigt (eingetragen oder automatisch nach Land; engine/nickname.ts), sonst leer. */
export const shownNick = (l: LegendDef): string => { const s = legendShownName(l); return s.birthName ? s.last : ''; };
