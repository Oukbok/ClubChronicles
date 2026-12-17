# Bilderliste – generierte Bilder für den AAA-Look

Lebende Liste (Wunsch Pascal): Jeder neue oder umgebaute Bereich trägt hier seine Bildwünsche ein.
Bilder kommen nach `images/<bereich>/`. Jede Stelle hat eine gezeichnete Ersatzdarstellung,
das Spiel läuft also auch ohne Bild. Ein Bild wird erst angezeigt, wenn es im jeweiligen Register
(z. B. `src/data/trophyImages.ts`) eingetragen ist.

## Stand und nächste Bilder (Stand 9. November 2026, Look „Akte 1975“)
**Vorhanden:** Papiertextur, Aktenmappe (Newscenter), Newscenter-Rahmen je Jahrzehnt ab 1980 (Quellbilder 1536×1024 mit Magenta-Bildschirm x 108–1428/y 72–912 im Projektordner `newscenter-desk/rahmen-einbaufertig/`, aufbereitet mit `scripts/newscenter-frames.py` nach `dossier/frames/<jahr>.webp`, ganz und unverzerrt), Zeitungs-Doppelseite (Presse), Ringbuch-Kalender, Einzelblatt, Pressefotos 1975 (Torjubel, Verletzung, Fans, Abpfiff, Kopfball, Stadion, Training, Auslosung, Vertrag, Vorstand, Zweikampf, Torschuss, Torwart),
170 Spielergesichter Epoche 1970 (9 Gruppen, ohne Altersstufen und ohne Trikotmasken), Rasen für den Kartenverkauf, Startbildschirm-Tribüne, Spiellogo `start/club-chronicles-logo.webp` (Startbildschirm, Logo Navy + Gold, Pascal 17.12.2026) und runder Knopf mit mittigem Ball als Favicon/Programmsymbol. Offen: neues Startbild (Prompts A–D in den Projektdateien `startscreen-glanz/hintergrund-prompts.md`), gleicher Dateiname `start-grandstand.webp`.

**Als Nächstes (in dieser Reihenfolge):**
1. **Pressefotos 1975** – alle 13 Motive vorhanden (Torjubel erscheint nur nach Siegen). Nächste Epoche: 1985, später 2000 und 2015.
2. **Gesichter Mitarbeiter** `faces/staff/1970/01..10.webp` – Trainer, Vorstand, Berater (Presse, Budget-Berater, Trainerteam).
3. **Gesichter 1980** – `mitteleuropa` 20 Personen, dazu `suedeuropa`/`osteuropa`/`balkan` je 10 (ab etwa 1985 brauchen die Spieler die Frisuren der 80er).
4. **Trophäen** `trophies/<datei>.webp` (Abschnitt 4, englische Dateinamen) – Vitrine unter Verein › Erfolge.
5. **Korn** `dossier/korn.png` – feines Druckkorn über Kopfleiste und Balken (Feinschliff).

**Entfällt mit dem Look „Akte“:** Hintergrundfotos für die Seiten (Abschnitt 1, `bg/stadion-*`, `bg/buero-*` …) und `press/zeitung-<epoche>` (ersetzt durch `dossier/newspaper.webp`). Nur noch die dunklen Bühnen (Auslosung, Gala, Halle, Textmodus, „Nächstes Spiel“) nutzen Fotos.

## Gemeinsamer Bildstil (für alle Motive)
- **Look „Akte“ (Papier, Mappen, Kalender, Zeitung):** gerade Draufsicht, helles Papier ohne Vergilbung, weiche kurze Schatten, transparenter Rand für den Schatten, **keine Schrift, keine Zahlen** (das Spiel schreibt die Inhalte hinein).
- **Pressefotos:** Zeitungsfoto der Epoche (1975 Schwarzweiß mit Filmkorn), erfundene Spieler, einfarbige Trikots ohne Wappen/Nummern/Schrift.
- **Fotos für dunkle Bühnen:** fotorealistisch, Abendlicht, leicht entsättigt, kühle Schiefer-/Nachtblautöne. Kein Sepia- oder Braunschleier.
- **Keine** echten Vereinswappen, Logos, Markennamen, Schriftzüge oder erkennbaren echten Personen. Keine Wasserzeichen.
- **Epochen:** Wo „je Epoche“ steht, gibt es vier Fassungen: 1975–84 (Betonränge, Flutlichtmasten, Holzbanden), 1985–99 (Sitzschalen, erste Dächer, Werbebanden), 2000–14 (moderne Arenen, LED-Banden), ab 2015 (Hightech-Arenen, LED-Dach).
- **Format:** WebP (Fotos) bzw. PNG mit Alpha (freigestellte Objekte). Größenangaben in Pixeln.

Priorität: **A** = sichtbar auf vielen Seiten bzw. großer Wow-Effekt, **B** = wichtiger Einzelbereich, **C** = Feinschliff.

---

## 0. Look „Akte 1975“ – Papier, Mappe, Zeitung, Kalender, Pressefotos (A, Wunsch Pascal)
Stil: helles Papier, gerade Draufsicht, keine Schrift/Logos. Einbindung über Tokens in `src/styles/31-dossier.css`
(`--akte-paper/-folder/-sheet/-grain`), Pressefotos über das Register `src/data/pressPhotos.ts`.

| Datei | Motiv | Größe | Stand |
|---|---|---|---|
| `dossier/paper.webp` | Papiertextur, nahtlos kachelbar | 1254×1254 | **vorhanden** – Seitenhintergrund, Untermenü |
| `dossier/wood/{walnut,oak,mahogany,teak,smoked-oak,cherry}.webp` | Holz-Tischplatte von oben, ruhige Maserung, ohne Fugen, gleichmäßiges Licht, nichts auf dem Tisch (Prompts: Projektordner `wood-desk/prompts-tischplatte.md`) | 1672×941 (besser 3840×2160) | **vorhanden** – Seitenhintergrund (`31-desk.css`, Auswahl Einstellungen › Anzeige; `-thumb.webp` 240×135 für die Auswahl). Wunsch: hochgerechnete 4K-Fassungen |
| `dossier/folder.webp` | Aktenmappe mit zwei Blättern (links Liste, rechts Inhalt), transparent | 1327×1185 | **vorhanden** – Newscenter (Raster in % der Bildmaße, bei neuer Fassung Maße in `31-dossier.css` anpassen) |
| `dossier/newspaper.webp` | Aufgeschlagene Zeitungs-Doppelseite, transparent, Falz bei 49,6 % | 1838×856 | **vorhanden** – Zentrale › Presse (Raster in % in `28-press.css`) |
| `dossier/sheet.webp` | Einzelblatt mit Büttenrand, transparent, Rand ≥ 60 px | 1200×1600 | **vorhanden** – Neun-Teile-Rahmen für weitere Blätter |
| `dossier/calendar.webp` | Ringbuch-Kalender (Kraftdeckel, Ringe links, Blattstapel), transparent | 1511×1041 | **vorhanden** – Zentrale › Kalender (Raster in % in `31-dossier.css`) |
| `dossier/korn.png` | feines Druck-Korn, nahtlos | 512×512 | offen – über Kopfleiste/Balken |
| `press/<epoche>/<datei>.webp` | Pressefoto (Epoche 1975 = Schwarzweiß der 70er), erfundene Spieler, keine Wappen | 1200×600 | `1975/goal-celebration`, `injury`, `fans`, `final-whistle`, `header`, `stadium`, `training`, `draw`, `contract`, `board`, `duel`, `shot`, `goalkeeper` **vorhanden** (alle 13; Dateiname je Motiv-ID in `PRESS_FILES`, data/pressPhotos.ts); weitere Fassungen je Motiv als `<datei>_01.webp` … und in `data/pressPhotos.ts` `PRESS_VARIANTS` eintragen (Abpfiff, Fans, Torschuss, Training, Verletzung und Vorstand je 10, Torwart 7, Torjubel 6, Kopfball 3 weitere vorhanden, wechseln je Nachricht; zu moderne Motive – heutiger Ball, Arena-Flutlicht, moderne Frisuren – nicht für 1975 nehmen); später je Epoche 1985/2000/2015 |

**Seit 12/2026: Fotos je Jahrzehnt** (Prompt im Projektordner `bilder/`). Ablage `images/press/<epoche>/<datei>[_NN].webp` (1200×600), `images/news/<epoche>/<kategorie>[_NN].webp` (1200×600, Bild je Absender in der Zentrale, `data/newsPhotos.ts`), `images/briefing/topics/<epoche>/<thema>[_NN].webp` (1280×720, Ersatzbild je Briefing-Thema), `images/briefing/<jahr>-<titel>.webp`. Epochen 1975, 1980, 1990, 2000, 2010, 2020. Neue Motive: coach, press-conference, youth, trophy, referee.

