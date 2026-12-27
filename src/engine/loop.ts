import { aiTurn } from './ai';
import { resolveWithoutHumans } from './auction';
import { tick, type Game } from './game';

/** Simuliert, bis ein Mensch am Zug ist oder das Spiel endet. Liefert dessen Index, sonst -1. */
export function advance(g: Game, maxDays = 10000): number {
  for (let n = 0; n <= maxDays; n++) {
    if (g.over) return -1;
    const human = g.players.findIndex((p) => !p.ai && p.free <= g.day);
    if (human >= 0) return human;
    for (const p of g.players) if (p.ai && p.free <= g.day) aiTurn(g, p);
    for (const lot of g.auctions) if (!lot.done && lot.day <= g.day) resolveWithoutHumans(g, lot);
    tick(g);
  }
  return -1;
}
