// Von einer anderen Seite aus die Gelände-Übersicht auf „Stadion & Gelände“ verlangen (views/club/stadium/GroundsOverview.tsx):
// erst `requestGrounds()`, dann zur Seite `stadium` wechseln. Die Anfrage gilt einmal.
const KEY = 'fm_stadium_open';
export function requestGrounds() { try { sessionStorage.setItem(KEY, 'gelaende'); } catch { /* ohne Speicher öffnet nur das Stadion */ } }
export function takeGroundsRequest(): boolean {
  try { const v = sessionStorage.getItem(KEY) === 'gelaende'; sessionStorage.removeItem(KEY); return v; } catch { return false; }
}