**Briefing „Neu im Spiel“, Karten ohne eigene Änderung (12/2026):** je Unterschied zu heute `images/briefing/diff/<titel-slug>.webp` (60 Karten „Anders als heute“ / „Vorbei: …“, Daten `data/briefings/differences.ts`) und je Epochen-Tipp `images/briefing/tips/<titel-slug>.webp` (40 Karten „Typisch für die Zeit“, `data/briefings/eraTips.ts`), 1280×720. Slug wie `briefingSlug` (`data/briefingImages.ts`). Ohne eigenes Bild zeigt die Karte ein Themenbild des Jahrzehnts. Nach dem Ablegen `node scripts/photo-index.mjs`. Prompt mit allen Motiven: Projektordner `bilder/prompt-restliche-bilder.md`.
**Ersetzt 12/2026 („Weniger KI“, Prompt `bilder/prompt-ki-bilder-ersetzen.md`):** 115 Bilder mit gleichem Dateinamen neu (Presse-Posen je Jahrzehnt, Hochglanz-/Symbolbilder, Regelverstöße, Pokale = Trophäen aus dem Spiel). Quelle 1536×1024 PNG, mittig auf 1200×600 bzw. 1280×720 zugeschnitten, WebP q 0,8.
**Restbilder eingebaut 12/2026 (`bilder/prompt-restliche-bilder.md`, 493 Bilder):** Briefing diff/tips (100), Neues Spiel (54: 10 Epochen, 3 Realismus, Charakter, 40 Länder), Trainingslager (35), Hallen (4) + Erstes Training, Fanartikel (11), Gesichter Mitarbeiter (144, `faces/staff/<epoche>/<nr>-45|65`), Sponsorenlogos (144). Quellen 1536×1024 bzw. 1024×1536/1024×1200/1024×1024 PNG, mittig auf die Slot-Größe zugeschnitten, WebP q 0,8 (Logos 0,88, Alpha). Register: photoIndex, newgameImages, campImages, indoorImages, MERCH_PHOTOS, faceImages, sponsorLogos.
Neues Foto: Datei ablegen, dann `node scripts/photo-index.mjs` (erzeugt `src/data/photoIndex.ts`) – nur Eingetragenes wird geladen.
Stand 04.12.2026: alle Jahrzehnte 1970er–2020er komplett (je 198 Presse-, 143 Nachrichten-, 88 Themenbilder), alle 180 Briefing-Ereignisse und 10 Bilder „Neu im Spiel“.

## 1. Hintergründe & Rahmen (entfällt im Look „Akte“ bis auf die Bühnen)
Die Seiten liegen jetzt auf Papier; diese Fotos werden nur noch für die dunklen Bühnen gebraucht (`bg/gala-buehne`). Die übrigen Zeilen bleiben als Archiv stehen.
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `bg/stadion-abend-{1975,1985,2000,2015}.webp` | Leeres Stadion von der Tribüne in der Dämmerung, Flutlicht an, Spielfeld unscharf | 2560×1440 | Hintergrund aller Seiten (`.app-shell::before`), je Epoche |
| `bg/stadion-*.webp`, `bg/buero-*.webp` (Look „Ruhig Flutlicht“) | **Werden klar gezeigt** (Wunsch Pascal): kaum Schleier, nur oben hinter der Kopfleiste und unten am Footer ein Verlauf; Boxen als Glas darüber. Deshalb: ruhige Bildmitte ohne harte Lichtpunkte/Schriften, Hauptmotiv eher am Rand (die Mitte liegt hinter den Boxen), mittlere Helligkeit (kein grelles Weiß/Himmel über großen Flächen), Farben natürlich – der Look entsättigt selbst (`--photo-filter`). Einbindung über das Token `--photo-url` / `--photo-url-zentrale` (`00-base.css`, überschreibbar in `styles/30-theme.css`) | 2560×1440 (mind. 1920×1080), WebP ~85 | Hintergrund aller Seiten (`.app-shell::before`) bzw. Zentrale (`.shell-zentrale::before`) |
| `bg/kabine-{1975,2000}.webp` | Umkleidekabine: Holzbank/Haken (1975) bzw. moderne Spinde (2000) | 2560×1440 | Kader › Kabine, Spielergespräch |
| `bg/buero-{1975,1995,2015}.webp` | Managerbüro, Schreibtisch mit Telefon/Akten (1975), Faxgerät/PC (1995), Bildschirme (2015) | 2560×1440 | Zentrale, Saisonbudget, Vorstand |
| `bg/trainingsplatz-{1975,2015}.webp` | Trainingsplatz mit Hütchen, Toren, Nebel am Morgen | 2560×1440 | Training, Erstes Training |
| `bg/pressesaal.webp` | Pressekonferenz-Raum, Mikrofone, leere Stuhlreihen | 2560×1440 | Presse, Pressekonferenzen |
| `bg/gala-buehne.webp` | Festliche Bühne mit Scheinwerfern und Lichtpunkt-Raster, dunkelblau | 2560×1440 | Auslosung, Kristallstern, Saisonehrung |

## 2. Spielergesichter (A – größter Einzelhebel)
**Stand (02.12.2026):** 1815 Bilder – Epoche `1970` 310, `1980` 305, `1990` 300, `2000` 300, `2010` 300, `2020` 300, alle ohne Altersstufe und ohne Maske; es fehlt `staff`. Seit dem Look „Akte“ werden die Köpfe senkrecht mittig gezeigt – Bildvorgaben bleiben gleich.

**Epoche 1990 (2026-11-19):** 300 Bilder aus 30 Paketen (242 und 297 nachgeliefert, auf den Ausschnitt der übrigen eingepasst), nach Aussehen einsortiert – gemischte Herkunft (z. B. „französisch-senegalesisch“) liegt bei `westafrika`/`nordafrika`. Prompt für die 2000er: `docs/images/faces-2000-prompt.md`, für die 2020er: `docs/images/faces-2020-prompt.md`.

**Epoche 2010 (2026-11-28):** 300 Bilder in zwei Lieferungen (001–150, 151–300) nach dem Paketplan in `docs/images/faces-2010-prompt.md` – mitteleuropa 60, osteuropa 50, suedeuropa 40, balkan 40, westafrika 40, nordeuropa 30, tuerkei/nordafrika/lateinamerika/ostasien je 10. Nummern lückenlos, jede in der Gruppe laut Plan; alle 1024 × 1200 mit Alpha, nur Kopf und Hals, Ausschnitt einheitlich (Haaransatz ≈ 4 %, Halsende ≈ 89 %, wie 1990/2000) – nichts eingepasst. Einzige Nacharbeit: Nr. 297 hatte einen kaum sichtbaren grauen Schleier im Hintergrund (Alpha ≤ 24), vor dem Einlesen entfernt. Gesichtet: alle passen zu ihrem Ordner, nichts umsortiert (gemischte Herkunft wie bei den 2000ern unter `westafrika`/`nordafrika`). Gruppen unter 40 Bildern (nordeuropa, tuerkei, nordafrika, lateinamerika, ostasien) mischen weiter zur Hälfte Gesichter der 2000er bei (`THIN_POOL`). Größe: `images/faces` +9,9 MB (46,9 → 56,7 MB), `images/faces-sm` +1,8 MB (8,0 → 9,8 MB).

**Epoche 2020 (2026-12-02):** 300 Bilder in drei ZIPs (001–100, 101–200, 201–300) nach dem Paketplan in `docs/images/faces-2020-prompt.md` – Nummern lückenlos, jede in der Gruppe laut Plan; alle 1024 × 1200 mit Alpha, nur Kopf und Hals, Ausschnitt einheitlich (Haaransatz ≈ 4 %, Halsende ≈ 89 %) – nichts eingepasst, keine doppelten Dateien. Gesichtet: nach Aussehen umsortiert `mitteleuropa/2020/46` (flämisch) und `lateinamerika/2020/286` (uruguayisch) → `westafrika`. Ergebnis: mitteleuropa 69, osteuropa 50, westafrika 52, suedeuropa 40, balkan 30, nordeuropa 20, tuerkei/nordafrika/ostasien je 10, lateinamerika 9. Gruppen unter 40 Bildern mischen weiter zur Hälfte Gesichter der 2010er bei (`THIN_POOL`). Größe: `images/faces` +12 MB, `images/faces-sm` +1,8 MB.

**Ethnie gesichtet (2026-11-18):** Alle 615 Bilder angesehen. Die Ordner passen zum Aussehen; einzige Ausnahme `suedeuropa/1980/159` (gemischte Herkunft, wirkt südamerikanisch) liegt jetzt unter `lateinamerika/1980/159` (Ordner `latin-america/1980/159`). Neue Bilder: nach dem Ablegen `node scripts/faces-register.mjs` – es listet nicht gesichtete Bilder; Übersichtsbilder `python3 scripts/faces-sheet.py`, Liste `docs/images/faces-reviewed.txt`. Am dringendsten fehlen mit wachsender Vielfalt ab den 90ern: `westafrika`, `nordafrika`, `tuerkei`, `lateinamerika` sowie alle Gruppen ab Epoche `1990`.

