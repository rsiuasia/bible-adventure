// Checks the app and its content, and says in plain words what is wrong.
import { readFileSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { join } from 'node:path';
import { root, text, json, walk, appFiles, characters } from './files.mjs';
import { swFiles } from './build.mjs';
import * as make from '../js/games/generate.js';

const problems = [];
const fail = (m) => problems.push(m);
const ok = (test, m) => { if (!test) fail(m); };

// Version
const version = json('version.json').version;
ok(text('sw-files.js') === swFiles(), 'sw-files.js is out of date. Run: node tools/build.mjs');
ok(text('README.md').split('\n')[0] === `# Bible Adventure ${version}`, `The README title must be "# Bible Adventure ${version}".`);

// Words on screen: both languages, and no missing line
const lines = json('content/app-text.json');
for (const [k, v] of Object.entries(lines)) ok(v.en && v.zh, `The line "${k}" needs English and Chinese.`);
for (const f of walk('js')) for (const m of text(f).matchAll(/\bt\('(\w+)'[,)]/g)) ok(lines[m[1]], `${f} uses the line "${m[1]}", which is not in app-text.json.`);

// Stories
const { stories } = json('content/stories.json');
const verses = json('content/verses.json').verses;
const picture = (n, where) => ok(existsSync(join(root, `art/${n}.webp`)), `${where}: the picture ${n}.webp is missing.`);
ok(stories.length === 41, 'There must be 41 stories.');
for (const s of stories) {
  const name = `Story ${s.id} (${s.title.en})`;
  ok(s.games.picture.length === 3 && s.games.word.length === 3 && s.games.math.length === 2, `${name} needs 3 picture, 3 word and 2 math games.`);
  if (!s.ready) continue;
  const file = `content/stories/${String(s.id).padStart(2, '0')}.json`;
  if (!existsSync(join(root, file))) { fail(`${name} is marked ready, but ${file} is missing.`); continue; }
  const f = json(file);
  for (const d of ['ipad', 'iphone']) { picture(s.art.background[d], name); for (const p of f.pages) picture(p.picture[d], `${name}, page ${p.page}`); }
  ok(f.pages.length >= 4 && f.pages.length <= 6, `${name} needs 4 to 6 pages.`);
  for (const p of f.pages) for (const l of ['en', 'zh']) ok(p[l]?.text.includes(p[l].highlight), `${name}, page ${p.page}: the key word is not in the ${l} text.`);
  for (const [n, o] of Object.entries(f.odd)) {
    ok(o.choices.filter((c) => c.name === o.answer).length === 1, `${name}, Odd one out, season ${n}: there must be one right answer.`);
    for (const c of o.choices) if (c.name !== o.answer) ok(c.why && c.whyZh, `${name}, Odd one out, season ${n}: "${c.name}" needs a reason in both languages.`);
  }
  for (const o of Object.values(f.odd)) for (const c of o.choices) for (const n of c.art === 'friends' ? ['c_builder', 'c_ruth'] : [c.art]) picture(n, `${name}, Odd one out`);
  for (const list of Object.values(f.sums)) for (const q of list) ok(q.terms.reduce((a, b) => a + b, 0) === q.answer, `${name}: the sum ${q.terms} is not ${q.answer}.`);
  const v = verses[s.id];
  if (!v) { fail(`${name} has no verse.`); continue; }
  ok(v.en.parts.join(' ') === v.en.text, `${name}: the English verse parts do not make the verse.`);
  ok(v.zh.parts.join('') === v.zh.text, `${name}: the Chinese verse parts do not make the verse.`);
}

// Generated boards: 200 for each level
for (const [device, sizes] of Object.entries(make.mazeSize)) for (const [level, size] of Object.entries(sizes)) {
  const keys = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const m = make.maze(seed * 7919, size);
    const open = m.open.reduce((n, o) => n + [1, 2, 4, 8].filter((b) => o & b).length, 0) / 2;
    const reached = m.open.every((_, i) => i === 0 || make.route(m, 0, i)[0] === 0);
    // One fewer opening than squares, and every square reached: exactly one path.
    ok(open === size[0] * size[1] - 1 && reached, `Maze, ${device}, level ${level}: board ${seed} does not have exactly one path.`);
    keys.add(make.boardKey(m.open));
  }
  ok(keys.size === 200, `Maze, ${device}, level ${level}: a board came twice.`);
}
for (const level of [1, 2, 3, 4, 5]) for (let seed = 1; seed <= 200; seed++) {
  const b = make.match(seed * 104729, level);
  const [count, find] = make.matchSize[level];
  ok(b.cards.length === count && b.cards.filter((c) => c === b.target).length === find, `Find the match, level ${level}: board ${seed} has the wrong number of matches.`);
  ok(b.cards.every((c) => c === b.target || [1, 2].includes(make.difference(c, b.target))), `Find the match, level ${level}: board ${seed} has a picture that is too different.`);
}
for (const k of make.sheep) picture('i_sheep' + k, 'Find the match');

// Every character is in the small Chinese font
function fontCharacters(file) {
  const b = readFileSync(join(root, file));
  let p = 48, offset = 0, cmap;
  const number = () => { let r = 0, c; do { c = b[p++]; r = r * 128 + (c & 127); } while (c & 128); return r; };
  for (let i = 0; i < b.readUInt16BE(12); i++) {
    const flags = b[p++], tag = flags & 63, version2 = flags >> 6;
    if (tag === 63) p += 4;
    let length = number();
    if (tag === 10 || tag === 11 ? version2 !== 3 : version2 !== 0) length = number();
    if (tag === 0) cmap = [offset, length];
    offset += length;
  }
  const d = brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20))).subarray(cmap[0], cmap[0] + cmap[1]);
  const set = new Set();
  for (let i = 0; i < d.readUInt16BE(2); i++) {
    const o = d.readUInt32BE(8 + i * 8), format = d.readUInt16BE(o);
    if (format === 12) for (let k = 0; k < d.readUInt32BE(o + 12); k++) { const q = o + 16 + k * 12; for (let c = d.readUInt32BE(q); c <= d.readUInt32BE(q + 4); c++) set.add(c); }
    if (format === 4) { const n = d.readUInt16BE(o + 6) / 2; for (let k = 0; k < n; k++) for (let c = d.readUInt16BE(o + 16 + n * 2 + k * 2); c <= d.readUInt16BE(o + 14 + k * 2) && c < 65535; c++) set.add(c); }
  }
  return set;
}
const inFont = fontCharacters('fonts/huninn-app.woff2');
const missing = [...characters()].filter((c) => c.codePointAt(0) > 0x2e7f && !inFont.has(c.codePointAt(0)));
ok(!missing.length, `These characters are not in the small Chinese font: ${missing.join(' ')}. Run: node tools/subset-font.mjs`);

// Public repository: only relative addresses, no network calls
for (const f of appFiles().filter((x) => /\.(js|css|html|json)$/.test(x))) for (const m of text(f).matchAll(/https?:\/\/[^\s"'`)]+/g)) ok(m[0].startsWith('http://www.w3.org/'), `${f} has an outside address: ${m[0]}`);

const soon = stories.filter((s) => !s.ready).length;
console.log(`${stories.length - soon} story is ready, ${soon} say "Coming soon".`);
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; } else console.log('Everything is right.');
