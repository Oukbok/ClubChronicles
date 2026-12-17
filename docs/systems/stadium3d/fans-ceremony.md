# Stadion in 3D – Fans und Choreos, Finaltag, Training mit Fußball-Bewegungen

Teil von `docs/systems/stadium3d.md` (Index).

## Fans und Choreos (13.12.2026, Wunsch Pascal)
In der Spieltagsansicht zeigt die Kurve, was zur Epoche, zum Land, zur Fanszene und zur Rivalität mit dem nächsten Heimgegner passt.
Keine echten Gruppen, keine Schrift, keine Wappen: alle Motive sind Farbfelder in den Vereinsfarben.
- **Regeln** `engine/fanDisplay.ts` (ohne three): `fanDisplay({ year, cc, scene, rivalHeat, rate, seed })` → Anteil Schals (Strick bis 1994,
  danach bedruckt), Fähnchen, Schwenkfahnen und Stangenlänge (lang bis 1991), Zaunfahnen, Doppelhalter (ab `ultrasFrom(cc)` + 4 Jahre),
  Choreo (`mosaic` Papptafeln, `sheet` Blockfahne über den Unterrang, `streamers` Folienbahnen; Wahrscheinlichkeit nach Ultra-Anteil, Derby
  ≥ 40 ×1,5, Erzfeind ≥ 70 ×2,2), Bengalos/Rauch (Verbot je Land und Jahr `pyroBan`: Britische Inseln nach 1985 nie), Papierschnipsel
  (bis 1995, Süden mehr), Vorsänger (`capo`) und Trommeln. Fest je Spiel über `seed` (Spiel-ID).
- **Daten aus dem Spiel** `game/stadiumFans.ts` `matchdayFans(g, rate)`: nächstes Heimspiel (Gegner, Farben), Hitze aus `feudHeat`
  (fester Derbygegner mindestens 55), Fanszene aus `g.environment.scene`. Nur lesen, nichts im Spielstand.
- **3D** `stadium3d/fans.ts` `buildFans` aus den Figuren von `crowd.ts` (`figs`: Ort, Blickrichtung, Block, Lage `t`, Reihe `rf`):
  Arme + Schal oder Tafel als Instanz-Netze, Fahnen (Stange + Tuch je Motiv), Doppelhalter, Zaunfahnen (ein Netz mit Motiv-Atlas),
  Blockfahne über die Reihen des Unterrangs. Motive `stadium3d/fanTextures.ts` als `DataTexture` (Bau läuft auch unter Node).
  Bengalos, Rauch (Bengalo-Rauch rötlich, Rauchtöpfe in Vereinsfarben) und Papier `stadium3d/fanFx.ts` als `Points` mit eigenem Shader.
- **Bewegung** `stadium3d/fanShader.ts`: je Instanz `aFan` (0 Zuschauer, 1 Heimkurve, 2 Gäste); die Grafikkarte rechnet Hüpfen, Wippen,
  Wehen und Schwenken aus `uTime`, `uJumpHome`/`uJumpAway`, `uSing`. `StadiumModel.fans.tick(t)` (im Viewer-Takt), `viewer.celebrate(1|2)`
  = Torjubel (7 s voll, 5 s abklingen, Papier rieselt). Ohne Animation (einfache Stufe) steht alles in Ruhe.
