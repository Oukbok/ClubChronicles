# Stadion in 3D

Plan in acht Etappen (Wunsch Pascal 13.12.2026): Die gezeichnete Stadionansicht wird durch ein 3D-Modell ersetzt.
Stand: Etappe 1 (Bauregeln, `engine/stadiumRules.ts`), Etappe 2 (3D-Grundlage) und Etappe 3 (Ausbau im Modell) sind
eingebaut. Die gezeichnete Stadionansicht ist entfernt (kein Rückfall, Entscheidung Pascal); übrig sind nur
`views/club/stadium/tierGeometry.ts` für das kleine Stadion im Geländebild und `venues.ts` (Plätze im Umfeld als Daten).
Etappe 4 (Ausstattung sichtbar), Etappe 5 (Stile), Etappe 6 (Baustellen, Ausweichstadion), Etappe 7 (Spieltagsansicht) und Etappe 8 (Grundstück, Veranstaltungen) sind ebenfalls eingebaut. Damit ist der Plan umgesetzt. Noch nicht im Modell: Zuschauer (Etappe 7), zugekaufte
Grundstücke (Etappe 8).

## Teile (nur den passenden lesen)

- `stadium3d/core.md` – Aufbau; Im Spiel; Stile; Baustellen und Ausweichstadion; Spieltagsansicht; Grundstück und Veranstaltungen; Bibliothek; Tests
- `stadium3d/planner.md` – Planer; Neubau aus einem Guss; Ausstattung beim Neubau; Anzeigen kombinieren, Videoring, Videoring am Dach
- `stadium3d/look.md` – Look; Grafikstufen; Rasen, Tore, Eckfahnen, Spielertunnel; Fertige Modelle; Kamera; Leistung der Seite Stadion & Gelände
- `stadium3d/surroundings.md` – Häuser je Epoche und Stadt außen herum; Leute; Häuser mit Fassadenbild; Wege der Leute auf dem Vorplatz; Gärten; Rechtsverkehr; Gelände: Animationen beim Ziehen, Trainingsplatz; Vegetation; Wetter und Tageszeit
- `stadium3d/fans-ceremony.md` – Fans und Choreos; Finaltag: Pokal-Podest, Einlaufen, Siegerehrung; Training mit echten Fußball-Bewegungen
- `stadium3d/stadium-types.md` – Stadien der Siebziger und Flutlicht; Stadien der Epoche ab 1988; Stadien der Epoche ab 2003; Acht Stillinien ab 2022, Flutlicht-Rückseite; Fotoqualität – Probe-Tribüne; Fotoqualität im Spiel – 25 Stadiontypen; Logen, VIP-Bereich, Sitzfarben und Schriftzüge; Nachträge zu Runde 3

Neue Abschnitte in den passenden Teil schreiben; wird ein Teil größer als ≈ 20 KB, einen neuen Teil anlegen und hier eintragen.
