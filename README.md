# Kontor & Leinwand

Private Wirtschaftssimulation für das iPad, spielbar im Browser und offline als Web-App.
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

Optik eines Heimcomputers von 1987: 16 Farben, eine Schriftgröße, Textfenster, Piepser.
Sprites, Karte, Reiseszenen und Titelbild zeichnet `src/ui/pixels.ts` selbst, die Töne
kommen aus `src/ui/sound.ts`. Gemälde werden beim Anzeigen auf die Palette gerastert.

## Quellen

Schrift: Press Start 2P (SIL Open Font License 1.1).
Gemälde: gemeinfreie Reproduktionen von Wikimedia Commons. Küstenlinien: Natural Earth (Public Domain).
