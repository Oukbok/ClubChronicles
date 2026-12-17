# Finaltag-Figuren (images/stadium3d/models/ceremony/)

Fünf Tripo-Figuren der 3D-Torszene (Feldspieler A/B/D, Torwart, Schiedsrichter) mit Mixamo-Bewegungen
für Einlaufen und Siegerehrung. Quellen liegen nicht im Repo:

- Figuren: `C:\Club Chronicles\FM1975-3d\public\match3d\tripo*/player.glb` (Torszene, mit Mixamo-Skelett)
- Bewegungen (Mixamo, FBX ohne Skin, 30 fps): Unarmed Walk Forward, Happy, Clapping, Waving, Cheering, Excited, Victory

Ablauf: `server.mjs` liefert three.js, die Figuren und die FBX aus; `page.html` + `retarget-page.js` übertragen
jede Bewegung im Browser auf das Skelett der Figur (Weltdrehung relativ zur Ruhehaltung, Ausgleich A-/T-Haltung
je Knochen wie `scripts/match3d/retarget_clips.py` der Torszene, Hüfte nur in der Höhe). `build.mjs` (gltf-transform,
nicht im Repo installiert) ersetzt die über 250 Bewegungen der Torszene durch die sieben neuen und schreibt die GLB.
Pfade in den Skripten an die eigene Ablage anpassen.

## Bühne und Podest je Epoche (`stage-*.glb`, `podium-*.glb`)

Tripo, Bild-zu-3D (HD-Modell, 50 000 Flächen, 2K-Textur). Vorlagebilder vorher im Tripo-Bildwerkzeug (Nano Banana,
1:1, freigestellt auf hellgrauem Grund, ohne Schrift/Logos) erzeugt und auf gerade Linien geprüft; jedes Modell danach
von allen Seiten geprüft. Rot in der Textur (Lichtbänder) = Farbschlüssel für die Vereinsfarbe des Siegers.

| Datei | Epoche | Tripo-Auftrag |
|---|---|---|
| stage-show.glb | ab 2006: schwarze Bühne, Lichtwand mit roten Bändern | ce16e7c4-598d-4bcd-bed4-0888d2eaa724 |
| stage-tv.glb | 1990–2005: Navy-Fernsehbühne, Rückwand mit weißem Rahmen | c5deb8e5-ed71-4b0e-b749-7aa7d763bd25 |
| stage-classic.glb | bis 1989: Holzpodest, grünes Tuch, Tisch | a62be8db-f077-46eb-b187-4622d316729d |
| podium-show.glb | Glassockel mit Lichtring | 26a3e42c-6d77-45c4-8f5d-f9bdae0807e1 |
| podium-tv.glb | Navy-Säule mit Stahlringen | f31921a1-8e2a-4554-83e2-f878dba20a0f |
| podium-classic.glb | Tisch mit weißem Tuch und Navy-Band | 1a4ffaaf-5c9d-40af-9399-f02473ded44e |

Aufbereitung (gltf-transform + sharp): `stage.mjs <roh.glb> <ziel.glb>` misst die größte waagerechte Fläche (Bühne)
und normiert sie auf x, z ∈ [−0,5; 0,5], Oberkante y = 1; `podium.mjs` normiert auf Höhe 1. Lage der Treppen,
Reihen und des hinteren Podests stehen danach als Anteile in `STAGE_FIT` (engine/finalCeremony.ts) – bei einem neuen
Modell dort nachmessen. `prep-prop.mjs <roh> <ziel> <länge m> <drehung°>` bringt Requisiten wie die Trainerbank
(`../../../images/stadium3d/models/dugout.glb`, Tripo-Auftrag 61c7a61b-9825-4ed7-b751-e403d278374d) auf echte Länge.

## Rumpf aufrecht + Gehen ruhiger (`upright-walk.mjs`)
Die Umrechnung trifft die Knochenrichtungen von Mixamo, übernimmt dabei aber ein hohles Kreuz: Becken vor, Brust
zurück, Kopf vor – die Figuren standen „schief wie ein S“ (Pascal 14.12.2026). `upright-walk.mjs <in.glb> <out.glb>`
legt je Rumpfknochen (Hips, Spine*, Neck, Head) eine feste Weltdrehung an, die den mittleren idle-Stand auf die
aufrechte Ruhehaltung des Modells bringt, in allen Bewegungen; Beine und Arme behalten ihre Weltdrehung. Danach im
Clip `walk`: Beine 60 %, Rumpf 50 %, Oberarm 60 %, Unterarm 30 % der Bewegung um den idle-Stand, Hüftwippen halb
(der Mixamo-Gang hebt die Knie stark). Nach jedem neuen Lauf von `build.mjs` erneut anwenden (Eingabe = frische
Ausgabe von build.mjs, nicht zweimal anwenden).
