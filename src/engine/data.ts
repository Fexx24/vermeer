// Statische Spieldaten. Alle Preise sind in Goldmark; der Tagespreis in Mark
// ergibt sich erst durch den Preisindex (siehe priceIndex).

export type CropId = 'kaffee' | 'tee' | 'kakao' | 'tabak' | 'baumwolle';
export const CROPS: Record<CropId, { name: string; price: number; moist: number; color: string; icon: string }> = {
  kaffee: { name: 'Kaffee', price: 23, moist: 0.5, color: '#7a4a2b', icon: '☕' },
  tee: { name: 'Tee', price: 25, moist: 0.75, color: '#5f8a4c', icon: '🍃' },
  kakao: { name: 'Kakao', price: 24, moist: 0.95, color: '#a5562f', icon: '🫘' },
  tabak: { name: 'Tabak', price: 22, moist: 0.35, color: '#b08d3c', icon: '🌿' },
  baumwolle: { name: 'Baumwolle', price: 20, moist: 0.15, color: '#cfc7b4', icon: '☁️' },
};
export const CROP_IDS = Object.keys(CROPS) as CropId[];

export interface City {
  id: string; name: string; lat: number; lon: number;
  market?: boolean; auction?: boolean; academy?: boolean;
  /** Klimaeignung je Pflanze (0..1); nur Pflanzungsorte. */
  crops?: Partial<Record<CropId, number>>;
  /** Grundpreis je Parzelle. */
  land?: number;
  /** Neigung zu Unruhen. */
  risk?: number;
}
export const CITIES: City[] = [
  { id: 'hamburg', name: 'Hamburg', lat: 53.5, lon: 10, market: true, auction: true },
  { id: 'london', name: 'London', lat: 51.5, lon: -0.1, market: true, auction: true },
  { id: 'newyork', name: 'New York', lat: 40.7, lon: -74, market: true, auction: true },
  { id: 'paris', name: 'Paris', lat: 48.9, lon: 2.4, auction: true, academy: true },
  { id: 'wien', name: 'Wien', lat: 48.2, lon: 16.4, auction: true, academy: true },
  { id: 'florenz', name: 'Florenz', lat: 43.8, lon: 11.3, auction: true, academy: true },
  { id: 'smyrna', name: 'Smyrna', lat: 38.4, lon: 27.1, land: 300, risk: 1.2, crops: { tabak: 1, baumwolle: 0.8 } },
  { id: 'alexandria', name: 'Alexandria', lat: 31.2, lon: 29.9, land: 340, risk: 0.8, crops: { baumwolle: 1.1, tabak: 0.6 } },
  { id: 'accra', name: 'Accra', lat: 5.6, lon: -0.2, land: 330, risk: 0.7, crops: { kakao: 1.05, kaffee: 0.6 } },
  { id: 'daressalam', name: 'Daressalam', lat: -6.8, lon: 39.3, land: 300, risk: 1, crops: { kaffee: 0.95, tee: 0.8, baumwolle: 0.7 } },
  { id: 'madras', name: 'Madras', lat: 13.1, lon: 80.3, land: 280, risk: 0.9, crops: { tee: 1.05, baumwolle: 0.9, tabak: 0.7 } },
  { id: 'batavia', name: 'Batavia', lat: -6.2, lon: 106.8, land: 260, risk: 0.8, crops: { tee: 1.15, kaffee: 1.05, tabak: 0.9 } },
  { id: 'santos', name: 'Santos', lat: -23.9, lon: -46.3, land: 330, risk: 0.9, crops: { kaffee: 1.15, kakao: 0.7, baumwolle: 0.7 } },
  { id: 'guayaquil', name: 'Guayaquil', lat: -2.2, lon: -79.9, land: 290, risk: 1.3, crops: { kakao: 1.15, kaffee: 0.8 } },
  { id: 'havanna', name: 'Havanna', lat: 23.1, lon: -82.4, land: 360, risk: 1.1, crops: { tabak: 1.15, kaffee: 0.7 } },
  { id: 'neworleans', name: 'New Orleans', lat: 30, lon: -90.1, land: 390, risk: 0.2, crops: { baumwolle: 1.2, tabak: 0.7 } },
];
export const CITY: Record<string, City> = Object.fromEntries(CITIES.map((c) => [c.id, c]));
export const MARKETS = CITIES.filter((c) => c.market).map((c) => c.id);
export const PLANTATIONS = CITIES.filter((c) => c.crops).map((c) => c.id);
export const AUCTION_CITIES = CITIES.filter((c) => c.auction).map((c) => c.id);

