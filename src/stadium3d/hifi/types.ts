// Stadiontypen in Fotoqualität je Epoche (hifi/epoch0.ts …): Fassade und Dach eines Blocks nach der Kurzform
// „C0“ (Linie + Epoche, engine/stadiumStyles.ts). Fehlt ein Typ, baut styleParts.ts wie bisher.
import type { BlockId, StadiumBlock } from '../../types';
import type { Acc } from '../acc';
import type { Dim, Profile } from '../layout';
import type { StyleSpec } from '../styleParts';
import { EPOCH0, type Ctx } from './epoch0';
import { EPOCH1 } from './epoch1';
import { EPOCH2 } from './epoch2';
import { EPOCH3, EPOCH4 } from './epoch34';
import { EPOCH3_FH, EPOCH4_FH } from './epochFH';
import { Kit } from './kit';

const EPOCHS: Record<string, { facade: (c: Ctx) => void; roof: (c: Ctx) => void }>[] = [EPOCH0, EPOCH1, EPOCH2, { ...EPOCH3, ...EPOCH3_FH }, { ...EPOCH4, ...EPOCH4_FH }];
/** Baut Fassade und Dach im neuen Typ; false = für diesen Stil gibt es noch keinen. */
export function buildTyped(acc: Acc, dim: Dim, b: StadiumBlock, prof: Profile, st: StyleSpec, run?: BlockId[]): boolean {
  const key = st.key;
  if (!key || !/^[A-H][0-4]$/.test(key)) return false;
  // Linien F–H vor 2022 tragen die Ausprägung ihrer Verwandten (A, C, E) – dann auch deren neuen Typ
  const ep = Number(key[1]), line = ep < 3 ? ({ F: 'A', G: 'C', H: 'E' } as Record<string, string>)[key[0]] ?? key[0] : key[0];
  const ty = EPOCHS[ep]?.[line];
  if (!ty) return false;
  const c: Ctx = { k: new Kit(acc, dim, b.id), b, prof, roofMat: st.roofMat, skin: st.skin, run };
  ty.facade(c);
  if (b.roof !== 'none') ty.roof(c);
  return true;
}
