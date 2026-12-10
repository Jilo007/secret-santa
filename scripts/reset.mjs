// Unlocks one person's link so they can claim it again on a new device (keeps the same match and link).
//   npm run reset -- "Full Name"            npm run reset -- "Full Name" --local
import { query, targetFrom } from './d1.mjs';

const name = process.argv.slice(2).find(a => !a.startsWith('--'));
if (!name) {
  console.error('Usage: npm run reset -- "Full Name"');
  process.exit(1);
}
const q = `'${name.replace(/'/g, "''")}'`;
const target = targetFrom(process.argv);
const [res] = query(`UPDATE draws SET device_hash = NULL, claimed_at = NULL, wrong_names = 0 WHERE giver = ${q};`, target);
console.log(res.meta.changes ? `Unlocked ${name}. Their existing link works again on the next device that opens it.` : `No participant named "${name}" (check spelling; it must match participants.txt exactly).`);
