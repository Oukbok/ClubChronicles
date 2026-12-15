// =============================================================================
// Stationen „?“ (Verein unbekannt) der Kaderspieler nachgetragen (12/2026, Wunsch Pascal: Kaderspieler ohne
// „Verein unbekannt“). Die echten Kader kennen nur die Spielzeiten bei den abgefragten Vereinen; wohin ein Spieler
// dazwischen oder danach ging (MLS, Saudi-Arabien, 2. Ligen …), stand als „?“ in der Laufbahn. Quelle der
// Stationen: Wikidata (Eigenschaft „Mannschaft“ mit Beginn/Ende, CC0) über die Transfermarkt-Nummer bzw. den
// Wikipedia-Titel des Vorbilds, seit 15.12.2026 vorrangig die Transferhistorie von Transfermarkt (Pascal: „du darfst
// alles abrufen“, 48.098 Spieler, Abruf auf Pascals PC); echter Verein → Spielverein über die Vereinszuordnung der Kader, die Vorbild-Namen
// in docs/research und die Stadt (ein Spielverein = ein echter Verein). Echte Namen und Zuordnung nur im
// Arbeitsordner (squads-unknown), nie im Repo.
// Zeile: `Kennung|Beginn der Station „?“=Verein[,Datum Verein]…|…` – der erste Verein beginnt mit der Station,
// jeder weitere am genannten Datum; „ L“ = Leihe; „?“ = Rest bleibt unbekannt. Gilt nur für Stationen, die beim
// Laden noch „?“ sind (alle anderen Quellen gehen vor).
// =============================================================================
import { CAREER_ELSEWHERE, type LegendStation } from '../career';
import type { LegendDef } from '../types';
import { UNKNOWN_FILL_1 } from './unknownFill-1';
import { UNKNOWN_FILL_2 } from './unknownFill-2';
import { UNKNOWN_FILL_3 } from './unknownFill-3';
import { UNKNOWN_FILL_4 } from './unknownFill-4';
import { UNKNOWN_FILL_5 } from './unknownFill-5';
import { UNKNOWN_FILL_6 } from './unknownFill-6';
import { UNKNOWN_FILL_7 } from './unknownFill-7';
import { UNKNOWN_FILL_8 } from './unknownFill-8';

let idx: Map<string, string> | null = null;
function index(): Map<string, string> {
  if (!idx) {
    idx = new Map();
    for (const list of [UNKNOWN_FILL_1, UNKNOWN_FILL_2, UNKNOWN_FILL_3, UNKNOWN_FILL_4, UNKNOWN_FILL_5, UNKNOWN_FILL_6, UNKNOWN_FILL_7, UNKNOWN_FILL_8]) for (const l of list) idx.set(l.slice(0, l.indexOf('|')), l);
  }
  return idx;
}

/** Ersatz je Beginn einer Station „?“ aus einer Zeile. */
function parse(line: string): Map<string, LegendStation[]> {
  const out = new Map<string, LegendStation[]>();
  for (const seg of line.split('|').slice(1)) {
    const eq = seg.indexOf('=');
    const from = seg.slice(0, eq);
    const st: LegendStation[] = seg.slice(eq + 1).split(',').map((p, i) => {
      const f = p.trim().split(' ');
      const [date, club, flag] = i === 0 ? [from, f[0], f[1]] : [f[0], f[1], f[2]];
      return flag === 'L' ? { from: date, club, kind: 'loan' as const } : { from: date, club };
    });
    out.set(from, st);
  }
  return out;
}

/** Laufbahn mit nachgetragenen Stationen (nur Stationen „?“ mit Eintrag; sonst unverändert dasselbe Objekt). */
export function withUnknownFill(d: LegendDef): LegendDef {
  if (!d.career?.some((s) => s.club === CAREER_ELSEWHERE)) return d;
  const line = index().get(d.id);
  if (!line) return d;
  const fill = parse(line);
  let hit = false;
  const career = d.career.flatMap((s) => {
    const rep = s.club === CAREER_ELSEWHERE ? fill.get(s.from) : undefined;
    if (!rep) return [s];
    hit = true;
    return rep;
  });
  return hit ? { ...d, career } : d;
}
