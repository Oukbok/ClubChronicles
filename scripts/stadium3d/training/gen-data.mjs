import fs from 'fs';
const [a, b, out] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(a)), B = JSON.parse(fs.readFileSync(b));
const LOOP = /^(offensive_idle|goalkeeper_idle|jog_forward|jog_backward|fast_run|goalkeeper_sidestep|md_iddle_stand|md_goalkeeper_iddle|md_goalkeeper_ballwalkf)$/;
const row = (k, v, gk) => { const r = { ...v }; if (LOOP.test(k)) { delete r.yaw; r.loop = 1; } if (gk) r.gk = 1; return `  ${k}: ${JSON.stringify(r)},`; };
const lines = [
  '// Erzeugt von scripts/stadium3d/training/measure-moves.mjs – nicht von Hand ändern.',
  '// Je Aufnahme: Dauer d (s), Drehung turn (Bogenmaß), Hüftweg path (x, z je 0,1 s, Blick +z, +x = links der Figur),',
  '// Verlauf der Drehung yaw (25 Stützstellen, wird beim Laden aus der Hüfte genommen), Ballkontakt hit (Zeit, Körperteil,',
  '// Lage relativ zum Start), Abwurf release, Bodentempo speed (m/s bei Abspieltempo 1), loop = Schleife, gk = Torwartdatei.',
  'export interface MoveInfo { d: number; turn: number; path: number[]; yaw?: number[]; hit?: { t: number; part: string; p: [number, number, number] }; release?: { t: number; p: [number, number, number] }; speed?: number; loop?: 1; gk?: 1 }',
  'export const MOVES: Record<string, MoveInfo> = {',
  ...Object.entries(A).map(([k, v]) => row(k, v, false)), ...Object.entries(B).map(([k, v]) => row(k, v, true)), '};', ''];
fs.writeFileSync(out, lines.join('\n'));
