// Unlocks one person's link so they can claim it again on a new device (keeps the same match and link).
//   npm run reset -- "Full Name"            npm run reset -- "Full Name" --local
import { d1, targetFrom } from './d1.mjs';

const name = process.argv.slice(2).find(a => !a.startsWith('--'));
if (!name) {
  console.error('Usage: npm run reset -- "Full Name"');
  process.exit(1);
}
const q = `'${name.replace(/'/g, "''")}'`;
const target = targetFrom(process.argv);
const out = d1(`UPDATE draws SET device_hash = NULL, claimed_at = NULL, wrong_names = 0 WHERE giver = ${q};\nSELECT changes() AS n;`, target, { json: true });
console.log(out.at(-1).results[0]?.n ? `Unlocked ${name}. Their existing link works again on the next device that opens it.` : `No participant named "${name}" (check spelling; it must match participants.txt exactly).`);
