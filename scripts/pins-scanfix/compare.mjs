/* The places of places.mjs in two trees, for each name that a person can have: BY HAND, not a pin and not in the smoke.
 *   node scripts/pins-scanfix/compare.mjs <the other tree, with its built pages>
 * Exit 1 when a place shows a normal name with other markup than in the other tree. */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { openPlaces } from './places.mjs';
import { NORMAL, OWN, A65 } from './names.mjs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), here = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), now = Math.floor(Date.now() / 1000);
const kit = (root) => ({ root, now, readFileSync, join, JSDOM, VirtualConsole, sleep });
const a = await openPlaces(kit(resolve(process.argv[2]))), b = await openPlaces(kit(here));
let same = 0; const other = new Map(), show = process.argv.includes('--show');
for (const name of NORMAL) {
  const x = await a.read(name, OWN), y = await b.read(name, OWN);
  for (const place of Object.keys(x)) if (x[place].html === y[place].html) same++; else { other.set(place, (other.get(place) || 0) + 1); console.log('OTHER ' + place + ' · ' + name); if (show) console.log('  ' + x[place].html + '\n  ' + y[place].html); }
}
if (show) { const x = await a.read(A65, OWN), y = await b.read(A65, OWN); for (const p of Object.keys(x)) console.log(p + '\n   before: ' + x[p].text.slice(0, 220) + '\n   now:    ' + y[p].text.slice(0, 220)); }
console.log(NORMAL.length + ' names: ' + same + ' equal, ' + [...other.values()].reduce((s, n) => s + n, 0) + ' other · errors ' + JSON.stringify([...a.errs(), ...b.errs()].slice(0, 3)));
a.close(); b.close(); process.exit(other.size ? 1 : 0);
