// Checks the app and its content, and says in plain words what is wrong.
import { readFileSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { join } from 'node:path';
import { root, text, json, walk, appFiles, characters } from './files.mjs';
import { swFiles } from './build.mjs';
import * as make from '../js/games/generate.js';

const problems = [];
const waiting = { 2: [], 3: [] }; // stories that would stop a child from finishing that season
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
const questions = json('content/questions.json');
const artFile = (n) => (n === 'lost' ? 'i_sheep1000' : /^[a-z]_/.test(n) ? n : 'i_' + n);
const picture = (n, where) => ok(existsSync(join(root, `art/${n}.webp`)), `${where}: the picture ${n}.webp is missing.`);
ok(stories.length === 41, 'There must be 41 stories.');
for (const s of stories) {
  const name = `Story ${s.id} (${s.title.en})`;
  ok(s.games.picture.length === 3 && s.games.word.length === 3 && s.games.math.length === 2, `${name} needs 3 picture, 3 word and 2 math games.`);
  if (!s.ready) { waiting[2].push(s.id); waiting[3].push(s.id); continue; }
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
  for (const l of ['en', 'zh']) for (const [n, set] of Object.entries(f.sounds[l])) {
    ok(set.pictures.filter((x) => x.right).length >= 2, `${name}, Beginning sounds, season ${n}, ${l}: at least two pictures must be right.`);
    for (const x of set.pictures) { picture(artFile(x.art), `${name}, Beginning sounds`); ok(x.note, `${name}, Beginning sounds, season ${n}, ${l}: "${x.art}" needs a note.`); }
  }
  for (const l of ['en', 'zh']) for (const [n, set] of Object.entries(f.missing[l])) for (const w of set.words) {
    picture(artFile(w.art), `${name}, Missing letter`);
    ok([...w.word][w.gap] && set.tiles.includes([...w.word][w.gap]), `${name}, Missing letter, season ${n}, ${l}: the letter missing in "${w.word}" is not among the tiles.`);
  }
  for (const l of ['en', 'zh']) for (const [n, list] of Object.entries(f.crossword[l])) for (const help of [-1, 0, 1]) {
    const where = `${name}, Crossword, season ${n}, ${l}`;
    const g = make.crossword(list, f.crosswordBlanks[l][n], help);
    ok(g.cells.every((c) => !c.clash), `${where}: two words cross with different letters.`);
    ok(make.joined(g.words), `${where}: the words are not all joined.`);
    ok(g.blanks.length && f.crosswordBlanks[l][n].every(([row, col]) => list.some((w) => [...w.word].some((_, i) => w.row + (w.down ? i : 0) === row && w.col + (w.down ? 0 : i) === col))), `${where}: an empty square is outside the words.`);
    ok(g.words.every((w, i) => [...w.word].length > g.blanks.filter((b) => b.word === i).length), `${where}: a word has no letter to start with.`);
    for (const w of list) if (!/\s/.test(w.clue) && /^[a-z_0-9]+$/.test(w.clue)) picture(artFile(w.clue), where);
  }
  for (const [n, list] of Object.entries(f.balance)) for (const q of list) ok(q.left.reduce((a, b) => a + b, 0) === q.right + q.answer, `${name}, Make it balance, season ${n}: ${q.left} is not ${q.right} + ${q.answer}.`);
  for (const n of [1, 2, 3]) {
    ok(f.sums[n].length === 3 && f.balance[n].length === 3, `${name}, season ${n} needs 3 sums and 3 scales.`);
    const set = questions.filter((q) => q.story === s.id && q.season === n);
    if (n > 1 && !set.length) { waiting[n].push(s.id); continue; }
    ok(f.odd[n] && f.balance[n] && ['en', 'zh'].every((l) => f.sounds[l][n] && f.crossword[l][n] && f.missing[l][n]), `${name}, season ${n}: a game has no content.`);
    ok(f.talk[n]?.en.do.length === 3 && f.talk[n]?.zh.do.length === 3, `${name}, Talk and do, season ${n} needs three things to do.`);
    ok(set.length === 5 && [1, 2, 3, 4, 5].every((k) => set.some((q) => q.number === k)), `${name}, season ${n} needs questions 1 to 5.`);
    for (const l of ['en', 'zh']) ok(f.quizYes[n]?.[l].length === 5, `${name}, season ${n}: five explanations are needed (${l}).`);
    for (const q of set) {
      const at = `Question ${q.id}`;
      if (q.pageStory && !stories.some((x) => x.id === q.pageStory && x.ready)) ok(q.read?.en && q.read?.zh, `${at}: the page is in story ${q.pageStory}, which is not ready, so the question needs its own "read" text.`);
      ok(q.pageStory || f.pages.some((p) => p.page === q.page), `${at}: page ${q.page} is not in the story.`);
      ok(q.kind === ['', 'story', 'story', 'story', 'others', 'self'][q.number], `${at}: the kind "${q.kind}" is in the wrong place.`);
      for (const l of ['en', 'zh']) ok(q[l]?.ask && new Set([q[l].answer, ...q[l].wrong]).size === 3, `${at}: it needs three different choices (${l}).`);
      if (q.kind !== 'story') { for (const d of ['ipad', 'iphone']) picture(q.picture[d], at); ok(q.en.talk && q.zh.talk && q.alt?.en && q.alt?.zh, `${at} needs a talk line and a picture description.`); }
    }
  }
  const v = verses[s.id];
  if (!v) { fail(`${name} has no verse.`); continue; }
  ok(v.en.parts.join(' ') === v.en.text, `${name}: the English verse parts do not make the verse.`);
  ok(!v.zh.words || v.zh.words.join('') === v.zh.text, `${name}: the Chinese verse words do not make the verse.`);
  // Season 2: the two missing words stand in the verse once, and are among the choices.
  for (const l of ['en', 'zh']) {
    const words = v[l].words || v[l].text.split(' ');
    ok(v[l].gaps?.length === 2 && v[l].gaps.every((w) => words.filter((x) => x === w).length === 1 && f.verseTiles?.[l].includes(w)), `${name}: the missing words of the verse for Season 2 are not right (${l}).`);
    const keys = new Set(f.pages.map((p) => p[l].highlight));
    ok(keys.size >= 3, `${name}: Season 2 needs at least three different key words on the pages (${l}).`);
    for (const p of f.pages) ok(p[l].text.split(p[l].highlight).length === 2, `${name}, page ${p.page}: the key word stands in the ${l} text more than once.`);
  }
  for (const l of ['en', 'zh']) ok(lines['version' + v[l].version], `${name}: the Bible version "${v[l].version}" has no name in app-text.json.`);
  ok(v.zh.parts.join('') === v.zh.text, `${name}: the Chinese verse parts do not make the verse.`);
}

// Teacher mode: a lesson and the Season 1 answers for every story
const lessons = json('content/lessons.json');
const sums = json('content/sums.json');
ok(lessons.steps.length === 6 && lessons.steps.reduce((at, x) => (x.at === at ? at + x.minutes : NaN), 0) === 45, 'The six steps of a lesson must fill 45 minutes, one after the other.');
for (const x of lessons.steps) ok(lines[x.name], `The lesson step "${x.name}" has no name in app-text.json.`);
const asked = new Set();
for (const q of questions) for (const l of ['en', 'zh']) {
  ok(q[l]?.ask && new Set([q[l].answer, ...q[l].wrong]).size === 3, `Question ${q.id} needs three different choices (${l}).`);
  ok(q.kind === 'story' || q[l]?.talk, `Question ${q.id} needs a talk line (${l}).`);
  const line = l + q[l]?.ask + q[l]?.answer;
  ok(!asked.has(line), `Question ${q.id} is in the app twice (${l}).`);
  asked.add(line);
}
for (const s of stories) {
  const name = `Story ${s.id} (${s.title.en})`;
  ok([1, 2, 3, 4, 5].every((n) => questions.filter((q) => q.story === s.id && q.season === 1 && q.number === n).length === 1), `${name} needs Season 1 questions 1 to 5 for the teacher.`);
  for (const l of ['en', 'zh']) {
    const x = lessons.stories[s.id]?.[l];
    ok(x && ['song', 'iceBreaker', 'craft', 'need', 'prayer', 'jesusLink', 'youngerChildren'].every((k) => x[k]), `${name}: the lesson outline is not complete (${l}).`);
    if (x?.steps) ok(x.steps.length === 6 && x.steps.every((y) => y.todo.length && y.say && y.younger && y.need), `${name}: the full lesson needs six complete steps (${l}).`);
  }
  if (s.ready) continue;
  for (const n of [1, 2, 3]) {
    ok(sums[s.id]?.sums[n].length === 3 && sums[s.id].sums[n].every((q) => q.terms.reduce((a, b) => a + b, 0) === q.answer), `${name}: the sums of season ${n} are not right.`);
    ok(sums[s.id]?.balance[n].length === 3 && sums[s.id].balance[n].every((q) => q.left.reduce((a, b) => a + b, 0) === q.right + q.answer), `${name}: the scales of season ${n} are not right.`);
  }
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
const sumRange = { 1: [1, 5], 2: [1, 10], 3: [2, 17], 4: [3, 17], 5: [20, 30] };
for (const level of [1, 2, 3, 4, 5]) for (let seed = 1; seed <= 200; seed++) {
  const set = make.sums(seed * 7907, level);
  ok(set.length === 3 && new Set(set.map((q) => String(q.terms))).size === 3, `Story sums, level ${level}: board ${seed} does not have three different sums.`);
  for (const [i, q] of set.entries()) {
    const total = q.terms.reduce((a, b) => a + b, 0);
    ok(total === q.answer && total >= sumRange[level][0] && total <= sumRange[level][1], `Story sums, level ${level}: ${q.terms} is outside the rule.`);
    ok(make.numbers(seed, i, q.answer).filter((n) => n === q.answer).length === 1, `Story sums, level ${level}: board ${seed} does not have one right answer.`);
  }
  const scales = make.balance(seed * 7901, level);
  ok(scales.length === 3 && new Set(scales.map((q) => JSON.stringify(q))).size === 3, `Make it balance, level ${level}: board ${seed} does not have three different scales.`);
  for (const [i, q] of scales.entries()) {
    ok(q.answer > 0 && q.left.reduce((a, b) => a + b, 0) === q.right + (q.take ? -q.answer : q.answer), `Make it balance, level ${level}: board ${seed} is wrong.`);
    ok(make.numbers(seed, i, q.answer).filter((n) => n === q.answer).length === 1, `Make it balance, level ${level}: board ${seed} does not have one right answer.`);
  }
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
for (const n of [2, 3]) if (waiting[n].length) console.log(`Season ${n} is not ready for ${waiting[n].length} stories, so nobody can finish it yet: ${waiting[n].join(', ')}.`);
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; } else console.log('Everything is right.');
