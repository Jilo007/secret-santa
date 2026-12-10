// Generates public/index.html from tpl.html + assets/. Contains no names or matches.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const readNames = () => [...new Set(
  readFileSync('participants.txt', 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'))
)];

export function writePage(count = readNames().length) {
  const img = f => `data:image/webp;base64,${readFileSync(`assets/${f}.webp`).toString('base64')}`;
  const imgs = Object.fromEntries(['hero', 'sneak', 'shh', 'glove', 'banner'].map(k => [k, img(k)]));
  mkdirSync('public', { recursive: true });
  writeFileSync('public/index.html', readFileSync('tpl.html', 'utf8')
    .replace('__IMGS__', () => JSON.stringify(imgs))
    .replace('__N__', String(count)));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) writePage();