- **Grafikstufen:** einfach ohne Arme, halb so viele Fahnen, wenig Rauch, keine Lichter; hoch mit flackernden Punktlichtern an den Bengalos.
- **Fertige Modelle** (Tripo3D, Konto Pascal, KI-erzeugt, 14.12.2026 neu aus Vorlagebildern): `fanPodium` (Vorsänger-Podest, 1,4 m breit, Deck 1,25 m = `CAPO_DECK`, Leiter zum Feld), `fanCapo` (Vorsänger mit Megafon und Schal, 1,95 m bis zur Hand, blickt zur Kurve), `fanDrum` (Trommel, 0,75 m) über `props.ts`, mit Farbtextur. Alles, was in der Textur Signalrot ist (Jacke, Schalstreifen, Kessel, Geländer), wird über `Prop.paint` in der Vereinsfarbe gezeigt (`clubKeyMaterial` in crowdModels.ts, gleicher Farbschlüssel wie die Zuschauer). Die frühere Einfärbung je Fläche (`PAINT`) ist entfallen (Pascal: sah schlecht aus). Vorderseite nach der Aufbereitung entlang x, daher `PODIUM_TURN`/`CAPO_TURN`. Fehlen sie, entfällt nur das. Rohdateien in Pascals Downloads, Aufträge in Tripo (Bild-zu-3D).
- **Zuschauer als Modelle** (`crowdModels.ts`, Wunsch Pascal 14.12.2026, nur Qualität „hoch“): 20 Tripo-Figuren `crowd01`–`crowd20` (15 stehend, 5 sitzend mit Stuhl), je ≈ 2.000 Dreiecke, Textur 1024 px, Blick +z, Boden 0. Die `NEAR_MAX` der Kamera nächsten Figuren (`CrowdLod.update` in `viewer.place`, neu bei 2,5 m Kamerabewegung) zeigen ein Modell, die schlichte Figur aus crowd.ts (samt Arme/Schal aus fans.ts, `hideFigs`) wird dafür ausgeblendet. Kleidung in Signalrot wird zur Farbe der Figur (Heim/Zweit/Gäste/Alltag); Maß ist der Rotanteil, damit Haut nicht mitgefärbt wird.
  - **Zweite Runde** (Wunsch Pascal 14.12.2026, Bild-zu-3D aus selbst erzeugten Vorlagen): `crowd21`–`crowd55`, jede Figur hat eine Art (`CrowdKind`): `vip` (21–24 Herr im Anzug sitzend, 25–28 Dame im Kamelmantel stehend, 29–32 Sakko sitzend), `ultra` (33–40 vermummt: Sturmhaube, Halstuch oder Kapuze mit Schal vor dem Gesicht), `jersey` (41–43 sitzend mit Schal, 44–55 stehend im Trikot), dazu `kid` (crowd09, crowd19) und `normal`. Aussortiert: drei Ultras ohne Beine, ein Sitzender mit zwei Extra-Stühlen. Dritte Runde (Pascal 14.12.2026): `crowd56`–`crowd65` VIP im Pullover über dem Hemd mit Schal (56/63 Herr stehend, 59–61 Dame stehend, übrige sitzend), aus 50 000 Flächen auf ≈ 4.900 Dreiecke (bei 2.000 verschmieren die Gesichter). Vierte Runde (Pascal 14.12.2026, 50 weitere): `crowd66`–`crowd115` – 66–79 Trikot stehend, 80–85 Trikot sitzend, 86–95 Alltagskleidung stehend (Kapuzenpulli, Daunenjacke, Lederjacke mit Schal …), 96–103 Alltagskleidung sitzend, 104–111 vermummte Ultras, 112–115 ältere Fans; Textur 512 px (spart Grafikspeicher, ≈ 1,4 MB je Modell statt 5,6 MB), Vorlagebilder 9:16 aus Tripo (Sitzende ausdrücklich auf *einem* Stuhl, sonst malt das Bild eine Bank mit). Tripo-Aufträge in project-files fans-3d/tripo-fans50-ids.json. Schals der einfachen Figuren: schmales Band mit zwei hängenden Enden (`scarfGeometry` in fans.ts, vorher breiter Kasten, wirkte wie eine Tafel).
  - **Bildkarten statt einfacher Figuren** (Wunsch Pascal 14.12.2026, „alte Modelle ganz raus“): `crowdImpostors.ts` rendert jedes geladene Tripo-Modell einmal von vorn in einen Atlas (128×256 px je Zelle, `bakeCrowdCards` in `viewer.ts`, sobald die Modelle geladen sind). Jede Figur außerhalb der nahen 3000 ist eine Karte aus 2 Dreiecken (alphaTest, gleicher Farbschlüssel und gleiches Modell wie im Nah-LOD, gleiche Sprung-/Sing-Animation). Sobald die Karten stehen, sind die einfachen Kastenfiguren und ihre Arme unsichtbar (`simpleArms(false)`); ohne Modelle (niedrige Stufe, Ladefehler) bleiben sie als Rückfall.
  - **Verteilung** (`crowdLod`, `CrowdMix` aus `FanDisplay.jerseys`/`masked`): VIP-Plätze (Rang `business`/`komfort` oder Mitte des Unterrangs eines `vip`-Blocks, `Fig.vip` in crowd.ts) zu 60 % schick; Fanblock/Gästeblock: Anteil `masked` vermummt, dann `jerseys` im Trikot, nur 2 % Kinder; übrige Plätze: Trikots × 0,35, 6 % Kinder, 4 % schick. Fehlt eine Art in der Haltung (stehend/sitzend), nimmt sie die nächste (ultra → Trikot → normal).
  - `fanDisplay`: `jerseys` 6 % (70er) → 50 % (ab 2000) + Fanclubs − Hooligans; `masked` nur mit Ultraszene (> 3 Jahre), ab 2000 stärker, Derby × 1,3, höchstens 30 %. Fahnen 14.12.2026 vermehrt (Schwenkfahnen × 1,6/1,3/1,1, Fähnchen bis 4,5), Doppelhalter höchstens 8 (Pascal: „mehr Fahnen als diese Plakate“).