Technik steht (Register `src/data/faceImages.ts`, Zuordnung `src/components/faces/faceLookup.ts`, Anzeige `src/components/PlayerAvatar.tsx`).
Jedes Bild, das du ablegst, erscheint sofort an **allen** Stellen mit Gesicht: Spielerprofil, Presse,
Newscenter, Textmodus (Wechsel-Bildschirm), Bewertungsrunde, Erstes Training, Spielergespräch,
Ehrungen/Gala, Transferverhandlung, Fanartikel – Trainer/Berater/Manager über `faces/staff/`.
Fehlt ein Bild, zeichnet das Spiel das Gesicht wie bisher (Hautton passend zur Herkunft).

### Ordner und Dateinamen
`images/faces/<ordner>/<epoche>/<nr>-<alter>.webp`

| Teil | Werte | Bedeutung |
|---|---|---|
| `ordner` | `central-europe`, `northern-europe`, `southern-europe`, `eastern-europe`, `balkans`, `turkey`, `west-africa`, `latin-america`, `east-asia`, `north-africa`, `staff` | Aussehen nach Herkunft (Tabelle unten); `staff` = Trainer, Berater, Funktionäre, Manager. Ordnernamen englisch; im Spiel (Spielstand, Datensatz, Register `faceImages.ts`, `faces-reviewed.txt`) heißt die Gruppe weiter nach ihrer ID (`mitteleuropa` …) – Zuordnung ID → Ordner in `src/data/faceDirs.json`. |
| `epoche` | `1970`, `1980`, `1990`, `2000`, `2010`, `2020` | Spieler: Jahrzehnt, in dem er etwa 25 ist (Frisur/Bart seiner aktiven Zeit – bleibt ein Spielerleben lang gleich). Mitarbeiter: laufendes Spieljahrzehnt (Kleidung der Zeit). Fehlt eine Epoche, nimmt das Spiel die nächstgelegene vorhandene derselben Gruppe. |
| `nr` | `01`, `02`, … | eine Person. Gleiche Nummer = gleiche Person in verschiedenen Altersstufen. |
| `alter` | Spieler `18`, `25`, `32`, `38` · Mitarbeiter `35`, `45`, `55`, `65` (optional) | Das Spiel zeigt die Stufe, die dem aktuellen Alter am nächsten liegt – so altert ein Spieler. Ohne Altersangabe (`<nr>.webp`) passt das Bild zu jedem Alter. |
| Maske (optional) | `<nr>-<alter>-mask.webp` | Trikotfläche weiß/deckend, Rest transparent – damit färbt das Spiel das Trikot in der Vereinsfarbe. Ohne Maske bleibt das Trikot grau. |

Beispiele: `faces/central-europe/1970/01-25.webp`, `faces/central-europe/1970/01-32.webp` (dieselbe Person sieben Jahre älter), `faces/central-europe/1970/01-25-mask.webp`, `faces/staff/1990/04-55.webp`.

### Herkunft → Gruppe (aus `src/data/origins.ts`)
| Gruppe (ID) | Ordner | Herkünfte im Spiel |
|---|---|---|
| `mitteleuropa` | `central-europe` | deutsch (West, Ost/DDR, „modern“), Österreich, Schweiz, Niederlande, Belgien, Frankreich, England, Schottland, USA |
| `nordeuropa` | `northern-europe` | Dänemark, Schweden, Norwegen |
| `suedeuropa` | `southern-europe` | Italien, Spanien, Portugal, Griechenland, Deutsche mit italienischen Wurzeln |
| `osteuropa` | `eastern-europe` | Polen, Tschechoslowakei/Tschechien, Ungarn, Sowjetunion/Russland, Deutsche mit polnischen Wurzeln |
| `balkan` | `balkans` | Jugoslawien, Kroatien, Serbien, Deutsche mit jugoslawischen Wurzeln |
| `tuerkei` | `turkey` | Türkei, Deutsch-Türken |
| `westafrika` | `west-africa` | Ghana, Nigeria, Kamerun, Deutsche/Franzosen mit afrikanischen Wurzeln |
| `lateinamerika` | `latin-america` | Brasilien, Argentinien |
| `ostasien` | `east-asia` | Japan, Korea |
| `nordafrika` | `north-africa` | Marokko |

### Bildvorgaben
- **Format:** WebP mit Alpha-Kanal (transparenter Hintergrund), **512 × 600 px**, Qualität ~80, Ziel < 150 KB.
- **Ausschnitt:** nur Kopf und Hals, freigestellt – kein Trikot, keine Schultern. Haaransatz oben bei ca. 4 % der Höhe, Halsende (weicher, leicht gebogener Schnitt) bei ca. 89 %, Kopf mittig und ca. 75–80 % der Breite (so sind alle vorhandenen Bilder).
- **Blick:** frontal bis leicht schräg (max. 15°), Blick in die Kamera, neutraler bis leicht freundlicher Ausdruck; gleichmäßiges, weiches Licht von vorne, kein Bernstein-Schein, keine harten Schatten.
- **Hintergrund:** transparent (das Spiel legt den dunklen Porträt-Hintergrund darunter).
- **Kleidung:** keine – das Spiel zeigt nur den freigestellten Kopf. (Die frühere Idee mit grauem Trikot und Maske wird nicht genutzt.)
- **Epochenlook:** 1970er lange Haare/Koteletten/Schnauzer, 1980er Vokuhila/Locken/Schnauzer, 1990er Seitenscheitel/Undercut/Spitzbart, 2000er kurz/gegelt/Irokese, 2010er Fade/Dutt/Vollbart, 2020er Fade/Locken/gepflegter Bart. Alterungsstufen: 18 jugendlich, 25 Höhepunkt, 32 erste Falten, 38 grau meliert.
- **Keine echten Personen** (keine Ähnlichkeit mit realen Spielern), keine Wasserzeichen.

### Umfang (Vorschlag in Stufen)
1. **Start (spürbar sofort):** `mitteleuropa` 1970 + 1980 je 20 Personen, nur Stufe `25` → 40 Bilder. Deckt die ersten 15 Spieljahre fast vollständig ab.
2. **Ausbau:** dieselben Personen zusätzlich in `18`, `32`, `38`; `mitteleuropa` 1990–2020; `balkan`, `nordeuropa`, `tuerkei`, `westafrika` je Epoche 10–20 Personen.
3. **Voll:** je Gruppe × Epoche ca. 40 Personen, alle Altersstufen; `staff` je Epoche 20 Personen in `45`/`55`.
Je mehr Personen eine Gruppe hat, desto seltener sehen zwei Spieler gleich aus (Zuordnung = fester Hash der Spieler-ID).

### So schaltest du Bilder frei (Schritt für Schritt)
1. Bilder nach den Vorgaben oben erzeugen und als `.webp` speichern (z. B. mit squoosh.app: „WebP“, Qualität 80, Alpha an).
2. In den passenden Ordner legen, z. B. `images/faces/central-europe/1970/01-25.webp` (Ordner bei Bedarf anlegen).
3. Optional die Trikotmaske daneben legen: `01-25-mask.webp` (Trikot weiß, alles andere transparent).
4. Im Projektordner ausführen: `node scripts/faces-register.mjs` – das Skript prüft alle Dateinamen, zeigt eine Übersicht Gruppe × Epoche und schreibt das Register `src/data/faceImages.ts` neu; danach erzeugt es die Miniaturen für Listen (`images/faces-sm/`, 128 × 150, nur geänderte Bilder, `node scripts/face-thumbs.mjs`) – beide Ordner einchecken. Hinweise (falscher Name, PNG statt WebP, zu groß, Maske ohne Bild) stehen darunter. Nur prüfen: `node scripts/faces-register.mjs --check`.
5. `npm run build` (bzw. `npm run dev`) und ein Spiel laden – die Gesichter erscheinen überall. Kontrolle mit Screenshots: `node tests/faces-shots.mjs test-output/faces` (Profil, Presse, Budget-Berater, Textmodus; meldet fehlende Dateien und Größensprünge).
6. Bilder **und** `src/data/faceImages.ts` committen. Hinweis: Kommen neue Personen in eine Gruppe, verteilen sich die Spieler dieser Gruppe neu auf die Bilder (die Namen bleiben natürlich gleich).

