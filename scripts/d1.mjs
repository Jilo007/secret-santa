// Runs SQL against the D1 database through wrangler, via a temp file (avoids shell-quoting issues).
import { writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

export const DB_NAME = 'secret-santa';

export function d1(sql, target, { json = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'santa-'));
  const file = join(dir, 'q.sql');
  writeFileSync(file, sql);
  try {
    const cmd = `npx wrangler d1 execute ${DB_NAME} --${target} --yes --file "${file}"${json ? ' --json' : ''}`;
    if (!json) return execSync(cmd, { stdio: 'inherit' });
    return JSON.parse(execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export const targetFrom = args => (args.includes('--local') ? 'local' : 'remote');
