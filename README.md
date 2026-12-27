# Kontor & Leinwand

Wirtschaftssimulation für das iPad, spielbar im Browser und offline als Web-App.
Hamburg 1919: Die Kunstsammlung der Reederin Adelheid Falkenried ist verstreut. Die Erben
verdienen mit Pflanzungen, Fracht, Termingeschäften und Aktien das Geld, um die Originale
zurückzuersteigern, und müssen Fälschungen, Streiks und die Inflation überstehen.

Ein eigenständiges Spiel in der Tradition klassischer Handelssimulationen der 1980er. Titel,
Figuren, Grafik, Texte, Karte und Zahlen sind eigene Arbeit. 1 bis 4 Spieler an einem Gerät,
dazu bis zu 3 Computergegner (höchstens 4 Erben insgesamt).

## Entwickeln

    npm install
    npm run dev      # Entwicklungsserver, auch im WLAN erreichbar
    npm test         # Regeln und ganze KI-Partien
    npm run build    # fertige Dateien in dist/

`dist/` lässt sich auf jeden statischen Webspace mit HTTPS legen. Auf dem iPad in Safari
öffnen, dann „Teilen“ und „Zum Home-Bildschirm“. Offline-Betrieb setzt HTTPS voraus.

## Aufbau

- `src/engine/`: Spiellogik ohne Oberfläche. `data.ts` enthält alle Stellschrauben,
  `game.ts` die Regeln, `auction.ts` die Versteigerung, `ai.ts` die Computergegner.
- `src/ui/`, `src/main.ts`: Darstellung und Bedienung.
- Preise sind intern in Goldmark; der Preisindex rechnet sie in Mark um.

## Gestaltung

Kontor um 1919: Holz, Papier, Messing. Alle Szenen, Pflanzen und Böden in `public/img/` sind
eigene Blender-Renderings; die Skripte dazu liegen in `tools/render/`.
Jeder Ort hat ein eigenes Bild (`scenes3.py`); die Tippflächen der Gebäude berechnet dasselbe Skript aus der
Kamera, sie stehen in `src/ui/spots.json`. Die Pflanzung nutzt dieselbe Kamera, `project` in
`src/ui/scenery.ts` rechnet Felder in Bildpunkte um. `src/ui/map.ts` zeichnet die Weltkarte
(Mercator, Bilder aus `tools/render/map.py`), `src/ui/music.ts` enthält eigene Klavierstücke, `src/ui/scenery.ts`
setzt daraus die Pflanzung zusammen, `src/ui/sound.ts` erzeugt die Geräusche.

## Quellen

Gemälde: gemeinfreie Reproduktionen von Wikimedia Commons. Weltkarte: Blue Marble (NASA, gemeinfrei),
bezogen über das npm-Paket three-globe. Küstenlinien: Natural Earth (gemeinfrei). Klavierklänge: Salamander Grand Piano V3 von Alexander Holm
(CC BY 3.0), gekürzt und umgerechnet. Schriften: Old Standard TT (SIL OFL 1.1), Special Elite (Apache 2.0).