## 3. Stadien & Vereinsumfeld (A)
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `stadium/luftbild-{1975,1990,2005,2020}.webp` | Stadion-Luftbild schräg von oben, Umfeld mit Parkplatz, Bäumen | 1920×1080 | Stadionseite, Kartenverkauf, Namensrechte |
| `stadium/tribuene-<art>.webp` | Stehplatz-Kurve, Sitzplatz-Gerade, Haupttribüne mit Logen, Gästeblock | 1200×800 | Kartenverkauf, Tribünen-Popover |
| `stadium-planner/<gruppe>-<wahl>.webp` | Planer-Kacheln (Wahl Pascal 15.12.2026, „große Fotokarten“): seit 17.12.2026 aus dem 3D-Modell gerendert (`node tests/planner-previews.mjs`), je Satz gleiches Stadion + feste Kamera, hellgrauer Grund, ohne Text. `seat-{steh,bank,schale,komfort,business}`, `space-{tight,normal,wide}`, `roof-{none,partial,full}`, `vip-{none,mid,all}`, `corner-{open,low,full}`, `goal-{0,1,2}`, `style-<A–E>-<1975|1988|2003>`, `style-<A–H>-<2022|2030>` (ganzes Stadion im Stil), Ausstattung `board-{none,none-wall,hand,elektro,video,led,ring,cube,modcube,halo}`, `ads-{holz,druck,prisma,led}`, `track-{0,1}` **vorhanden**; Ersatz = Linienzeichnung in `PlanArt.tsx` | 400×300 | Verein › Stadion › Planer |
| `grounds/<gebäude>.webp` | Fanshop, Imbissbude, Parkhaus, Trainingszentrum, Jugendinternat, Geschäftsstelle | 800×600, Alpha | Vereinsgelände-Bauliste |
| `stadium3d/surfaces/grass-{color,normal}.jpg` | Rasen-Fototextur „Grass 005“ (ambientCG, CC0), vorhanden 14.12.2026 | 1024×1024 | 3D-Stadion, Spielfeld (`stadium3d/turf.ts`) |

## 4. Wettbewerbe, Auslosung, Ehrungen (B)
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `trophies/{league-champions-plate,gdr-champions-cup,division-winners-plate,national-cup,continental-champions-cup,cup-winners-cup,continental-league-cup,europe-trophy,world-club-cup,indoor-cup,youth-cup,youth-champions-cup,promotion-plaque}.webp` (Zuordnung Form → Datei in `src/data/trophyImages.ts`) | Trophäe frontal, mittig, Licht von links oben, dunkler Schiefersockel, ohne Schrift | 1000×1100, Alpha | Verein › Erfolge, Saisonehrung, Gala |
| `trophies/player-of-the-year.webp` | Goldene Kugel-Trophäe auf schwarzem Sockel | 1000×1100, Alpha | Gala Kristallstern |
| `trophies3d/<form>.glb` (+ `stern.glb`) | 3D-Modell der Trophäe, aus dem Foto oben per Tripo3D Bild-zu-3D, Aufbereitung `scripts/trophy3d-import.mjs` | ≈ 60 000 Dreiecke, ≤ 3 MB | Vitrine, Museum, Gala (freischalten in `src/data/trophyModels.ts`) |
| `draw/lostopf.webp` | Glaskugeln/Lostopf auf Bühne | 1200×900, Alpha | Auslosung |
| `draw/desk-bg.webp` (Wunsch Pascal 12.12.2026, **offen**) | Tisch im Sitzungssaal des Verbands von oben: dunkles Holz, nur am Rand Lostopf aus Glas mit Kugeln, Pokalsockel, Papierstapel, Füller, Namenskärtchen ohne Schrift; Mitte frei (dort liegt die Ziehungstafel), ruhig, leicht unscharf, keine Logos/Schrift | 3840×2160 | Hintergrund der Auslosung. Einbau: in `31-dossier.css` `--draw-desk-bg: url('assets/draw/desk-bg.webp')`; Ersatz bis dahin = Holz der Tischplatte |
| `awards/podest.webp` | Podest mit Spotlights | 1600×900 | Saisonehrung |

## 5. Spieltag & Textmodus (B)
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `match/stadion-innen-<epoche>-{tag,nacht,regen,schnee}.webp` | Blick vom Spielfeldrand auf volle Tribüne | 1920×600 | Kopf des Textmodus und von „Nächstes Spiel“ |
| `prematch/cities/<slug>.webp` | Stadtansicht (Skyline, blaue Stunde) je Vereinsstadt der 1./2. Liga der acht großen Länder + DDR-Oberliga | 1536×1024 | „Nächstes Spiel“ › Über die Stadt (Teil 1: 654, Teil 2: 3.097, 11.12.2026, Aufträge `bilder/stadtbilder-teil-2/` im Projektordner; Teil 1 `scripts/prematch-photo-prompts.mjs`) |
| `prematch/regions/<region>-NN.webp` | je Region zehn allgemeine Stadtmotive (15 Regionen, `data/prematchImages.ts` `PHOTO_REGIONS`) | 1536×1024 | „Über die Stadt“ für alle übrigen Städte |
| `prematch/stadium/<epoche>-<typ>.webp` | leeres Stadion bei Flutlicht, Blick vom Mittelkreis, Typen small/track/football/arena, Epochen 1975–2025 | 1536×1024 | Bühne von „Nächstes Spiel“ und Kopf des Spielberichts (15 vorhanden) |
| `prematch/maps/<code>.webp` | Landeskarte im Reliefstil aus berechneter Vorlage | 1024×1536 / 1536×1024 / 1024² | Karte „Anreise“ (alle 214 vorhanden, 12/2026, Einbau `scripts/country-map-import.py`; Vorlagen `scripts/prematch-map-templates.mjs`) |
| `prematch/backdrop.webp` | unscharfes Flutlicht-Stadion | 1536×1024 | Hintergrund von „Nächstes Spiel“ |
| `weather/{sonne,wolken,regen,schnee,nebel,wind}.webp` | Wetterstimmung über einem Stadiondach | 600×400 | Wettervorhersage |

## 6. Training & Trainingslager (B)
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `training/einheit-<baustein>.webp` | Illustrationsfotos je Trainingsbaustein (Sprint, Torschuss, Kopfball, Taktiktafel, Kraftraum, Regeneration …) | 400×400 | Kacheln im Wochenplan |
| `camp/<ziel>.webp` | Ortsfoto je Trainingslager-Ziel (35 Ziele, Motive in `docs/images/camp.md`), ohne Personen, kühl | 1280×800 | Trainingslager-Planer (großes Ortsbild, „aufgeklebt“; freischalten in `src/data/campImages.ts`) |
| `camp/karte-papier.webp` | Papierstruktur/Polaroid-Rahmen mit Klebestreifen | 800×800, Alpha | Aufgeklebte Karten im Planer |

## 7. Finanzen, Sponsoring, Fanartikel (B)
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `kits/<schnitt>_{shade,mask,mask2}.webp` | **Vorhanden** (Trikot-Studio, Schnitte crew/vneck/polo): Licht/Falten in Graustufen + Masken Kragen/Bündchen/Ärmel/Umriss bzw. Innenseite | 1024×1024 | Alle Trikots im Spiel (components/kit, Quelle `tools/trikotstudio/vorlagen`); neue Schnitte: im Godot-Studio anlegen, dann `KIT_CUTS`/`CUT_GEOMETRY` in `src/data/kitStudio.ts` |
| `sponsor/trikot-<epoche>.webp` | Entfällt – das Sponsoring-Trikot ist das Studio-Trikot des Vereins (`kits/`) | – | – |
| `sponsor/bande-<epoche>.webp` | Bandenausschnitt (Holz 1975, Kunststoff 1990, LED 2010) | 1600×300 | Bandenwerbung |
| `merch/<artikel>.webp` | Schal, Mütze, Wimpel, Trikot, Aufnäher, Becher, Ball, VHS/DVD, Spielkonsole-Spiel | 600×600, Alpha | Fanartikel-Sortiment |
| `finance/berater.webp` | Finanzberater am Schreibtisch mit Akten | 800×1000 | Saisonbudget |

## 8. Menü, Neues Spiel, Saisonwechsel (C)
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `newgame/schritt-<n>.webp` | **entfällt** – ersetzt durch die Bild-Slots des neuen Spielstarts (Abschnitt „Neuer Spielstart“ unten) | – | – |
| `intro/saison-<jahr>.webp` | Zeitgeist-Collage je Jahrzehnt (Fernseher, Zeitung, Fankultur) | 1920×1080 | Saison-Auftakt-Animation |
| `press/zeitung-<epoche>.webp` | **entfällt** – ersetzt durch `dossier/newspaper.webp` (später ggf. Fassungen je Epoche im selben Format 1838×856) | – | Presse |

---

