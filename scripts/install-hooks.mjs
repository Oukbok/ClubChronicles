// Läuft bei npm install / npm ci ("prepare"): aktiviert die Git-Hooks aus .githooks/.
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (existsSync('.git') && existsSync('.githooks')) {
  try {
    execSync('git config core.hooksPath .githooks', { stdio: 'ignore' });
  } catch {
    // kein Git vorhanden – nichts zu tun
  }
}