- **Regeln für Tripo-Modelle (Pascal 14.12.2026):** immer ein gutes Vorlagebild (Tripo-Bildwerkzeug, freigestellt, ohne Logos), bei Bauteilen gerade Linien prüfen; fertiges Modell vor dem Einbau selbst prüfen (schiefe Linien, verschmierte Texturen → neu).
- **Seite:** `views/club/StadiumView.tsx` reicht `fans` an `Stadium3D`, Knopf „Tor!“ (`.sv-goal`) neben „Spieltag“.
- **Torszene:** dieselbe Rechnung nutzbar – `buildCrowd(…, anim)` + `buildFans(dim, blocks, profiles, figs, input, high)`, je Bild `tick`, beim Tor `celebrate`.
- Tests: `npm run test:fandisplay` (Regeln je Epoche/Land, Bau in beiden Stufen, Torjubel), Bilder `node tests/stadium3d-shots.mjs <ordner> fans`.


## Finaltag: Pokal-Podest, Einlaufen, Siegerehrung (14.12.2026, Wunsch Pascal)
„Bei Finalspielen soll der Pokal auf einem Podest am Spielfeldrand stehen, an dem die Spieler beim Einlaufen vorbeilaufen, und bei
der Siegerehrung recken die Spieler auf einer großen Bühne den Pokal in die Luft.“
- **Ablauf** `engine/finalCeremony.ts` (ohne three, auch für die 3D-Torszene nutzbar): `ceremonyLayout(year, frontY)` = Epoche
  (`classic` bis 1989: Tisch mit weißem Tuch, Holzpodest; `tv` bis 2005: Sockel, Fernsehbühne mit Rückwand und Konfetti; `show`:
  Glassockel, große Bühne mit Lichtwand, Konfettikanonen, Funkenfontänen), Lage des Podests (Mitte zwischen Tunnelmund und
  Seitenlinie), Bühne vor der Haupttribüne (Front zur Haupttribüne, hinten ein Podest für die zweite Reihe), Einlaufkinder ab 1996.
  `walkoutScript` (Schiedsrichter vorn, beide Teams links und rechts am Podest vorbei, Reihe vor der Haupttribüne, Kapitäne innen,
  winken) und `awardScript` (Sieger über die Treppen auf die Bühne, klatschen; Präsident übergibt dem Kapitän, der reckt den Pokal,
  alle springen, danach Recken in Wellen; Verlierer seitlich applaudieren) liefern je Zeitpunkt Ort, Blickrichtung, Haltung
  (`stand`, `clap`, `wave`, `armsUp`, `jump`, `hold`, `lift`, `hand`) mit Übergang und den Ort des Pokals.
- **3D** `stadium3d/ceremony.ts` `CeremonyView` (Podest, Bühne, Konfetti/Funken als `Points`-Shader, Pokal aus `trophy3d`
  `trophyObject` in echter Größe `TROPHY_H`) und `stadium3d/ceremonyFigures.ts` (Spieler aus runden Teilen wie `people.ts`, acht
  `InstancedMesh` für alle, Trikot/Hose/Stutzen je Figur, Arme als Richtung je Haltung). Viewer: `setCeremony(input | null)`,
  `playCeremony('walkout' | 'award')` (Kamera gleitet an einen festen Platz, beim Recken jubelt die Kurve des Siegers über
  `fans.celebrate`); ohne Animation (einfache Stufe) zeigt der Knopf den Höhepunkt als Standbild. Canvas `data-ceremony`.
- **Spiel** `game/finalCeremony.ts`: `finalDayOf(g)` sucht im Kalender 21 Tage voraus bzw. 4 Tage zurück das Endspiel des eigenen
  Vereins (Landespokal letzte Runde, bei Hin-/Rückspiel nur das Rückspiel; Europapokal-Finale; Supercup/Weltpokal „Finale“), Pokal
  über `shapeOf` wie in der Vitrine, nach dem Spiel den Sieger. `ceremonyInput` = Trikots (`kitBuild`, Ausweichtrikot bei ähnlichen
  Farben), Sieger. Vor dem Spiel ist der eigene Verein Sieger der Vorschau. Nichts im Spielstand.