## Spielplan – Fanbild (Aufstellung › Spielplan, Wunsch Pascal)
Schmales Foto links in der Leiste „Nächstes Pflichtspiel“. Seit 12.12.2026 die Pressefotos „fans“ der laufenden Epoche (`press/<epoche>/fans*.webp`, 1975 … 2020, die 2020er gelten bis 2034) über `pickPhoto` in `src/data/fixtureImages.ts`; bis 1979 schwarz-weiß, danach farbig mit leichtem Vereinsfarben-Schleier. Kein eigener Bildplatz mehr nötig.

Grundprompt (gleich für alle Jahrzehnte, nur den Jahrzehnt-Teil tauschen):
> Black-and-white documentary press photograph, wide horizontal crop 8:3, a packed standing terrace behind the goal seen from slightly below, dense crowd of football supporters filling the whole frame, many faces partly in shadow, raised arms, scarves held up and flags on poles, grain and soft contrast like a period newspaper photo, overcast light, no readable text, no logos, no club crests, no recognizable real people, no color at all (pure monochrome, neutral grey tones), the left two thirds busy and detailed, the right third calmer and slightly darker so it can fade out. [JAHRZEHNT]

Jahrzehnt-Teile:
- 1970: `1970s West German football terrace: men in parkas, flat caps and long hair, knitted bobble hats, home-made wooden-pole flags, rattles, crush barriers, cigarette smoke, film grain of 35 mm Tri-X.`
- 1980: `1980s terrace: denim jackets with sew-on patches, mullets, large swinging flags, a few flares and smoke, fences in front of the terrace, harsh flash-lit look, heavier grain.`
- 1990: `1990s terrace: bomber jackets, baseball caps, long satin scarves held above heads, big banner sections (blank), first all-seater rows at the edge, early ultras with drums.`
- 2000: `2000s ultras curve: coordinated scarf display, capo on a small platform with megaphone, large blank choreography banners, hooded tops, more younger fans, cleaner digital-camera look but still grainy black-and-white.`
- 2010: `2010s ultras: matching hooded jackets, huge tifo flags being raised, pyrotechnic flares glowing white, smartphone screens held up, safe-standing rail seats.`
- 2020: `2020s modern stadium: rail-seating safe standing, banners and flags, many phones filming, LED light glow on faces, sharp modern detail rendered in black-and-white.`
- 2030: `near-future 2030s stadium: sleek rail seating, dense crowd with scarves and flags, light bands of LED along the stand, phones and small cameras, subtle futuristic architecture, still pure black-and-white.`

## Offene Bildwünsche aus laufenden Umbauten

### Seitenhintergründe je Bereich und Jahrzehnt (heller Look Saphir-Lack, 17.12.2026) – erledigt
70 Fotos von Gemini, `images/backdrops/<1970|1980|1990|2000|2010|2020|2030>/<bereich>.webp`, 1456×819, WebP q80. Bereiche: zentrale (Managerbüro mit Blick ins Stadion), aufstellung (Taktikraum), kader (Kabine), training (Trainingsplatz bei Flutlicht), jugend (Jugendplatz/Nachwuchszentrum), transfers (Presseraum), finanzen (Vorstandszimmer), verein (Stadion außen, blaue Stunde), statistiken (Stadion innen bei Flutlicht), privat (Wohnzimmer). Immer Abend/blaue Stunde, Navy-Töne, keine Schrift, keine Logos, Stil des Jahrzehnts. Gezeichneter Ersatz: fehlt ein Bild, bleibt `--desk-base` (Navy) mit Vignette. Logik `ui/backdrop.ts`.
Werden beim Zusammenführen der Stränge ergänzt (Erstes Training, Trainingslager, Sponsoring, Training, Fanartikel, Kartenverkauf).

