// =============================================================================
// Echte Kader ab 2022 (Wunsch Pascal 12/2026): Kaderspieler im Starspieler-Format, kompakt als
// eine Zeile je Spieler. Namen verfremdet (nur Anklang), Stärken je Saison eigene Bewertung aus
// öffentlichen Leistungsdaten (Einsätze, Rolle, Vereinsniveau, Nationalteam, Alter) – keine Werte
// aus Spieledatenbanken. Vorbilder und Quellen liegen nicht im Repo.
// -----------------------------------------------------------------------------
// Zeile (Felder mit „;“ getrennt):
//   id;Vorname;Nachname;Geburt;Land;Pos;Pos2;Fuß;Typ;Sterne;Größe;Merkmale;Stärken je Saison;Stärken;Schwächen;Laufbahn
//   Pos2/Stärken/Schwächen mit Leerzeichen getrennt; Fuß R/L/B; Merkmale wie compact.ts (`S`);
//   Stärken je Saison „22:78 23:80“ (Saisonjahr zweistellig = 2000 + x);
//   Laufbahn in der Kurzform von career.ts `parseCareer`.
// Ergänzung bestehender Starspieler (gleiche Kennung, Name bleibt):
//   id;Stärken je Saison;Stärken;Schwächen[;Laufbahn]  (Laufbahn ersetzt die eingebaute, wenn angegeben)
// =============================================================================
import type { Position } from '../../../types';
import { S } from '../compact';
import { parseCareer } from '../career';
import { intern } from '../intern';
import type { LegendDef, LegendType } from '../types';

const words = (s: string | undefined): string[] => (s ?? '').split(/\s+/).filter(Boolean).map(intern);

/** „22:78 23:80“ → { 2022: 78, 2023: 80 } */
export function parseRatings(s: string | undefined): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  for (const w of words(s)) {
    const [y, v] = w.split(':');
    const yy = Number(y), vv = Number(v);
    if (!Number.isFinite(yy) || !Number.isFinite(vv)) continue;
    out[String(yy < 100 ? 2000 + yy : yy)] = vv;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Eine Zeile → Kaderspieler. */
export function squadDef(line: string): LegendDef {
  const f = line.split(';');
  const [id, first, last, birth, cc, pos, pos2, foot, type, stars, height, traits, ratings, strong, weak, career] = f;
  // Wiederkehrende Felder aus dem Vorrat (intern.ts): Vorname, Geburtstag, Land, Positionen, Typ.
  const d = S(id, intern(first), last, intern(birth), intern(cc), intern(pos) as Position, pos2 ?? '', (foot || 'R') as 'R' | 'L' | 'B', intern(type) as LegendType, Number(stars), Number(height) || 180, traits ?? '');
  d.squad = true;
  const r = parseRatings(ratings);
  if (r) d.ratings = r;
  if (words(strong).length) d.strengths = words(strong);
  if (words(weak).length) d.weaknesses = words(weak);
  if (career?.trim()) d.career = parseCareer(career);
  return d;
}

/** Ergänzung eines bestehenden Starspielers (Stärke je Saison, Stärken/Schwächen, ggf. neuere Laufbahn). */
export function patchDef(d: LegendDef, line: string): LegendDef {
  const [, ratings, strong, weak, career] = line.split(';');
  const out: LegendDef = { ...d };
  const r = parseRatings(ratings);
  if (r) out.ratings = r;
  if (words(strong).length) out.strengths = words(strong);
  if (words(weak).length) out.weaknesses = words(weak);
  if (career?.trim()) out.career = parseCareer(career);
  return out;
}
