# Stadion in 3D

Plan in acht Etappen (Wunsch Pascal 13.12.2026): Die gezeichnete Stadionansicht wird durch ein 3D-Modell ersetzt.
Stand: Etappe 1 (Bauregeln, `engine/stadiumRules.ts`) und Etappe 2 (3D-Grundlage) sind eingebaut. Die Zeichnung
(`views/club/stadium/StadiumScene.tsx`) bleibt bis Etappe 3 der Ort zum Anklicken und Bauen.

## Aufbau (`src/stadium3d/`)
- `layout.ts` – reine Rechnung ohne three.js. Einheiten Meter, Ursprung Feldmitte, Haupttribüne bei +y, Nord bei −x.
  Die Tribünen stehen an einer Vorderkante (Rechteck mit runden Ecken; mit Laufbahn größer und runder, `dimOf`).
  `frameOf(dim, block, t)` = Punkt und Richtung nach außen auf dieser Kante, `profileOf(block, logenband)` = Querschnitt
  (Ränge mit Stufentiefe 0,75 m, oben steiler; ein oberer Rang ragt bis 8 m über den unteren; Band dazwischen 2,6 m,
  mit Logen 4,2 m), `sectionsOf` = Abschnitte zwischen den Treppen.
- `build.ts` – `buildStadium({ blocks, track, primary })` baut daraus die Körper: je Block eine Gruppe
  (`userData.blockId`, für das Anklicken ab Etappe 3), je Material ein Netz. Ränge als Stufenkörper, Sitzreihen als
  Farbbänder (Stehränge ohne), Logenband als Glas, Außenwand mit Pfeilern, Dach auf Stützen (Teildach mit Pfosten,
  volles Dach an Kragträgern), Tore. Kein DOM, läuft im Test unter Node.
- `palette.ts` – Farben des neutralen Stils (Modelloptik, bewusst kein Fotorealismus). Die fünf Stillinien (Etappe 5)
  ersetzen diese Tabelle je Block. Sitzfarbe = Vereinsfarbe.
- `viewer.ts` – `StadiumViewer` (Szene, Rasen mit Linien als Canvas-Bild, Vorplatz, Sonne mit Schatten, Kamera:
  linke Maustaste dreht, Mausrad zoomt, Höhenwinkel und Abstand begrenzt). Gezeichnet wird nur bei Änderungen.
  `stadiumStill(input, breite, höhe)` liefert ein Standbild als Bild-Adresse (Übersichtsbild, später Ausweichstadion).
- `views/club/stadium/Stadium3D.tsx` – React-Hülle. Lädt `viewer.ts` erst beim Öffnen nach (eigenes Stück im Build,
  rund 0,6 MB), three.js liegt deshalb nicht im Hauptpaket.

## Im Spiel
Verein › Stadion, Kästchen **3D-Vorschau** in der Leiste (gemerkt in `localStorage` `fm_stadium_3d`). Die Vorschau zeigt
dieselben Blöcke wie die Zeichnung, im Planungsmodus also den Entwurf.

## Bibliothek
three.js 0.187.0 (MIT-Lizenz, Weitergabe mit einem verkauften Spiel erlaubt), Typen `@types/three` nur für die Prüfung.

## Tests
- `npm run test:stadium3d` – Körper ohne Browser: Vorderkante lückenlos (auch mit Laufbahn), Querschnitte, Größe,
  Zahl der Dreiecke (größtes Stadion rund 120.000).
- `node tests/stadium3d-shots.mjs [ordner] [beispiel]` – Bilder von fünf Beispielstadien aus drei Blickwinkeln ohne
  Spiel (`tests/stadium3d-page.ts`), prüft WebGL-Start und Standbild.
- `node tests/stadium-shots.mjs` – schaltet am Ende die 3D-Vorschau im Spiel ein, dreht und schaltet zurück.