| Bereich | Datei | Motiv | Größe | Einsatz |
|---|---|---|---|---|
| Gesichter (Start) | `faces/central-europe/{1970,1980}/{01..20}-25.webp` (+ `-mask.webp`) | 40 Spielerporträts nach Abschnitt 2 – deckt die ersten 15 Spieljahre ab; danach Altersstufen 18/32/38 und weitere Gruppen | 512×600, Alpha | überall mit Gesicht (Ersatz: gezeichnetes Gesicht) |
| Gesichter Mitarbeiter | `faces/staff/{1970,1990,2010}/{01..10}-55.webp` | Trainer/Berater/Funktionäre in Anzug oder Trainingsjacke der Zeit | 512×600, Alpha | Budget-Berater, Presse (Trainer), Manager im Assistenten |
| Managerbilder (Profilbild) | `faces/manager/<jahrzehnt>/<nr>.webp`, Männer 01–20, Frauen 21–40 (Galerie-Reihenfolge = Nummer), Jahrzehnte 1970–2020, 2020 als `<nr>-45/55/65/75` = 360 Bilder | Dieselbe Person je Jahrzehnt mit eigener Frisur der Zeit, immer etwa 45; ab 2030 nur Alterung (Altersstufen); Prompt im Projektordner `manager-faces/neu-40/prompt-managerbilder-40.md` | 1024×1200 → WebP 512×600, Alpha | Spielstart › Charakter (Galerie), Anpfiff; Einlesen `node scripts/faces-register.mjs` (Ersatz: Mitarbeitergesichter) |
| Erstes Training je Epoche | `promises/first-training-<1980…2020>.webp` | **vorhanden** (13.12.2026), wie die Zeile darunter, je Epoche (Register `data/firstTrainingImages.ts`) | 1200×340 | Kopf des Versprechen-Popups |
| Erstes Training | `promises/first-training.webp` | Trainingsauftakt: Spieler im Halbkreis um den Trainer auf dem Trainingsplatz, Hütchen, Zaun; entsättigt, kühl abgedunkelt, Querformat | 1200×340 | Kopf des Versprechen-Popups (Ersatz: gezeichneter Trainingsplatz) |
| Auslosung | `draw/gala-buehne.webp` | Gala-Bühne mit Scheinwerfern und Lichtwänden, entsättigt, kühl | 1920×1080 | hinter der Auslosungs-Show (Ersatz: gezeichnete Bühne) |
| Karriere | `career/manager-buero.webp` (optional) | Manager-Büro der Epoche (Schreibtisch, Vereinswimpel, Telefon), entsättigt, kühl abgedunkelt; derzeit nicht eingebunden – die Seite kommt ohne Bild aus | 1200×340 | denkbarer Kopf von Zentrale › Karriere |
| Fanartikel | `merch/{schal,wimpel,magazin,poster,ball,musik,trikot,bekleidung,accessoires,video}.webp` | Freisteller auf dunklem Schiefer, 70er/80er-Look, ohne Logos | 384×384 | Sortiment (Ersatz: Icon) |
| Fanartikel | `merch/lager.webp` | Lagerraum hinter dem Fanshop, Regale, Kartons, kühl | 480×480 | Box „Lager“ |
| Fanartikel je Epoche | `merch/<artikel>-<1990\|2000\|2010\|2020>.webp` | **14 vorhanden** (13.12.2026: musik 1990–2020, video 2000, trikot 1990–2020, bekleidung 2000/2020, accessoires 2010, magazin 2020, lager 2010). Fassung ab dieser Epoche, eintragen in `MERCH_PHOTOS` (`views/finance/merch/parts.tsx`) | 384×384 | Fanartikel, Bilanz (Ersatz: Grundbild); Prompts `bilder/prompt-epochengerechte-bilder.md` |
| Kartenverkauf | `tickets/grass.jpg` | Rasen von oben mit Mähstreifen, kühl, entsättigt | 1200×750 | **vorhanden** – Draufsicht der Tribünen |
| Erfolge | `trophies/<form>.webp` | 12 Formen, siehe Abschnitt 4 | 1000×1100 | Vitrine (freischalten in `src/data/trophyImages.ts`) |
| Kalender › Sommertournee | `trips/tour-{provinz,nachbarland,skandinavien,kuestenturnier,amerika70,fernost,usa,asien,golf}.webp` | je Reise ein Foto der Zeit: Mannschaftsbus am Dorfsportplatz, Turnier im Nachbarland, Fjord/Fähre, Küstenstadion mit Pokal, Profi-Stadion in Nordamerika (70er), Ankunft am Flughafen in Fernost, Football-Stadion USA, Fanfest in Asien, Arena am Golf; entsättigt, kühl, ohne Logos | 1200×680 | Kachel + Popup + Ergebnisfenster (derzeit Ersatz: Trainingslager-/Stadionfotos `assets/camp/*`, `data/clubTrips.ts` `photo`) |
| Kalender › Weihnachtsfeier | `trips/xmas-{1975,1990,2005}.webp` + `trips/xmas-fans.webp` | Weihnachtsfeier der Mannschaft je Epoche (Vereinsheim mit Tannenbaum, Restaurant, Eventlocation) und Weihnachtssingen mit Fans im Stadion (Kerzen auf den Rängen); entsättigt, kühl | 1200×680 | Kachel + Popup + Ergebnisfenster (derzeit Ersatz: Pressefotos „Fans“/Newscenter, `game/clubTrips.ts` `xmasPhoto`) |
| Saisonbudget | `budget/berater-<jahrzehnt>.webp` | Porträt des Finanzberaters/Schatzmeisters je Jahrzehnt (Anzug, Akten) | 160×184 (Quelle 640×736) | Budget-Fenster und Finanzen › Budget (Ersatz: gezeichnetes Gesicht) |
| Training | `training/einheit-<baustein-id>.webp` (21 Bausteine, IDs aus `engine/weeklyTraining.ts`) | Piktogramm/Silhouette der Übung (Läufer, Hantel, Kopfball …), einfarbig hell auf transparent, ohne Text | 96×96 (Quelle 384×384), Alpha | Felder im Wochenraster und Bausteinliste (derzeit bewusst ohne Bild, nur Text) |
| Karriere | `career/vorstellung-<jahrzehnt>.webp` | Vorstellung des neuen Trainers: Pressekonferenz mit Vereinsschal, Mikrofone, Blitzlicht; je Jahrzehnt (70er–20er), entsättigt, kühl, ohne Logos | 640×360 | Zentrale › Karriere, Kopf der Box „Jobangebote“ nach einem Wechsel (Ersatz: Wappen; Slot noch nicht verdrahtet) |
| Training | `training/spieltag-<epoche>.webp` | Matchball/Stollenschuh-Stillleben je Epoche (70er Leder, 90er, heute), kühl | 160×320 | Spieltag-Säule im Wochenraster (Ersatz: Wappen auf Dunkelblau) |
| Neues Spiel / Ligensystem | `leagues/<liga-id>.webp` | Neutrales Liga-Emblem je Spielklasse (Schild/Wimpel, ohne echte Logos/Schrift), Stufe über Farbe/Metall | 64×64 (Quelle 256×256), Alpha | Ligensystem-Pyramide im Assistenten und Wettbewerbe › Ligensystem (Ersatz: Flagge + Stufenzahl) |
| Kalender | `calendar/teambuilding-<epoche>.webp` (70er, 80er, 90er, 2000er, 2010er) | Teamabend der Epoche: Kegelbahn oder Vereinsheim mit langer Tafel (70er/80er), Kartbahn/Bowling (90er/2000er), Escape-Room-Flur oder Outdoor-Parcours (heute); ohne erkennbare Gesichter/Logos, entsättigt, kühl | 640×400 | Kachel, Popup und Ergebnisfenster „Teambuilding“ auf Zentrale › Kalender (derzeit Landschaftsbild `camp/schwarzwald`; Slot `planPhoto` in `src/game/calendarPlans.ts`) |
| Kalender | `calendar/friendly-<epoche>.webp` | Testspiel auf einem kleinen Platz, Zuschauer am Geländer, Flutlicht am Abend | entsättigt, kühl, ohne erkennbare Gesichter/Logos | 640×400 | Kachel/Popup „Freundschaftsspiel“ (derzeit kleines Stadion der Epoche, `planPhoto`) |
| Kalender | `calendar/benefit-<epoche>.webp` | Benefizspiel: Spendenscheck-Übergabe am Mittelkreis oder Sammelbüchsen vor der Tribüne | entsättigt, kühl, ohne erkennbare Gesichter/Logos | 640×400 | Kachel/Popup „Benefizspiel“ (derzeit Pressefoto Stadion) |
| Kalender | `calendar/farewell-<epoche>.webp` | Abschiedsspiel: Spieler auf den Schultern der Mitspieler, Blumen, volle Ränge | entsättigt, kühl, ohne erkennbare Gesichter/Logos | 640×400 | Kachel/Popup „Abschiedsspiel“ (derzeit Pressefoto Pokal) |
| Kalender | `calendar/youthday-<epoche>.webp` | Sichtungstag: viele Kinder in bunten Leibchen auf dem Nebenplatz, Trainer mit Klemmbrett | entsättigt, kühl, ohne erkennbare Gesichter/Logos | 640×400 | Kachel/Popup „Jugendsichtungstag“ (derzeit Pressefoto Nachwuchs) |
| Kalender | `calendar/sponsorday-<epoche>.webp` | Sponsorenempfang im VIP-Raum oder Golfplatz mit Spielern im Vereinsanzug | entsättigt, kühl, ohne erkennbare Gesichter/Logos | 640×400 | Kachel/Popup „Sponsorentermin“ (derzeit Pressefoto Marketing) |
| Kalender | `calendar/fanvisit-<epoche>.webp` | Spieler im Vereinslokal eines Fanclubs, Schals an der Wand, Autogrammkarten auf dem Tisch | entsättigt, kühl, ohne erkennbare Gesichter/Logos | 640×400 | Kachel/Popup/Ergebnis „Fanclubbesuche“ (derzeit Pressefoto Fan-Arbeit) |
| Trainingslager | `camp/<ziel>.webp` | Ortsbild je Ziel (35 Ziele), Landschaft ohne Personen, kühl – Motive je Ziel in `docs/images/camp.md` | 1280×800 | Planer › Trainingsprogramm, großes Ortsbild (Ersatz: gezeichnete Landschaft je Typ; freischalten in `src/data/campImages.ts`) |
| Hallenturnier | `indoor/hall-{70er,80er,90er,2000er}.webp` | Halleninneres je Epoche: Tribünen rundum, Rundumbande mit neutralen Werbeflächen, Hallenlicht unter dem Stahldach; 70er/80er heller Kunststoffboden, ab 90er Kunstrasen-Teppich und Videowürfel; ohne erkennbare Personen/Logos, entsättigt, kühl abgedunkelt | 1920×1080 | Hintergrund der Hallen-Show, Bühne „Nächstes Spiel“ und Siegerehrung (Ersatz: gezeichnete Halle `screens/indoor/IndoorHall.tsx`; freischalten in `src/data/indoorImages.ts`) |
| Sponsoring | `sponsor/logos/<slug>.webp` (Slug des Firmennamens, z. B. `kesselberg-braeu.webp`) | Logo je erfundener Sponsorfirma – alle 134 Firmen + 8 Altpartner mit Branche, Land, Zeitraum, Stil und Dateiname in **`docs/images/sponsorlogos.md`**; Stil je Jahrzehnt: 70er Schriftzug/Wappen, 80er kantig, 90er Verlauf/kursiv, ab 2000 flach/modern; keine Ähnlichkeit zu echten Marken | 600×300, transparent (WebP/PNG mit Alpha), auf hellem und dunklem Grund lesbar | Trikot, Banden, Pyramide, Karteikarte, Angebotslisten (Ersatz: gezeichnetes Logo `sponsor/SponsorLogo.tsx`; freischalten in `src/data/sponsorLogos.ts`) |
| Verhandlungstisch | `contract/tisch-<jahrzehnt>.webp` (70er–20er) | Verhandlungstisch von oben bzw. schräg: Vertragsmappe, Füller, Kaffeetassen, je Jahrzehnt passendes Beiwerk (70er Aschenbecher/Wählscheibentelefon, 90er Fax/Handy, heute Tablet); ohne Personen/Logos, entsättigt, kühl abgedunkelt | 1200×300 | Kopf der Mittelspalte des Verhandlungstischs `screens/contract/` (Ersatz: ruhige Fläche ohne Bild; Slot noch nicht verdrahtet) |
| Verhandlungstisch | `contract/berater-<jahrzehnt>.webp` | Porträt eines Spielerberaters/Anwalts je Jahrzehnt (Anzug, Aktentasche), Brustbild, neutral grauer Hintergrund | 160×184 (Quelle 640×736) | Gesprächsverlauf rechts neben den Sätzen des Beraters (Ersatz: Beschriftung „Berater/Anwalt/Manager“; Slot noch nicht verdrahtet) |

### Sponsoring (Strang sponsor3, Finanzen › Sponsoring)
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `sponsor/trikot-<epoche>.webp` (1975, 1990, 2010) | Entfällt – Reiter Hauptsponsor zeigt das Studio-Trikot des Vereins (`images/kits/`, `components/kit/KitImage.tsx`), Logos liegen darüber | – | – |
| `sponsor/bande-holz.webp`, `bande-kunststoff.webp`, `bande-led.webp` | Leere Bande frontal ohne Schrift: Holzbretter mit Schrauben / glatte Kunststofftafel im Alurahmen / dunkles LED-Modul mit Pixelraster | 1200×200 | Reiter Bandenwerbung als Struktur über dem Logo (`sponsor/BoardsTab.tsx`, Ersatz: CSS-Struktur) |
| `sponsor/tribuene-draufsicht.webp` | Stadion von oben, Tribünen ohne Beschriftung, kühl abgedunkelt | 1240×800 | Reiter Namensrechte, Hintergrund der Draufsicht (Ersatz: SVG-Schraffur) |
| `sponsor/spielfeldrand-<epoche>.webp` | Blick über den Rasen auf Banden + Zuschauer (unscharf), 1978 / 1995 / 2015 | 1920×400 | Reiter Bandenwerbung, Kulisse hinter den Banden (Ersatz: Punkteraster) |

