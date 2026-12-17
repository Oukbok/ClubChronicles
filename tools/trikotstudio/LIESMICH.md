# Club Chronicles – Trikot-Studio (Godot)

> **Kopie im Spiel-Repo** (`tools/trikotstudio/`, ohne `.import`/`.uid`): In Godot öffnen = diesen Ordner als `trikots` in ein Godot-Projekt kopieren (`res://trikots`, siehe „Starten“). Das Spiel nutzt dieselben Daten: Shader übertragen nach `src/components/kit/kitShader.ts` (Änderungen am Shader dort nachziehen), Muster/Vorlagen/Maße in `src/data/kitStudio.ts`, Vorlagen-Bilder als WebP in `images/kits/` (erzeugt mit Python/Pillow: `shade` verlustbehaftet q 90 als Graustufen, `mask`/`mask2` verlustfrei – Befehl im Kopf von `src/data/kitStudio.ts`).

Baut Trikots mit Licht, Falten und Stoff aus drei Schnitt-Vorlagen und färbt sie nach Wunsch ein.
Läuft mit Godot 4.4 oder neuer (Forward+ und Kompatibilität).

## Starten
1. Ordner `trikots` liegt im Godot-Projekt (res://trikots).
2. In Godot `trikots/szenen/TrikotStudio.tscn` öffnen und **F6** drücken (aktuelle Szene starten).

## Bedienung
- **Vorlage**: die zehn Vereine aus `daten/trikots.json`.
- **Schnitt**: Rundhals, V-Ausschnitt, Polokragen.
- **Muster**: 21 Muster (Streifen, Mittelstreifen, Ringel, Wellen, Schärpe, Nadelstreifen, Brustring, Schulterkeile, Tannen, Verlaufsstreifen, Kanten, Zweigeteilt, Geviertelt, Karo, Diagonalstreifen, Chevron, Kreuz, Farbverlauf, Rauten, Abstrakt, Einfarbig).
- **Schalter**: Ärmel in eigener Farbe, Muster nur auf dem Rumpf, Muster spiegeln, Ärmel getauscht (bei Zweigeteilt/Geviertelt hat der linke Ärmel die Farbe der rechten Seite).
- **Farben**: Grundfarbe, Musterfarbe, Akzent (Paspel, Verlauf, Wellenlinien, oberes Chevron-Band, Rauten-Linien, zweite Pinselfarbe), Kragen, Bündchen, Ärmel.
- **Regler**: Anzahl, Breite, Winkel, Versatz/Höhe, Welle – wirken je nach Muster.
- **Wappen**: alle PNG-Dateien aus `wappen/` (eigene Wappen einfach dort ablegen, 512 × 600 mit Transparenz).
- **Als PNG speichern** / **Alle Vorlagen exportieren**: Bilder landen im Benutzerordner von Godot (`user://trikots/`, der Pfad steht unten im Studio).
- **Als Vorlage kopieren**: legt die aktuelle Einstellung als JSON in die Zwischenablage – in `daten/trikots.json` einfügen, dann ist sie eine Vorlage.

## Alle Trikots ohne Oberfläche rendern
`Godot.exe --path <Projektordner> res://trikots/szenen/AlleExportieren.tscn -- --ziel=C:/temp/trikots --groesse=512`

## Aufbau
- `vorlagen/<schnitt>_shade.png` – Licht/Falten/Stoff in Graustufen (Mitte = neutral)
- `vorlagen/<schnitt>_mask.png` – R Kragen, G Bündchen, B Ärmel, A Umriss; `_mask2.png` R = Innenseite
- `vorlagen/vorlagen.json` – Lage von Rumpf und Wappen je Schnitt
- `shader/trikot.gdshader` – setzt Farbe, Muster, Wappen und Licht zusammen
- `skripte/` – Studio, Ansicht, Export, Stammdaten
