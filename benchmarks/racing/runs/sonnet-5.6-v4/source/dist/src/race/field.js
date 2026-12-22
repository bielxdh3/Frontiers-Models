// The starting line-up: five rivals in the other liveries, cars alternating,
// then the player at the back. Shared by the game and the headless tests.
import { LIVERIES } from '../cars/liveries.js';

const DRIVERS = ['N. Bravi', 'E. Solana', 'T. Rivo', 'A. Sendo', 'L. Maretti'];

export function lineUp(car, livery) {
  const other = car === 'aurora' ? 'falco' : 'aurora';
  const entries = LIVERIES.map((_, i) => i).filter((i) => i !== livery)
    .map((paint, i) => ({ car: i % 2 ? car : other, livery: paint, name: DRIVERS[i] }));
  entries.push({ car, livery, name: 'You', player: true });
  return entries;
}