| `world/flagge-<cc>.webp` (z. B. `flagge-eng`, `flagge-ita`, alle Codes aus `data/world/countries.ts`) | Vereinfachte Landesflagge als leicht gewelltes Stoffstück, gedämpfte Farben, ohne Wappen | 120×80 | Assistent Spielwelt/Verein, Ligensystem (Ersatz: gezeichnete Flagge `CountryFlag`, `data/countryFlags.ts`; neue Länder wie Wales/Irland/Bulgarien haben dort noch keine Flagge → neutrales Feld) |
| `world/epoche-<jahr>.webp` (1975, 1985, 1995, 2005, 2015, 2025) | Stadionszene der Epoche (Stehplätze und Zäune 1975, Sitzplätze 1995, LED-Banden 2025), kühl abgedunkelt | 1920×1080 | Hintergrund Assistent beim gewählten Startjahr (Ersatz: Tribünenfoto) |
| Wappen der Weltdaten-Vereine | keine Bilder nötig – Wappen entstehen aus Farben/Kürzel; eigene Wappen per Editor (`crests` je Vereins-ID) | – | überall |

### Saison-Briefing (Zentrale › Briefing, Archiv im Zeitungslayout)
| Datei | Motiv | Größe | Einsatzort |
|---|---|---|---|
| `briefing/<jahr>-<titel>.webp` (180 Stück, Liste mit Motiven: `docs/images/briefing.md`) | Pressefoto zum Ereignis der Saison (Aufmacher groß, zwei Nebenthemen), Farbe/Körnung passend zum Jahrzehnt, ohne echte Logos/Personen | 1280×720 | Archiv: Aufmacher + Nebenthemen (Ersatz: Themen-Symbol auf Dunkelblau); freischalten in `src/data/briefingImages.ts` |
| `briefing/new/<art>.webp` (10 Arten) | Symbolbild je Art von „Neu im Spiel“ (Regeln, Liga, Technik …) | 1280×720 | Archiv: Karten „Neu im Spiel“ |

## Karriere › Bilanz als Ringmappe (Wunsch Pascal, Vorschlag 2 „Akten- & Scrapbook-Design“) – vorhanden
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `dossier/balance-binder.webp` | aufgeschlagene Ringmappe: gelber Block links (Reiter orange/grün), Karopapier rechts, Pappreiter | 2400×1174 | Hintergrund der Bilanz |
| `dossier/balance/note-lined.webp` | linierter Abriss-Zettel | 1200×770 | Je Wettbewerb |
| `dossier/balance/note-torn.webp` | glatter Abriss-Zettel | 900×560 | Titel & Rekorde |
| `dossier/balance/note-newspaper.webp` | leerer Zeitungsausschnitt | 800×533 | Zeitungsdienst |
| `dossier/balance/note-orange.webp`, `note-yellow.webp`, `note-small.webp` | Haftnotizen | 700 / 380 px | Meilensteine, Gegner, nächster Meilenstein |
| `dossier/balance/tape.webp`, `polaroid.webp` | Klebestreifen, Sofortbild (Fotofeld grau) | 380 / 440 px | Befestigung, Wappen |
Keine Büroklammern (Wunsch Pascal). Lagen in % der Mappe in `src/styles/28-career-binder.css`.


## Weltkarte im Reliefstil (Jugendcamps, Anreise bei Auslandsspielen, Wunsch Pascal 12/2026)
Equal Earth (flächentreu), Vorlagen + Prompts: `node scripts/world-map-templates.mjs <countries-50m.json> <ordner>` (Natural Earth über `npm pack world-atlas@2.0.2`; schreibt `src/data/worldMapFrame.ts`). Stil wie die Länderkarten (`style-example-germany.png`). Ersatz ohne Bilder: Umrisse aus `data/campWorldMap.ts`.
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `world-map/world.webp` | ganze Welt im Reliefstil (ohne Antarktis), Weltfläche mittig, oben/unten Meer | 1536×1024 | Übersicht der Weltkarte (`components/WorldMapLayers.tsx`) |
| `world-map/tile-r<Zeile>c<Spalte>.webp` (11 Kacheln, 4 × 3 ohne r2c0) | Ausschnitt der Weltkarte inkl. 96 px Überlappung, Farben wie `world.webp` | 1536×1024 | Nahansicht beim Zoomen, Anreise-Karte im Ausland |
**Eingebaut 5.12.2026** (Übersicht + 11 Kacheln von Pascal). Einbau neuer Fassungen: `python3 scripts/world-map-import.py <bilderordner> <vorlagenordner>` (richtet jede Kachel an ihrer Vorlage aus, gleicht die Farben großflächig an die Übersicht an und ruft am Ende `scripts/world-map-seams.py` auf: Nähte als Morph über die ganze 192-px-Überlappung – Blockvergleich + optischer Fluss verziehen beide Kacheln aufeinander zu, weich überblendet; dazu die dunkle Randvignette links/rechts an die Übersicht angeglichen; braucht `opencv-python-headless`), danach `node scripts/photo-index.mjs`.

## Scouting 2.0 & Jugendcamps (Wunsch Pascal) – optional, noch nicht eingebunden
Die Seiten kommen ohne Bilder aus (Karte gezeichnet). Wünsche für später:
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `scouting/<produkt>.webp` (kartei, band, cd, cdpro, lupe, vista, werk) | Träger der Epoche: Karteikasten, Videokassetten-Regal, CD-ROM-Hülle, Bildschirm mit Datenbank/Video/Kennzahlen – ohne echte Marken | 640×360 | Transfers › Scouting › Software & Abos (Produktzeile) |
| `camps/<land>.webp` (bra, arg, gha, nga, cmr, mar, tur, pol, cro, srb, usa, jpn, kor) | Trainingsplatz einer Fußballschule im Land, Jugendliche von hinten/unscharf | 960×540 | Jugend › Jugendcamps (Standort) |

## Neuer Spielstart (Wunsch Pascal 11/2026, B) – Platzhalter gezeichnet, Bilder generiert Pascal
Ordner `images/newgame/`, Register `src/data/newgameImages.ts` (Datei ablegen → Namen in `AVAILABLE` eintragen; bis dahin
zeichnet der Assistent einen Platzhalter). Stil: fotorealistisch, Abendlicht, leicht entsättigt, kühle Schiefer-/Nachtblautöne
(dunkle Bühne wie der Startbildschirm), **keine Schrift, keine Wappen/Logos, keine erkennbaren echten Personen**.
Unten im Bild Ruhe lassen (dort steht Text bzw. die Jahreszahl), Motiv eher oben/rechts.

| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `newgame/era-1975.webp` | Libero-Zeit: Betonränge, Flutlichtmasten, Holzbanden, Zuschauer in Parkas, Fernsehkamera auf Holzpodest | 1920×1080 (16:9) | Schritt Epoche, Startjahr 1975–79 |
| `newgame/era-1980.webp` | Kraft und Kondition: Zweikampf im Regen auf schwerem Boden, Aschenbahn, halbleere Ränge | 1920×1080 | 1980–84 |
| `newgame/era-1985.webp` | Das Fernsehen kommt: Ü-Wagen, erste Werbebanden, Kamerakran | 1920×1080 | 1985–89 |
| `newgame/era-1990.webp` | Neue Regeln: Torwart mit dem Ball am Fuß, Flutlicht, Sitzschalen | 1920×1080 | 1990–94 |
| `newgame/era-1995.webp` | Bosman: Spieler mit Rollkoffer und Vertragsmappe vor dem Stadion, Schaufenster mit 90er-Trikots | 1920×1080 | 1995–99 |
| `newgame/era-2000.webp` | Leistungszentren: Jugendtrainer mit Nachwuchsgruppe auf Kunstrasen, Internat | 1920×1080 | 2000–04 |
| `newgame/era-2005.webp` | Neue Arenen: volle Arena mit Ringdach, Schals in gemischten Farben | 1920×1080 | 2005–09 |
| `newgame/era-2010.webp` | Gegenpressing und Daten: Analyst vor Bildschirmen, Pressing-Grafik auf Tablet | 1920×1080 | 2010–14 |
| `newgame/era-2015.webp` | Weltstars: Spielertunnel vor dem Einlaufen, Kameramann und Fotografen | 1920×1080 | 2015–19 |
| `newgame/era-2020.webp` | Fünf Wechsel, volle Kalender: Bank mit vielen Ersatzspielern, LED-Banden | 1920×1080 | 2020–24 |
| `newgame/era-2025.webp` | Daten und volle Kalender: Co-Trainer mit Tablet und Spieler mit GPS-Weste auf der Bank, Seilkamera | 1920×1080 | 2025–29 |
| `newgame/era-2030.webp` | Zukunft: Hightech-Arena, LED-Dach, Drohnenkamera | 1920×1080 | ab 2030 |
| `newgame/realism-historic.webp` | Alte Chronik/Archivbücher mit Wimpeln, „Geschichte, wie sie war“ | 900×1200 (3:4) | Schritt Realismus, Karte Historisch |
| `newgame/realism-standard.webp` | Weggabelung/Weiche: Fußball auf einer Landkarte mit mehreren Pfaden | 900×1200 | Karte Lebendige Geschichte |
| `newgame/realism-free.webp` | Leeres Spielfeld im Morgennebel, frisch gekreidete Linien | 900×1200 | Karte Frei |
| `newgame/country-<code>.webp` | Stimmungsbild des Landes (Stadion/Stadtsilhouette, keine Wahrzeichen mit Schrift); Code aus `src/data/world/countries.ts`, zuerst `ger`, `eng`, `ita`, `esp`, `fra`, `ned`, `gdr` | 1600×900 (16:9, wird oben als Band 1:3 gezeigt, Motiv mittig) | Schritt Land, Kopf rechts |
| `newgame/character-office.webp` | Trainerbüro/Kabinengang, dunkel, Platz in der Mitte frei (dort steht das Porträt) | 1200×1600 (3:4) | Schritt Charakter, hinter dem Porträt |

