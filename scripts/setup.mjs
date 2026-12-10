// One-time: creates the D1 database on your Cloudflare account and writes its id into wrangler.jsonc.
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { DB_NAME } from './d1.mjs';

const run = cmd => execSync(cmd, { encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] });
const find = () => JSON.parse(run('npx wrangler d1 list --json')).find(d => d.name === DB_NAME);

let db = find();
if (!db) {
  console.log(`Creating D1 database "${DB_NAME}"…`);
  run(`npx wrangler d1 create ${DB_NAME}`);
  db = find();
}
if (!db) throw new Error('Could not find the database after creating it. Run `npx wrangler d1 list` to check.');
const cfg = readFileSync('wrangler.jsonc', 'utf8').replace(/"database_id":\s*"[^"]*"/, `"database_id": "${db.uuid}"`);
writeFileSync('wrangler.jsonc', cfg);
console.log(`Database ready (${db.uuid}). Next: npm run deploy`);
