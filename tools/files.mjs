// Shared helpers for the tools.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
export const root = fileURLToPath(new URL('..', import.meta.url));
export const text = (p) => readFileSync(join(root, p), 'utf8');
export const json = (p) => JSON.parse(text(p));
export function walk(dir) {
  return readdirSync(join(root, dir)).flatMap((f) => { const p = join(dir, f); return statSync(join(root, p)).isDirectory() ? walk(p) : [relative('.', p).replaceAll('\\', '/')]; }).sort();
}
/** Every file the app needs to work offline. */
export const appFiles = () => ['index.html', 'style.css', 'manifest.json', 'version.json', ...['js', 'content', 'art', 'fonts', 'icons'].flatMap(walk)].filter((f) => !/LICENSE/.test(f));
/** Every Chinese character, Zhuyin letter and sign used in the app. */
export function characters() {
  const all = new Set();
  for (let i = 32; i < 127; i++) all.add(String.fromCharCode(i));
  for (const f of [...walk('content'), ...walk('js')]) for (const c of text(f)) if (c.codePointAt(0) >= 32) all.add(c);
  return [...all].sort().join('');
}