- **Seite** Verein › Stadion › Spieltag: Karte `views/club/stadium/FinalCard.tsx` (`.sv-final`, feste Größe) oben rechts mit
  „Einlaufen“ und „Siegerehrung“; ohne Endspiel Schalter „Vorschau“.
- Tests: `npm run test:ceremony` (alle laufen dicht am Podest vorbei, niemand durch das Podest, Reihe, alle Sieger auf der Bühne,
  Kapitän reckt den Pokal über den Kopf, niemand schwebt), Bilder `node tests/stadium3d-shots.mjs <ordner> finale`, im Spiel
  `node tests/final-ceremony-shots.mjs [ordner]` (`QUALITY=high` am PC mit Grafikkarte zeigt die Bewegung).
- Offen: dieselbe Zeremonie in der 3D-Torszene mit den Mixamo-/Tripo-Spielern; Finale auf neutralem Platz zeigt das eigene Stadion.

- Seit 14.12.2026 (Wunsch Pascal: neueste Grafiken, Tripo in guter Qualität): Bühne und Podest je Epoche als Tripo-Modell (`stadium3d/ceremonyProps.ts`, `images/stadium3d/models/ceremony/stage-*.glb`, `podium-*.glb`); die gezeichnete Fassung bleibt als Ersatz (niedrige Qualität, Modell fehlt). Treppen, Reihen und hinteres Podest aus `STAGE_FIT` (engine/finalCeremony.ts), Spieler stehen über ein Höhenraster aus dem Modell auf den Stufen. Figuren = Tripo-Spieler der Torszene mit Mixamo-Bewegungen (`ceremonyModels.ts`), Trikots aus dem Baukasten. Schiedsrichter immer dunkel (Teile des Hemds liegen im Material der Hose). Trainerbank `dugout.glb` neu aus Tripo. Herkunft und Aufbereitung: `scripts/stadium3d/ceremony/README.md`.

## Training mit echten Fußball-Bewegungen (17.12.2026, Pascal: „die Bälle warpen nur herum“, „Animationen krass basic“)
- Bewegungen: 26 Feldspieler- und 19 Torwart-Aufnahmen der Torszene (Pass, Annahme, Schuss, Kopfball, Paraden, Fangen,
  Abwurf, Laufen) als Skelett-GLB `images/stadium3d/models/training/moves.glb`/`moves-gk.glb` (ohne Mesh, Hüftweg
  herausgerechnet). Erzeugen: `scripts/stadium3d/training/` (`build-moves.mjs` → `measure-moves.mjs` → `gen-data.mjs`,
  Quelle = Torszene `public/match3d/tripo*/player.glb`, `_v2`-Fassungen aus Cascadeur werden bevorzugt). Gemessene Daten
  (Dauer, Weg, Drehung, Kontaktpunkt/-zeit, Abwurfpunkt, Laufgeschwindigkeit) stehen in `trainingMoves.data.ts`.
- `trainingMoves.ts` rechnet die Aufnahmen im Browser auf die Finaltag-Figuren um (`addTrainingMoves`, im Betrachter nach
  `loadCeremonyModels`).
- `drillPlay.ts` = Drehbuch: Figuren (`Fig`: hold/go/play/touch/close) und Ball (`Ball`: rest/roll/fly/hand/foot) als
  Schleifen. `touch` stellt die Figur so hin, dass der gemessene Kontaktpunkt der Aufnahme genau zur Kontaktzeit am Ball
  ist; der Ball bewegt sich nur nach Fuß-/Handkontakt (Rollen gebremst, Flug als Parabel). Was über das Schleifenende
  hinausgeht, läuft am Anfang weiter.
- Übungen in `drills.ts`: gemischt (Passpaare, Dribbling durch Stangen, Laufgruppe), Spielform mit Torabschluss,
  Torschuss nach Zuspiel, Torwarttraining (Schüsse auf vier Höhen, Abwurf), Sprint, Rondo.
- Test `npm run test:drillplay`: keine Sprünge von Spielern (> 9 m/s) oder Ball (> 32 m/s), jeder Stoß mit Fuß/Hand am Ball.
  Bilder: `node tests/drill-shots.mjs`, Testseite `window.drillSpots(t)` nennt die Lage der Figuren.
