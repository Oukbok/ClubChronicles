# Finaltag-Figuren (images/stadium3d/models/ceremony/)

Fünf Tripo-Figuren der 3D-Torszene (Feldspieler A/B/D, Torwart, Schiedsrichter) mit Mixamo-Bewegungen
für Einlaufen und Siegerehrung. Quellen liegen nicht im Repo:

- Figuren: `C:\Legacy FC\FM1975-3d\public\match3d\tripo*/player.glb` (Torszene, mit Mixamo-Skelett)
- Bewegungen (Mixamo, FBX ohne Skin, 30 fps): Unarmed Walk Forward, Happy, Clapping, Waving, Cheering, Excited, Victory

Ablauf: `server.mjs` liefert three.js, die Figuren und die FBX aus; `page.html` + `retarget-page.js` übertragen
jede Bewegung im Browser auf das Skelett der Figur (Weltdrehung relativ zur Ruhehaltung, Ausgleich A-/T-Haltung
je Knochen wie `scripts/match3d/retarget_clips.py` der Torszene, Hüfte nur in der Höhe). `build.mjs` (gltf-transform,
nicht im Repo installiert) ersetzt die über 250 Bewegungen der Torszene durch die sieben neuen und schreibt die GLB.
Pfade in den Skripten an die eigene Ablage anpassen.
