# PERICULUM – Neufassung mit Babylon.js

Gleiche Handlung und Musik wie `beschwoerung4d.html` (30 s), neu gebaut mit Babylon.js 9.40:
naturalistische Nachtszene (Wiese mit Grashalmen im Wind, Kiefernwald, zerklüftete Felswand, Steinkreis,
Nebel, echte Milchstraße), zwei Kapuzengestalten in Stoffroben, Spezialeffekte (Blitzbögen, volumetrische
Lichtstrahlen, Funken, Glut, Druckwelle, Hitzeflimmern, Schärfentiefe, Bloom, Filmkorn).

## Starten
- Doppelklick auf `periculum.html` (läuft ohne Server, alles liegt in diesem Ordner).
- Klick startet. Tasten: Leertaste Pause, ←/→ 5 s, F Vollbild, M Ton, I Info (mit fps), R Aufnahme (webm mit Ton).

## Dateien
- `periculum.html` – Szene, Ablauf, Effekte.
- `babylon.js`, `babylonjs.materials.min.js` – Babylon.js (Apache 2.0, `LICENSE-babylonjs.md`).
- `periculum-texturen.js` – Texturen als Daten-URLs, erzeugt mit `python3 tools/periculum-texturen-bauen.py` aus `quellen/`.

## Bildweise rendern
`FILM_DATEI=periculum/periculum.html node tools/film-rendern.js 0 30 30 1280 720 1 film/periculum-babylon-stumm.mp4`,
danach Musik mit ffmpeg unterlegen (`periculum-musik.mp3`).

## Quellen
- Gesicht: Kopf-Scan „Lee Perry-Smith“, Infinite-Realities, CC BY 3.0 (aus three.js examples).
- Milchstraße: three.js examples (cube/MilkyWay). Gras, Erde, Fels-Normalen: BabylonJS/Assets.

- Nachthimmel: eigenes Foto des Nutzers (Normalobjektiv, Schwan bis Andromeda), ohne Kameradaten eingebettet; Fischaugen-Foto liegt als Reserve in quellen/