/** stars 1–5 bestimmt Wert und Gunst. */
export const PAINTINGS = [
  { id: 'poet', title: 'Der arme Poet', artist: 'Carl Spitzweg', year: '1839', stars: 1 },
  { id: 'goethe', title: 'Goethe in der Campagna', artist: 'J. H. W. Tischbein', year: '1787', stars: 1, ext: 'png' },
  { id: 'kreide', title: 'Kreidefelsen auf Rügen', artist: 'Caspar David Friedrich', year: '1818', stars: 1 },
  { id: 'welle', title: 'Die große Welle vor Kanagawa', artist: 'Katsushika Hokusai', year: '1831', stars: 1 },
  { id: 'temeraire', title: 'Die letzte Fahrt der Temeraire', artist: 'William Turner', year: '1839', stars: 2 },
  { id: 'folies', title: 'Bar in den Folies-Bergère', artist: 'Édouard Manet', year: '1882', stars: 2 },
  { id: 'ruderer', title: 'Das Frühstück der Ruderer', artist: 'Auguste Renoir', year: '1881', stars: 2 },
  { id: 'impression', title: 'Impression, Sonnenaufgang', artist: 'Claude Monet', year: '1872', stars: 2 },
  { id: 'jaeger', title: 'Die Jäger im Schnee', artist: 'Pieter Bruegel d. Ä.', year: '1565', stars: 3 },
  { id: 'kuss', title: 'Der Kuss', artist: 'Gustav Klimt', year: '1908', stars: 3 },
  { id: 'arnolfini', title: 'Arnolfini-Hochzeit', artist: 'Jan van Eyck', year: '1434', stars: 3 },
  { id: 'babel', title: 'Großer Turmbau zu Babel', artist: 'Pieter Bruegel d. Ä.', year: '1563', stars: 3 },
  { id: 'stern', title: 'Sternennacht', artist: 'Vincent van Gogh', year: '1889', stars: 4 },
  { id: 'milch', title: 'Dienstmagd mit Milchkrug', artist: 'Jan Vermeer', year: '1660', stars: 4 },
  { id: 'meninas', title: 'Las Meninas', artist: 'Diego Velázquez', year: '1656', stars: 4 },
  { id: 'venus', title: 'Die Geburt der Venus', artist: 'Sandro Botticelli', year: '1485', stars: 5 },
  { id: 'nachtwache', title: 'Die Nachtwache', artist: 'Rembrandt', year: '1642', stars: 5 },
  { id: 'mona', title: 'Mona Lisa', artist: 'Leonardo da Vinci', year: '1503', stars: 5 },
] as const;
export type PaintingId = (typeof PAINTINGS)[number]['id'];
export const paintingValue = (pid: number) => [0, 20000, 38000, 65000, 105000, 160000][PAINTINGS[pid].stars];

export const LINES = [
  { id: 'nordstern', name: 'Nordstern-Linie', price: 40 },
  { id: 'albion', name: 'Albion Steam Co.', price: 65 },
  { id: 'atlas', name: 'Compagnie Atlas', price: 28 },
  { id: 'pennant', name: 'Blue Pennant', price: 90 },
];

