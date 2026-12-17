// =============================================================================
// Test-Vorlagen: Karten-Angaben für das Fenster „Spiel laden“ (Wunsch Pascal 17.12.2026, Mockup 06)
//   Liest jede Vorlage aus public/saves/index.json, rechnet mit game/saveCard.ts Platz, Form, Kontostand,
//   nächstes Spiel und Managerbild aus und schreibt sie als `card` (plus `managerName`, `savedAt`)
//   zurück in index.json. Ändert die Vorlagen selbst nicht. Läuft am Ende von scripts/make-test-saves.mjs,
//   auch einzeln: node scripts/run-ts.mjs scripts/test-saves-cards.ts
// =============================================================================
import { readFileSync, writeFileSync } from 'node:fs';
import lz from 'lz-string';
import { saveCardOf } from '../src/game/saveCard';
import type { Game } from '../src/game/state';

const MARKER = 'LZ1:';
const path = 'public/saves/index.json';
const list = JSON.parse(readFileSync(path, 'utf8')) as { file: string; generated?: string; card?: unknown; managerName?: string; savedAt?: string }[];
// Reihenfolge innerhalb eines Erzeugungstags: spätere Jahre gelten als neuer (wie beim Erzeugen).
for (const [i, b] of list.entries()) {
  const raw = readFileSync(`public/saves/${b.file}`, 'utf8');
  const save = JSON.parse(raw.startsWith(MARKER) ? lz.decompressFromUTF16(raw.slice(MARKER.length)) : raw) as { meta?: { managerName?: string }; game: Game };
  const g = save.game;
  b.card = saveCardOf(g);
  b.managerName = save.meta?.managerName || (g as unknown as { humans?: Record<string, { manager?: { name?: string } }> }).humans?.h1?.manager?.name;
  b.savedAt = `${b.generated ?? '2026-01-01'}T06:${String(i).padStart(2, '0')}:00Z`;
  console.log(b.file, JSON.stringify(b.card));
}
writeFileSync(path, JSON.stringify(list, null, 2) + '\n');
