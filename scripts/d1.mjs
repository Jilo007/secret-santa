// Runs SQL against the D1 database through wrangler.
// Calls wrangler's JS entry directly (no shell), so SQL never gets mangled by shell quoting.
import { writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

export const DB_NAME = 'secret-santa';
const WRANGLER = join(createRequire(import.meta.url).resolve('wrangler/package.json'), '..', 'bin', 'wrangler.js');

const wrangler = args =>
  execFileSync(process.execPath, [WRANGLER, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
    maxBuffer: 64 * 1024 * 1024,
  });

// Remote runs print progress lines before the JSON result; skip to the JSON.
const parse = out => {
  const start = out.search(/^\s*\[/m);
  if (start < 0) throw new Error('Unexpected wrangler output:\n' + out);
  return JSON.parse(out.slice(start));
};

// Runs statements and returns one { results, success, meta } per statement.
export function query(sql, target) {
  return parse(wrangler(['d1', 'execute', DB_NAME, `--${target}`, '--yes', '--json', '--command', sql]));
}

// Bulk-loads a SQL script (used for the draw). On --remote this is an import and returns only a summary.
export function load(sql, target) {
  const dir = mkdtempSync(join(tmpdir(), 'santa-'));
  const file = join(dir, 'draw.sql');
  writeFileSync(file, sql);
  try {
    return parse(wrangler(['d1', 'execute', DB_NAME, `--${target}`, '--yes', '--json', '--file', file]));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const targetFrom = args => (args.includes('--local') ? 'local' : 'remote');