### Spielbericht „Stadionfoto“ (12/2026)
Keine eigenen Bilder: Kopf = `prematch/stadium/<epoche>-<typ>.webp` (Stadion des Heimvereins), Torkarten = Pressefotos `press/<epoche>/` nach Torart (Kopfball → `header`, Elfmeter → `goalkeeper`, Eigentor → `duel`, sonst `shot`/`goal-celebration`, 0:0 → `final-whistle`), schwarzweiß gezeigt, weil die Trikotfarben auf den Fotos fest sind. Mögliche Ergänzung später: eigene Motive für Freistoß, Eigentor, Konter (je Epoche 3:2, 1200×600).

**Runde 2 (Wunsch Pascal 6.12.2026: Torkarten bleiben, Fotos sollen zu Epoche und Torart passen):** je Epoche (`1975`, `1980`, `1990`, `2000`, `2010`, `2020`) und Torart mindestens 1, besser 3 Fotos, schwarzweiß tauglich, 1200×600 (2:1), keine Logos/Schrift/Rückennummern, Trikots neutral.

| Datei | Motiv |
|---|---|
| `press/<epoche>/goal-header_NN.webp` | Kopfballtor, Ball fliegt am Torwart vorbei |
| `press/<epoche>/goal-longshot_NN.webp` | Distanzschuss aus 20+ m, Torwart streckt sich vergeblich |
| `press/<epoche>/goal-penalty_NN.webp` | Elfmeter, Schütze und Torwart, Ball im Netz |
| `press/<epoche>/goal-freekick_NN.webp` | direkter Freistoß über die Mauer |
| `press/<epoche>/goal-tapin_NN.webp` | Abstauber aus kurzer Distanz, Gewühl im Fünfmeterraum |
| `press/<epoche>/goal-counter_NN.webp` | Konter, Stürmer allein vor dem Torwart |
| `press/<epoche>/goal-owngoal_NN.webp` | Eigentor, Verteidiger fälscht ab, Kopf in den Händen |

**Vorhanden** (7.12.2026, PR „Torfotos“): alle 126 (6 Epochen × 7 Torarten × 3, `_01`–`_03`). Torart steht seit diesem PR im gespeicherten Tor-Ereignis (`MatchEventExt.how`, aus der Chance in `engine/match/finish.ts` `goalHow`); `goalPhoto` (data/pressPhotos.ts) wählt danach, Feldtore ohne erkannte Art (alte Spielstände, „Torschuss“) mischen Abstauber/Konter/Distanz. Fehlt für eine Epoche ein Torfoto, greift weiter `motifsFor` (allgemeine Pressefotos). Weitere Fassungen als `_04` … ablegen, danach `node scripts/photo-index.mjs`.

Rasen-Hintergrund des Spielberichts: `report/grass.webp` (von Pascal geliefert, Rasen C; Alternativen A/B/D im Projektordner `report-grass/`), über das Token `--report-grass` in `00-base.css` austauschbar.

## Steam-Erfolge (12/2026) – für die Steam-Seite, im Spiel nicht nötig
Im Spiel zeigen die Erfolge schlichte Linien-Symbole (Pokal/Schloss). Steam verlangt je Erfolg zwei Bilder.
| Datei | Motiv | Größe | Einsatz |
|---|---|---|---|
| `steam/achievements/<API_NAME>.jpg` | Symbol des Erfolgs (z. B. Pokal, Aufstiegspfeil, Kalenderblatt 2000) im Look der Taktiktafel: Navy, Creme, Salbeigrün, keine Schrift | 256×256 | Steamworks › Stats & Achievements, „Achieved“ |
| `steam/achievements/<API_NAME>_locked.jpg` | dasselbe in Graustufen | 256×256 | „Unachieved“ |
Liste der API-Namen: `node scripts/run-ts.mjs scripts/steam-achievements.ts` (28 Erfolge). Gezeichneter Ersatz: keiner nötig (nur Steam).

## Vereinsfarben-Fotos für die Seiten im Foto-Stil (Wunsch Pascal 12.12.2026) – eingebaut 13.12.2026
- Zweck: Fotokarten und Bühnen (`ui/photo/PhotoKit.tsx`: Bilanz, Kartenverkauf, Familie, Leerzustände, später Fans und Turniere) zeigen Bilder in den Farben des eigenen Vereins statt zufälliger Trikotfarben.
- Umfang: 16 Farbpaare (blue-white, red-white, green-white, red-black, black-white, red-blue, yellow-blue, yellow-black, claret-white, white-black, skyblue-white, blue-yellow, red-yellow, purple-white, orange-black, green-black; ≈ 92 % aller Vereine) × 6 Epochen (1975/1980/1990/2000/2010/2020) × 8 Motive (fans, celebration, duel, training, youth, shop, stand, press) = 768 Bilder.
- Datei: `images/club/<epoche>/<farbpaar>/<motiv>.webp` (3:2 geliefert, Mitte wichtig, unten Platz für Text). Zuordnung beim Einbau: nächstes Farbpaar zu `club.colors.primary/secondary`, sonst nach Hauptfarbe; ohne Bild das bisherige Presse-/Nachrichtenfoto (`photoFor`).
- Prompt: Projektordner `bilder/vereinsfarben/prompt-vereinsfarben.md`.
- **Vorhanden** (13.12.2026): alle 768, WebP 1200×800 (3:2). Verzeichnis `PHOTO_INDEX.club` (`node scripts/photo-index.mjs`), Zuordnung `src/data/clubPhotos.ts`: Haupt-/Zweitfarbe → Farbfamilie (HSL-Regeln), genaues Paar oder Paar der Hauptfarbe (Weiß-Rot → white-black, Navy-Weiß → blue-white). Bei 4.325 Vereinen (Start 2025) haben 84 % ihr genaues Paar.
- Einsatz: `photoFor` (ui/photo/PhotoKit.tsx) nimmt für die Pressemotive fans/torjubel/zweikampf/training/nachwuchs/stadion/pressekonferenz das Foto in den Farben des eigenen Vereins (in der Ansicht Nationalteam keins; Spielerprofil-Reiter in den Farben des Spielervereins; Nationenturniere nie), Motiv `shop` über `club: ['shop']` (Fanartikel-Anlage, Merchandising-Kampagne), `youth` auch für das Jugendinternat. Dazu das Fanbild in Aufstellung › Spielplan (ohne Farbschleier) und die Bühne der Pressekonferenz (`press`). Test `npm run test:clubphotos`.

## Stadion in 3D – fertige Modelle (12/2026)
Ordner `images/stadium3d/models/` (GLB, Boden auf Höhe 0, lange Seite entlang y; Aufbereitung `scripts/stadium3d/prep_model.py`):
Fahrzeuge (Zug, Straßenbahn, Bus, Autos) seit 17.12.2026 nur gerechnet, die Tripo-Modelle hatten verschmierte Texturen (Pascal) und sind gelöscht.
`gate.glb` (Eingang 16 m), `dugout.glb` (Trainerbank 6 m). Ersatz ohne Datei: die gerechneten Fassungen in `src/stadium3d/`.
Wünsche: Anzeigetafel, Kiosk, Bagger und Laubbaum in besserer Fassung (ohne dünne, durchsichtige Teile).
