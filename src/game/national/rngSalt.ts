// Zufall der Länderspiele je Spielstand (Realismus-Prüfung 12/2026): Turniere, Qualifikation und
// Torschützen hingen bisher nur an Turnier und Jahr – in jedem Spielstand gewann dieselbe Nation.
// Der Salt liegt im Länderspiel-Zustand (`national.salt`, optional; fehlt er, wird er beim ersten Zugriff
// gezogen). Bereits gespielte Turniere bleiben unverändert, nur künftige Auslosungen ändern sich.

/** Salt des Spielstands (nimmt den Zustand von nationalState bzw. die Qualifikation, gleiches Objekt). */
export function natSalt(st: unknown): number {
  const s = st as { salt?: number };
  if (!s.salt) s.salt = 1 + Math.floor(Math.random() * 2_000_000_000);
  return s.salt;
}