// ---- Kalender: Tag 0 = 1. Februar 1919 ----
const EPOCH = Date.UTC(1919, 1, 1);
export const dateOf = (day: number) => new Date(EPOCH + day * 864e5);
export const dayOf = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 864e5);
export const fmtDate = (day: number) =>
  dateOf(day).toLocaleDateString('de-DE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const REFORM_DAY = dayOf(1923, 11, 15);
/** Bei der Währungsreform wird durch diesen Faktor geteilt. */
export const REFORM_FACTOR = 1200;
const CURVE: [number, number][] = [
  [0, 1], [dayOf(1920, 3, 1), 2.5], [dayOf(1921, 6, 1), 3], [dayOf(1922, 6, 1), 8],
  [dayOf(1923, 1, 1), 40], [dayOf(1923, 7, 1), 250], [REFORM_DAY, REFORM_FACTOR],
];
/** Wie viele Mark kostet eine Goldmark? Bewusst milder als die echte Hyperinflation. */
export function priceIndex(day: number): number {
  if (day >= REFORM_DAY) return 1;
  for (let i = 1; i < CURVE.length; i++) {
    const [d1, v1] = CURVE[i], [d0, v0] = CURVE[i - 1];
    if (day < d1) return v0 * Math.pow(v1 / v0, (day - d0) / (d1 - d0));
  }
  return 1;
}
export const DOLLAR_GOLD = 4.2;

export interface Headline { day: number; title: string; text: string; crops?: number; stocks?: number }
export const HISTORY: Headline[] = [
  { day: dayOf(1919, 6, 28), title: 'Friedensvertrag in Versailles unterzeichnet', text: 'Die Reedereien fürchten um ihre Schiffe.', stocks: 0.85 },
  { day: dayOf(1920, 3, 13), title: 'Putschversuch in Berlin', text: 'Ein Generalstreik legt das Land lahm. Die Börse ist nervös.', stocks: 0.88 },
  { day: dayOf(1921, 5, 5), title: 'Londoner Ultimatum', text: 'Reparationen belasten die Mark.', stocks: 0.95 },
  { day: dayOf(1922, 6, 24), title: 'Außenminister Rathenau ermordet', text: 'Das Vertrauen in die Mark schwindet rapide.', stocks: 0.9 },
  { day: dayOf(1923, 1, 11), title: 'Ruhrgebiet besetzt', text: 'Die Notenpressen laufen Tag und Nacht. Wer Mark hält, verliert.', stocks: 0.92 },
  { day: REFORM_DAY, title: 'Die Rentenmark kommt', text: 'Die Währung wird umgestellt: 1.200 alte Mark werden zu einer neuen.', stocks: 1.1 },
  { day: dayOf(1924, 8, 16), title: 'Dawes-Plan angenommen', text: 'Amerikanische Kredite beleben den Handel.', stocks: 1.18, crops: 1.08 },
  { day: dayOf(1925, 10, 16), title: 'Verträge von Locarno', text: 'Europa atmet auf, der Seeverkehr wächst.', stocks: 1.12 },
  { day: dayOf(1926, 5, 4), title: 'Generalstreik in Großbritannien', text: 'In den Docks stapelt sich die Ware.', stocks: 0.93, crops: 1.12 },
  { day: dayOf(1927, 5, 21), title: 'Lindbergh überquert den Atlantik', text: 'Technikfieber an den Börsen.', stocks: 1.12 },
  { day: dayOf(1929, 10, 25), title: 'Börsenkrach in New York', text: 'Kurse und Rohstoffpreise stürzen ins Bodenlose.', stocks: 0.42, crops: 0.65 },
];
export const END_DAYS: Record<string, { label: string; day: number }> = {
  kurz: { label: 'Kurz (bis Ende 1922)', day: dayOf(1922, 12, 31) },
  mittel: { label: 'Mittel (bis Ende 1925)', day: dayOf(1925, 12, 31) },
  lang: { label: 'Lang (bis Ende 1929)', day: dayOf(1929, 12, 31) },
};

export function distance(a: string, b: string): number {
  const A = CITY[a], B = CITY[b], r = Math.PI / 180;
  const h = Math.sin(((B.lat - A.lat) * r) / 2) ** 2 +
    Math.cos(A.lat * r) * Math.cos(B.lat * r) * Math.sin(((B.lon - A.lon) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const travelDays = (a: string, b: string) => Math.max(1, Math.round(0.5 + distance(a, b) / 700));
export const travelCost = (a: string, b: string) => Math.round(15 + distance(a, b) * 0.025);
export const shipDays = (a: string, b: string) => Math.round(2 + distance(a, b) / 550);
export const shipCost = (a: string, b: string) => 0.5 + distance(a, b) / 9000;
