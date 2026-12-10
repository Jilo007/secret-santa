// Makes a new Secret Santa draw.
//
//   node build.mjs --url https://secret-santa.<you>.workers.dev [--remote | --local]
//
// Writes:
//   public/index.html  the page (contains no names or matches; safe to publish)
//   links.csv          PRIVATE: one personal link per participant
// and loads the draw into the D1 database (--remote = live site, --local = `wrangler dev`).
// Every run is a NEW draw: all earlier links stop working.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { load, query } from './scripts/d1.mjs';
import { readNames, writePage } from './scripts/page.mjs';

const args = process.argv.slice(2);
const flag = f => args.includes(f);
const opt = f => (flag(f) ? args[args.indexOf(f) + 1] : undefined);
const target = flag('--remote') ? 'remote' : flag('--local') ? 'local' : null;

const urlArg = opt('--url');
if (!urlArg && target !== 'local') {
  console.error('Usage: node build.mjs --url <your site address> --remote\n   or: node build.mjs --local   (for testing with `npm run dev`)');
  process.exit(1);
}
const baseUrl = (urlArg || 'http://localhost:8787').replace(/#.*$/, '').replace(/\/?$/, '/');

// --- participants ---------------------------------------------------------
const names = readNames();
if (names.length < 3) throw new Error(`Need at least 3 participants, found ${names.length}.`);

// --- draw: shuffle into a single loop, so nobody draws themselves --------
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const order = shuffle([...names]);
const pairs = order.map((from, i) => ({ from, to: order[(i + 1) % order.length], token: randomBytes(16).toString('base64url') }));

// --- page ---------------------------------------------------------------
writePage(names.length);

// --- database -------------------------------------------------------------
const q = s => `'${s.replace(/'/g, "''")}'`;
const sha = s => createHash('sha256').update(s).digest('hex');
const sql = [
  readFileSync('schema.sql', 'utf8'),
  ...shuffle([...pairs]).map(p =>
    `INSERT INTO draws (token_hash, giver, recipient) VALUES (${q(sha(p.token))}, ${q(p.from)}, ${q(p.to)});`),
].join('\n');

// --- links ----------------------------------------------------------------
const csv = s => `"${s.replace(/"/g, '""')}"`;
const links = pairs.map(p => [p.from, `${baseUrl}#k=${p.token}`]).sort((a, b) => a[0].localeCompare(b[0]));
writeFileSync('links.csv', '﻿Name,Link\n' + links.map(r => r.map(csv).join(',')).join('\n') + '\n');

console.log(`Drew ${names.length} participants. Page written to public/index.html.`);
if (target) {
  console.log(`Loading the draw into the ${target} database…`);
  load(sql, target);
  const [check] = query('SELECT COUNT(*) AS n, SUM(device_hash IS NULL) AS free FROM draws;', target);
  const { n, free } = check.results[0];
  if (n !== names.length || free !== names.length) {
    throw new Error(`Database check failed: expected ${names.length} unclaimed rows, found ${n} rows (${free} unclaimed). Do NOT send links.csv; run the draw again.`);
  }
  console.log(`Verified: ${n} links in the database, all unclaimed.`);
  console.log(`Done. links.csv has everyone's private link — send each person only their own.`);
} else {
  writeFileSync('draw.sql', sql);
  console.log('No --remote/--local given: the draw was saved to draw.sql (PRIVATE, contains all matches) instead of loaded.');
}
