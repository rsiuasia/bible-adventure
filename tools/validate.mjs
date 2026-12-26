// Checks the app and its content, and says in plain words what is wrong.
import { readFileSync, existsSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
import { join } from 'node:path';
import { root, text, json, walk, appFiles, characters } from './files.mjs';
import { swFiles } from './build.mjs';
import * as make from '../js/games/generate.js';

const problems = [];
const waiting = { 2: [], 3: [] }; // stories that would stop a child from finishing that season
let list = problems; // where a problem is written down
const fail = (m) => list.push(m);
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

/** Runs one check. When content is not there at all, it says which part is missing. */
const part = (name, check) => { try { check(); } catch { fail(`${name}: this part is missing or not complete.`); } };
const both = (x) => !!(x?.en && x?.zh);
const langs = ['en', 'zh'];

/** One check for each game. "f" is the story file, "seasons" the seasons that must be there. */
const checks = {
  maze(f, name) {
    ok(both(f.maze.ask) && both(f.maze.done), `${name} needs "ask" and "done" in both languages.`);
    picture(f.maze.start, name); picture(f.maze.goal, name);
  },
  match(f, name) {
    const m = f.match;
    const own = m.pictures;
    ok(own || m.set === 'sheep', `${name} needs "pictures", because it does not use the sheep.`);
    for (const n of [1, 2, 3, 4]) ok(both(m.ask[n]) && both(m.like[n]) && both(m.done[n]) && (n === 4 || both(m.left[n])) && (n > 2 || both(m.first[n])), `${name}: a line for ${n} is missing.`);
    ok(m.hints.length === 4 && m.hints.every(both), `${name} needs four hints in both languages.`);
    if (!own) return;
    for (const k of own.kinds) { ok(/^[01]{4}$/.test(k), `${name}: "${k}" must be four numbers, each 0 or 1.`); picture(own.prefix + k, name); }
    ok(both(f.lines?.allMatchHint), `${name} needs its own line "allMatchHint".`);
    ok(matchBoards(own.kinds), `${name}: these pictures do not give a right board every time.`);
  },
  odd(f, name, seasons) {
    for (const n of seasons) {
      const o = f.odd[n];
      ok(o.choices.filter((c) => c.name === o.answer).length === 1, `${name}, season ${n}: there must be one right answer.`);
      ok(langs.every((l) => o[l].ask && o[l].hint && o[l].yes), `${name}, season ${n}: a line is missing.`);
      for (const c of o.choices) {
        if (c.name !== o.answer) ok(c.why && c.whyZh, `${name}, season ${n}: "${c.name}" needs a reason in both languages.`);
        for (const x of c.art === 'friends' ? ['c_builder', 'c_ruth'] : [c.art]) picture(x, name);
      }
    }
  },
  path(f, name) {
    const x = f.path;
    ok(both(x.ask) && both(x.done) && both(x.goal), `${name} needs "ask", "goal" and "done" in both languages.`);
    ok(x.items.length === 3 && new Set(x.items.map((i) => i.art)).size === 3 && x.items.every(both), `${name} needs three different pictures with names.`);
    for (const i of [...x.items, x.goal]) picture(i.art, name);
  },
  next(f, name) {
    const { items } = f.next;
    ok(items.length === 3 && new Set(items.map((i) => i.art)).size === 3 && items.every(both), `${name} needs three different pictures with names.`);
    for (const i of items) picture(i.art, name);
  },
  differences(f, name, seasons) {
    for (const n of seasons) {
      const d = f.differences[n];
      const where = `${name}, season ${n}`;
      ok(both(d.ask) && langs.every((l) => d.ask[l].includes('{n}')) && both(d.done), `${where} needs "ask" (with {n} for the number) and "done" in both languages.`);
      ok(d.pictures.length === 2 && d.pictures.every((x) => both(x.alt)), `${where} needs two pictures with descriptions.`);
      for (const x of d.pictures) picture(x.art, where);
      ok(d.changes.length >= make.changeCount[n + 1], `${where} needs at least ${make.changeCount[n + 1]} changes.`);
      ok(d.changes.every((c) => both(c.name) && both(c.found) && c.r > 0 && c.x >= 0 && c.x <= 1180 && c.y >= 0 && c.y <= 590), `${where}: a change has no name, no line or no place in the picture.`);
      d.changes.forEach((a, i) => d.changes.slice(0, i).forEach((b) => ok(Math.hypot(a.x - b.x, a.y - b.y) >= 100, `${where}: "${a.name.en}" and "${b.name.en}" are too close together to tap.`)));
    }
  },
  sounds(f, name, seasons) {
    for (const l of langs) for (const n of seasons) {
      const set = f.sounds[l][n];
      ok(set.pictures.filter((x) => x.right).length >= 2, `${name}, season ${n}, ${l}: at least two pictures must be right.`);
      for (const x of set.pictures) { picture(artFile(x.art), name); ok(x.note, `${name}, season ${n}, ${l}: "${x.art}" needs a note.`); }
    }
  },
  missing(f, name, seasons) {
    for (const l of langs) for (const n of seasons) for (const w of f.missing[l][n].words) {
      picture(artFile(w.art), name);
      ok([...w.word][w.gap] && f.missing[l][n].tiles.includes([...w.word][w.gap]), `${name}, season ${n}, ${l}: the letter missing in "${w.word}" is not among the tiles.`);
    }
  },
  crossword(f, name, seasons) {
    for (const l of langs) for (const n of seasons) for (const help of [-1, 0, 1]) {
      const where = `${name}, season ${n}, ${l}`;
      const words = f.crossword[l][n];
      const g = make.crossword(words, f.crosswordBlanks[l][n], help);
      ok(g.cells.every((c) => !c.clash), `${where}: two words cross with different letters.`);
      ok(make.joined(g.words), `${where}: the words are not all joined.`);
      ok(g.blanks.length && f.crosswordBlanks[l][n].every(([row, col]) => words.some((w) => [...w.word].some((_, i) => w.row + (w.down ? i : 0) === row && w.col + (w.down ? 0 : i) === col))), `${where}: an empty square is outside the words.`);
      ok(g.words.every((w, i) => [...w.word].length > g.blanks.filter((b) => b.word === i).length), `${where}: a word has no letter to start with.`);
      for (const w of words) if (!/\s/.test(w.clue) && /^[a-z_0-9]+$/.test(w.clue)) picture(artFile(w.clue), where);
    }
  },
  wordsearch(f, name, seasons) {
    for (const l of langs) for (const n of seasons) {
      const where = `${name}, season ${n}, ${l}`;
      const words = f.wordsearch[l][n];
      ok(words.every((w) => (l === 'en' ? /^[a-z]+$/ : /^[\u4e00-\u9fff]+$/).test(w)), `${where}: use only ${l === 'en' ? 'small letters' : 'Chinese characters'}, with no spaces.`);
      ok(new Set(words).size === words.length && !words.some((a) => words.some((b) => a !== b && (b.includes(a) || b.includes([...a].reverse().join(''))))), `${where}: a word is there twice, or stands inside another word.`);
      let good = true;
      for (const level of [n, n + 1, n + 2]) {
        const [size, count] = make.wordSize[level];
        if (make.wordsFor(words, level).length < count) { good = false; fail(`${where}: it needs at least ${count} words with 2 to ${size} letters.`); }
      }
      if (good && !words.some((a) => words.some((b) => a !== b && b.includes(a)))) for (const level of [n, n + 1, n + 2]) wordBoards(words, l, level, where);
    }
  },
  wordpicture(f, name, seasons) {
    for (const n of seasons) {
      const set = f.wordpicture[n];
      ok(set.length >= make.pairCount[n + 1], `${name}, season ${n} needs at least ${make.pairCount[n + 1]} words with a picture.`);
      ok(set.every(both) && ['art', 'en', 'zh'].every((k) => new Set(set.map((x) => x[k])).size === set.length), `${name}, season ${n}: every picture needs its own word in both languages.`);
      for (const x of set) picture(x.art, name);
    }
  },
  sums(f, name, seasons) {
    if (f.count) picture(f.count, name); else fail(`${name} needs "count", the picture to count.`);
    if (f.count !== 'i_ewe') for (const k of ['sumsAsk', 'sumsStart', 'sumsWrong', 'countHint']) ok(both(f.lines?.[k]), `${name} does not count sheep, so it needs its own line "${k}".`);
    for (const n of seasons) {
      ok(f.sums[n].length === 3 && f.sums[n].every(both), `${name}, season ${n} needs 3 sums with a question in both languages.`);
      for (const q of f.sums[n]) ok(q.terms.reduce((a, b) => a + b, 0) === q.answer, `${name}: the sum ${q.terms} is not ${q.answer}.`);
    }
  },
  balance(f, name, seasons) {
    if (f.count !== 'i_ewe') for (const k of ['balanceAsk', 'balanceStart', 'balanceTake', 'scaleAlt']) ok(both(f.lines?.[k]), `${name} does not count sheep, so it needs its own line "${k}".`);
    for (const n of seasons) {
      ok(f.balance[n].length === 3, `${name}, season ${n} needs 3 scales.`);
      for (const q of f.balance[n]) ok(q.left.reduce((a, b) => a + b, 0) === q.right + q.answer, `${name}, season ${n}: ${q.left} is not ${q.right} + ${q.answer}.`);
    }
  },
};
const gameName = (g) => lines[{ missing: 'missingLetters', next: 'whatNext' }[g] || g].en;
const allGames = { picture: ['maze', 'path', 'match', 'odd', 'next', 'differences'], word: ['sounds', 'missing', 'wordsearch', 'crossword', 'wordpicture'], math: ['sums', 'balance'] };

/** 200 boards: every word can be found once, and only the words are there. */
function wordBoards(words, l, level, where) {
  for (let seed = 1; seed <= 200; seed++) {
    const m = make.wordsearch(seed * 7907, level, words, l);
    ok(m.grid.length === m.size ** 2 && m.grid.every(Boolean) && m.words.length === make.wordSize[level][1], `${where}, level ${level}: board ${seed} is not complete.`);
    ok(m.words.every((w) => make.places(m.grid, m.size, w.word).length === 1 && w.cells.map((c) => m.grid[c]).join('') === w.word), `${where}, level ${level}: board ${seed} does not have each word exactly once.`);
  }
}
function matchBoards(kinds) {
  for (const level of [1, 2, 3, 4, 5]) for (let seed = 1; seed <= 200; seed++) {
    const b = make.match(seed * 104729, level, kinds);
    const [count, find] = make.matchSize[level];
    if (b.cards.length !== count || b.cards.filter((c) => c === b.target).length !== find || !b.cards.every((c) => c === b.target || [1, 2].includes(make.difference(c, b.target)))) return false;
  }
  return true;
}

function checkStory(s, f, name) {
  const pages = f.pages || [];
  const seasons = [1, 2, 3].filter((n) => n === 1 || questions.some((q) => q.story === s.id && q.season === n));
  for (const d of ['ipad', 'iphone']) {
    picture(s.art.background[d], name);
    if (f.home) picture(f.home.picture[d], name);
    for (const p of pages) { picture(p.picture[d], `${name}, page ${p.page}`); if (p.background) picture(p.background[d], `${name}, page ${p.page}`); }
  }
  ok(both(s.message), `${name} needs its one-line message in stories.json, in both languages.`);
  if (f.icon) picture(f.icon, name); else fail(`${name} needs "icon", its picture on the map.`);
  ok(langs.every((l) => f.bible?.[l]?.book && f.bible[l].chapter && f.bible[l].verses), `${name} needs "bible": the book, chapter and verses in both languages.`);
  ok(pages.length >= 4 && pages.length <= 6, `${name} needs 4 to 6 pages.`);
  for (const p of pages) { ok(both(p.alt), `${name}, page ${p.page}: the picture needs a description.`); for (const l of langs) ok(p[l]?.text.includes(p[l].highlight), `${name}, page ${p.page}: the key word is not in the ${l} text.`); }
  for (const g of [...s.games.picture, ...s.games.word, ...s.games.math]) part(`${name}, ${gameName(g)}`, () => checks[g](f, `${name}, ${gameName(g)}`, seasons));
  for (const k of Object.keys(f.lines || {})) ok(lines[k] && both(f.lines[k]), `${name}: its own line "${k}" is not a line of the app, or a language is missing.`);
  for (const n of [1, 2, 3]) {
    const set = questions.filter((q) => q.story === s.id && q.season === n);
    if (n > 1 && !set.length) { waiting[n].push(s.id); continue; }
    ok(f.talk?.[n]?.en.do.length === 3 && f.talk[n].zh.do.length === 3, `${name}, Talk and do, season ${n} needs three things to do.`);
    ok(set.length === 5 && [1, 2, 3, 4, 5].every((k) => set.some((q) => q.number === k)), `${name}, season ${n} needs questions 1 to 5.`);
    for (const l of langs) ok(f.quizYes?.[n]?.[l].length === 5, `${name}, season ${n}: five explanations are needed (${l}).`);
    for (const q of set) {
      const at = `Question ${q.id}`;
      if (q.pageStory && !stories.some((x) => x.id === q.pageStory && x.ready)) ok(q.read?.en && q.read?.zh, `${at}: the page is in story ${q.pageStory}, which is not ready, so the question needs its own "read" text.`);
      ok(q.pageStory || pages.some((p) => p.page === q.page), q.page ? `${at}: page ${q.page} is not in the story.` : `${at} does not say which page to read again ("page").`);
      ok(q.kind === ['', 'story', 'story', 'story', 'others', 'self'][q.number], `${at}: the kind "${q.kind}" is in the wrong place.`);
      if (q.kind !== 'story') { if (q.picture) for (const d of ['ipad', 'iphone']) picture(q.picture[d], at); else fail(`${at} has no picture.`); ok(q.en.talk && q.zh.talk && q.alt?.en && q.alt?.zh, `${at} needs a talk line and a picture description.`); }
    }
  }
  const v = verses[s.id];
  if (!v) { fail(`${name} has no verse.`); return; }
  // Season 2: the two missing words stand in the verse once, and are among the choices.
  if (seasons.includes(2)) for (const l of langs) {
    const words = v[l].words || v[l].text.split(' ');
    ok(v[l].gaps?.length === 2 && v[l].gaps.every((w) => words.filter((x) => x === w).length === 1 && f.verseTiles?.[l].includes(w)), `${name}: the missing words of the verse for Season 2 are not right (${l}).`);
    ok(new Set(pages.map((p) => p[l].highlight)).size >= 3, `${name}: Season 2 needs at least three different key words on the pages (${l}).`);
    for (const p of pages) ok(p[l].text.split(p[l].highlight).length === 2, `${name}, page ${p.page}: the key word stands in the ${l} text more than once.`);
  }
}
const drafts = [];
for (const s of stories) {
  const name = `Story ${s.id} (${s.title.en})`;
  for (const [kind, count] of [['picture', 3], ['word', 3], ['math', 2]]) ok(s.games[kind].length === count && new Set(s.games[kind]).size === count && s.games[kind].every((g) => allGames[kind].includes(g)), `${name} needs ${count} different ${kind} games.`);
  for (const d of ['ipad', 'iphone']) if (s.ready) picture(s.art.scene[d], name);
  const file = `content/stories/${String(s.id).padStart(2, '0')}.json`;
  const there = existsSync(join(root, file));
  if (s.ready && !there) { fail(`${name} is marked ready, but ${file} is missing.`); continue; }
  if (s.ready) { checkStory(s, json(file), name); continue; }
  waiting[2].push(s.id); waiting[3].push(s.id);
  // A story that someone is still working on: say what it still needs. That is not a mistake.
  if (there) { const before = { 2: [...waiting[2]], 3: [...waiting[3]] }; list = []; checkStory(s, json(file), name); drafts.push([name, [...new Set(list)]]); list = problems; Object.assign(waiting, before); }
}
// Games to try in the preview: the same rules as in a story, with fewer changes in the tomb pictures
const samples = json('content/samples.json');
for (const { story, game } of samples.list) part(`Games to try, ${gameName(game)}`, () => checks[game](samples[story], `Games to try, ${gameName(game)}`, game === 'differences' ? [1] : [1, 2, 3]));
for (const [id, v] of Object.entries(verses)) {
  ok(v.en.parts.join(' ') === v.en.text && v.zh.parts.join('') === v.zh.text && (!v.zh.words || v.zh.words.join('') === v.zh.text), `Verse ${id}: the parts do not make the verse.`);
  for (const l of langs) ok(lines['version' + v[l].version], `Verse ${id}: the Bible version "${v[l].version}" has no name in app-text.json.`);
}

// Teacher mode: a lesson and the Season 1 answers for every story
const lessons = json('content/lessons.json');
for (const x of json('content/people.json')) ok(x.en && x.zh && /^c_\w+$/.test(x.art) && appFiles().includes(`art/${x.art}.webp`), `People in the stories: ${x.en || x.art} needs a name in both languages and a picture in art/.`);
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
ok(matchBoards(make.sheep), 'Find the match: a board has the wrong number of matches, or a picture that is too different.');
const same = (a, b) => String(a) === String(b);
for (const [level, [long, short]] of Object.entries(make.pathSize)) for (const device of ['ipad', 'iphone']) for (let seed = 1; seed <= 200; seed++) {
  const where = `Pattern path, ${device}, level ${level}: board ${seed}`;
  const m = make.path(seed * 7919, level, device);
  const count = long * short;
  ok(m.items.length === count && same([m.cols, m.rows], device === 'ipad' ? [long, short] : [short, long]) && m.walk[0] === 0 && m.walk[m.walk.length - 1] === count - 1 && new Set(m.walk).size === m.walk.length, `${where} has no walk from the start to the goal.`);
  const near = (i) => m.roads.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []));
  // At each step, one road and only one leads to the right picture.
  m.walk.slice(1).forEach((to, k) => ok(same(near(m.walk[k]).filter((i) => !m.walk.slice(0, k + 1).includes(i) && m.items[i] === m.pattern[(k + 1) % m.pattern.length]), [to]), `${where} does not have exactly one right step after step ${k}.`));
}
for (const [level, rule] of Object.entries(make.nextRule)) for (let seed = 1; seed <= 200; seed++) {
  const m = make.next(seed * 7919, level);
  const where = `What comes next, level ${level}: board ${seed}`;
  ok(m.rows.length === 3 && new Set(m.rows.map((r) => String(r.items))).size === 3 && same([...m.choices].sort(), [0, 1, 2]), `${where} does not have three different rows and choices.`);
  for (const row of m.rows) {
    const letter = (i) => rule.pattern[i % rule.pattern.length];
    ok(row.items.length === rule.length && row.gaps.length === rule.gaps, `${where} has a row with the wrong length.`);
    // The picture in the gap also stands somewhere else in the row, at the same place of the pattern.
    ok(row.gaps.every((g) => row.items.some((x, i) => !row.gaps.includes(i) && i < g && letter(i) === letter(g) && x === row.items[g])) && row.items.every((x, i) => row.items.every((y, k) => (x === y) === (letter(i) === letter(k)))), `${where} does not have one right answer.`);
  }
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

for (const [name, missingParts] of drafts) console.log(`${name} is not ready. ${missingParts.length ? 'It still needs:\n  ' + missingParts.join('\n  ') : 'Nothing is missing. After the church review, set "ready" to true.'}`);
const soon = stories.filter((s) => !s.ready).length;
console.log(`${stories.length - soon === 1 ? '1 story is' : stories.length - soon + ' stories are'} ready, ${soon} say "Coming soon".`);
for (const n of [2, 3]) if (waiting[n].length) console.log(`Season ${n} is not ready for ${waiting[n].length} stories, so nobody can finish it yet: ${waiting[n].join(', ')}.`);
if (problems.length) { console.error(problems.join('\n')); process.exitCode = 1; } else console.log('Everything is right.');
