// Organiser view: who has unlocked their link. Never prints who drew whom.
//   npm run status            (live site)    npm run status -- --local
import { d1, targetFrom } from './d1.mjs';

const [res] = d1('SELECT giver, claimed_at, wrong_names FROM draws ORDER BY giver;', targetFrom(process.argv), { json: true });
const rows = res.results;
for (const r of rows) {
  const state = r.claimed_at ? `claimed ${r.claimed_at.slice(0, 16).replace('T', ' ')} UTC` : r.wrong_names >= 5 ? 'LOCKED (too many wrong names)' : 'not yet';
  console.log(`${r.giver.padEnd(28)} ${state}${!r.claimed_at && r.wrong_names && r.wrong_names < 5 ? ` (${r.wrong_names} wrong names)` : ''}`);
}
console.log(`\n${rows.filter(r => r.claimed_at).length}/${rows.length} claimed.`);
