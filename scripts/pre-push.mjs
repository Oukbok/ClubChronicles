// Pre-Push-Prüfung: verhindert rote Läufe der PR-Prüfung (und die Fehlermails dazu).
// 1. Konfliktmarken in versionierten Dateien  2. Typprüfung (npm run check)
import { execSync, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const fail = (msg) => {
  console.error(`\n[pre-push] ${msg}\n[pre-push] Push abgebrochen. Notfalls: git push --no-verify\n`);
  process.exit(1);
};

let markers = '';
try {
  markers = execSync("git grep -nI -E '^(<<<<<<<|>>>>>>>)( |$)'", { encoding: 'utf8' });
} catch {
  // git grep gibt 1 zurück, wenn nichts gefunden wurde
}
if (markers.trim()) fail(`Konfliktmarken gefunden:\n${markers.trim().split('\n').slice(0, 20).join('\n')}`);

if (!existsSync('node_modules')) {
  console.warn('[pre-push] node_modules fehlt – Typprüfung übersprungen (npm ci ausführen).');
  process.exit(0);
}

console.log('[pre-push] Typprüfung (npm run check) …');
const r = spawnSync('npm', ['run', '--silent', 'check'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (r.status !== 0) fail('Typprüfung fehlgeschlagen.');
console.log('[pre-push] OK');
