// Makes boards from a seed. No screen code here, so tools/validate.mjs can test it.
import { rng } from '../rng.js';

export const mazeSize = {
  ipad: { 1: [7, 6], 2: [10, 8], 3: [12, 10], 4: [14, 12], 5: [17, 14] },
  iphone: { 1: [6, 7], 2: [8, 10], 3: [9, 11], 4: [10, 12], 5: [11, 14] },
};
export const matchSize = { 1: [6, 1], 2: [8, 2], 3: [9, 2], 4: [12, 3], 5: [16, 4] };
// Each sheep: dark face, bell, scarf, spots. Only these ten are drawn.
export const sheep = ['0000', '0010', '0100', '0101', '1000', '1001', '1010', '1011', '1100', '1101'];

const N = 1, E = 2, S = 4, W = 8;
export const moves = [[N, 0, -1, S], [E, 1, 0, W], [S, 0, 1, N], [W, -1, 0, E]];
/** open[i] holds the open sides of square i. Every maze has exactly one path between two squares. */
export function maze(seed, [cols, rows]) {
  const r = rng(seed);
  for (;;) {
    const open = new Array(cols * rows).fill(0);
    const seen = new Array(cols * rows).fill(false);
    const stack = [0];
    seen[0] = true;
    while (stack.length) {
      const at = stack[stack.length - 1];
      const x = at % cols, y = (at / cols) | 0;
      const ways = moves.filter(([, dx, dy]) => x + dx >= 0 && x + dx < cols && y + dy >= 0 && y + dy < rows && !seen[at + dx + dy * cols]);
      if (!ways.length) { stack.pop(); continue; }
      const [side, dx, dy, back] = r.pick(ways);
      const to = at + dx + dy * cols;
      open[at] |= side;
      open[to] |= back;
      seen[to] = true;
      stack.push(to);
    }
    const m = { cols, rows, open, start: 0, goal: cols * rows - 1 };
    const steps = route(m, m.start, m.goal).length;
    // Not too direct, and not a walk through every square.
    if (steps >= (cols + rows) * 1.4 && steps <= cols * rows * 0.75) return m;
  }
}
/** The squares from one square to another, both included. */
export function route(m, from, to) {
  const before = new Map([[from, -1]]);
  const queue = [from];
  while (queue.length) {
    const at = queue.shift();
    if (at === to) break;
    for (const [side, dx, dy] of moves) {
      const n = at + dx + dy * m.cols;
      if (m.open[at] & side && !before.has(n)) { before.set(n, at); queue.push(n); }
    }
  }
  const path = [];
  for (let at = to; at !== -1 && at !== undefined; at = before.get(at)) path.unshift(at);
  return path;
}
export const difference = (a, b) => [...a].filter((c, i) => c !== b[i]).length;
/** Pictures that match the target, and others with one or two small changes. */
export function match(seed, level, kinds = sheep) {
  const r = rng(seed);
  const [count, find] = matchSize[level];
  const target = r.pick(kinds);
  const near = r.shuffle(kinds.filter((k) => difference(k, target) === 1 || difference(k, target) === 2));
  const wrong = [];
  while (wrong.length < count - find) wrong.push(near[wrong.length % near.length]);
  return { target, find, cards: r.shuffle([...Array(find).fill(target), ...wrong]) };
}
/** A short name for a board, to be sure the same one is not used twice. */
export function boardKey(board) {
  let h = 2166136261;
  for (const c of JSON.stringify(board)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

/** The board for the class: always the same one, so every iPad in class shows it. */
export function classBoard(id, season, name, level, device) {
  let seed = 2166136261;
  for (const c of `class.${id}.${season}.${name}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return { seed: seed >>> 0, level, device, tries: 0, finished: false, state: {}, written: level === season + 1, key: null };
}

/** The words of Missing letter in the order of the board, and the letters that are missing. */
export function missing(full, seed, level, season, lang) {
  const help = level - season - 1;
  const r = rng(seed);
  let words = r.shuffle(full.missing[lang][season].words);
  if (help < 0) words = words.slice(0, -1); // Easier: one word fewer
  // Harder: the middle letter is missing, and later two letters in each word.
  // A word of two characters always keeps one, with more characters to choose from.
  const middle = help > 0 && level === 3 && lang === 'en';
  const gaps = words.flatMap((w, row) => {
    const n = [...w.word].length;
    const places = middle ? [Math.floor((n - 1) / 2)] : help > 0 && n > 2 ? [w.gap, (w.gap + n - 1) % n] : [w.gap];
    return places.sort((a, b) => a - b).map((at) => ({ row, at, letter: [...w.word][at] }));
  });
  return { words, gaps, middle, help, r };
}

/** Three sums at one level. "words" says which written question the numbers go into. */
export function sums(seed, level) {
  const r = rng(seed);
  const all = [];
  if (level <= 2) {
    const [low, high] = level === 1 ? [2, 5] : [6, 10];
    for (let total = low; total <= high; total++) for (let a = 1; a < total; a++) if (level === 1 || (a > 1 && total - a > 1)) all.push([a, total - a]);
  } else if (level === 3) {
    for (let a = 11; a <= 18; a++) for (let b = a - 9; b <= 9; b++) all.push([a, -b]);
  } else if (level === 5) {
    for (let a = 10; a <= 15; a++) for (let b = 10; b <= 15; b++) all.push([a, b]);
  } else {
    for (let a = 5; a <= 9; a++) for (let b = 5; b <= 9; b++) for (let c = 3; c <= 9; c++) if (a + b <= 20 && a + b - c > 2) all.push([a, b, -c]);
  }
  return r.shuffle(all).slice(0, 3).map((terms, i) => ({ terms, answer: terms.reduce((x, y) => x + y, 0), words: i }));
}
/** Three scales: the left side, what is on the right side, and what is missing there. */
export function balance(seed, level) {
  const r = rng(seed);
  const all = [];
  if (level <= 2) {
    const [low, high] = level === 1 ? [2, 5] : [5, 10];
    for (let total = low; total <= high; total++) for (let right = 1; right < total; right++) all.push({ left: [total], right });
  } else if (level === 3) {
    for (let a = 3; a <= 9; a++) for (let b = 3; b <= 9; b++) if (a + b >= 10 && a + b <= 13) for (let right = 6; right <= 9; right++) if (right !== a && right !== b && a + b - right > 1) all.push({ left: [a, b], right });
  } else if (level === 5) {
    // 3 × 5 = 20 − ?: the right side has too many.
    for (let times = 2; times <= 5; times++) for (let a = 2; a <= 5; a++) for (let right = 10; right <= 20; right++) if (times * a >= 6 && right - times * a >= 2 && right - times * a <= 9) all.push({ left: Array(times).fill(a), right, take: true });
  } else {
    for (let a = 3; a <= 5; a++) for (let right = 5; right < a * 3 - 1; right++) if (a * 3 - right < 10) all.push({ left: [a, a, a], right });
  }
  return r.shuffle(all).slice(0, 3).map((x) => ({ ...x, answer: Math.abs(x.left.reduce((m, n) => m + n, 0) - x.right) }));
}
/** Four numbers in a row. The right one can stand in any place. */
export function numbers(seed, n, answer) {
  const start = Math.max(1, answer - rng(seed + n * 977).int(4));
  return [0, 1, 2, 3].map((i) => start + i);
}

const cellsOf = (w) => [...w.word].map((c, i) => [w.row + (w.down ? i : 0), w.col + (w.down ? 0 : i), c]);
export const joined = (list) => {
  const seen = new Set([0]);
  for (let grew = true; grew;) {
    grew = false;
    list.forEach((w, i) => {
      if (seen.has(i)) return;
      const mine = new Set(cellsOf(w).map((c) => c[0] + ',' + c[1]));
      if ([...seen].some((j) => cellsOf(list[j]).some((c) => mine.has(c[0] + ',' + c[1])))) { seen.add(i); grew = true; }
    });
  }
  return seen.size === list.length;
};
/** The squares of a crossword. "help" is -1 for Easier, 0 for Just right and 1 for Harder. */
export function crossword(words, written, help) {
  let list = words.map((w, i) => ({ ...w, i }));
  if (help < 0) for (let i = list.length - 1; i > 0; i--) { const less = list.filter((_, j) => j !== i); if (joined(less)) { list = less; break; } }
  const cells = new Map();
  list.forEach((w, n) => cellsOf(w).forEach(([row, col, letter], i) => {
    const key = row + ',' + col;
    const c = cells.get(key) || { row, col, letter, numbers: [], word: n, clash: false };
    if (c.letter !== letter) c.clash = true;
    if (i === 0) c.numbers.push(n + 1);
    cells.set(key, c);
  }));
  let blanks = written.filter(([row, col]) => cells.has(row + ',' + col)).map(([row, col]) => cells.get(row + ',' + col));
  // Easier fills in one letter more. Harder takes letters away, up to ten.
  if (help < 0) blanks = blanks.filter((c, i) => blanks.findIndex((d) => d.word === c.word) === i);
  if (help > 0) for (const c of cells.values()) if (!c.numbers.length && !blanks.includes(c) && blanks.length < 10) blanks.push(c);
  blanks.sort((a, b) => a.word - b.word || a.row - b.row || a.col - b.col);
  const all = [...cells.values()];
  const top = Math.min(...all.map((c) => c.row)), left = Math.min(...all.map((c) => c.col));
  all.forEach((c) => { c.row -= top; c.col -= left; });
  return { words: list, cells: all, blanks, rows: Math.max(...all.map((c) => c.row)) + 1, cols: Math.max(...all.map((c) => c.col)) + 1 };
}

/** Pattern path: columns, rows and the pattern. The numbers are places in the list of pictures. */
export const pathSize = { 1: [4, 3, [0, 1]], 2: [4, 4, [0, 1, 2]], 3: [5, 4, [0, 1, 2]], 4: [6, 5, [0, 1, 2]], 5: [6, 6, [0, 0, 1, 2]] };
/** At every step, exactly one road leads to the picture that comes next. */
export function path(seed, level, device) {
  const r = rng(seed);
  const [long, short, pattern] = pathSize[level];
  const [cols, rows] = device === 'ipad' ? [long, short] : [short, long];
  const count = cols * rows;
  const near = (i) => moves.map(([, dx, dy]) => [(i % cols) + dx, Math.floor(i / cols) + dy]).filter(([x, y]) => x >= 0 && x < cols && y >= 0 && y < rows).map(([x, y]) => y * cols + x);
  for (;;) {
    // A walk that never comes back to the same circle.
    const walk = [0];
    while (walk[walk.length - 1] !== count - 1) {
      const ways = near(walk[walk.length - 1]).filter((n) => !walk.includes(n));
      if (!ways.length) break;
      walk.push(r.pick(ways));
    }
    if (walk[walk.length - 1] !== count - 1 || walk.length < cols + rows - 1 || walk.length > Math.max(cols + rows - 1, count * 0.7)) continue;
    const items = Array(count);
    walk.forEach((i, k) => { items[i] = pattern[k % pattern.length]; });
    const kinds = Math.max(...pattern) + 1;
    /** True when this road would be a second right way. */
    const wrongWay = (a, b) => {
      const k = walk.indexOf(a);
      return k >= 0 && k < walk.length - 1 && b !== walk[k + 1] && !walk.slice(0, k).includes(b) && items[b] === pattern[(k + 1) % pattern.length];
    };
    for (let i = 0; i < count; i++) if (items[i] === undefined) {
      const bad = (x) => { items[i] = x; return near(i).filter((n) => wrongWay(n, i)).length; };
      const list = r.shuffle([...Array(kinds).keys()]).map((x) => [bad(x), x]);
      items[i] = list.reduce((a, b) => (b[0] < a[0] ? b : a))[1];
    }
    const roads = [];
    let closed = 0;
    for (let a = 0; a < count; a++) for (const b of near(a)) if (a < b) { if (wrongWay(a, b) || wrongWay(b, a)) closed++; else roads.push([a, b]); }
    // Most roads stay open, and no circle stands alone.
    if (closed > (roads.length + closed) * 0.35 || !items.every((_, i) => roads.some((e) => e.includes(i)))) continue;
    return { cols, rows, pattern, items, roads, walk };
  }
}

/** What comes next: the pattern, how many pictures stand in a row, and where one may be missing. */
export const nextRule = {
  1: { pattern: 'ABB', length: 6, holes: [5], gaps: 1 },
  2: { pattern: 'ABC', length: 6, holes: [5], gaps: 1 },
  3: { pattern: 'AABB', length: 8, holes: [7], gaps: 1 },
  4: { pattern: 'ABC', length: 7, holes: [3, 4, 5, 6], gaps: 2 },
  5: { pattern: 'ABABBABBB', length: 9, holes: [5, 6, 7, 8], gaps: 1, groups: [2, 3, 4] },
};
/** Three rows. Each has its own order, so no row gives away another. */
export function next(seed, level) {
  const r = rng(seed);
  const rule = nextRule[level];
  const letters = new Set(rule.pattern).size;
  const orders = [0, 1, 2].flatMap((a) => [0, 1, 2].flatMap((b) => [0, 1, 2].map((c) => [a, b, c]))).filter((x) => new Set(x).size === 3).map((x) => x.slice(0, letters)).filter((x, i, all) => all.findIndex((y) => String(y) === String(x)) === i);
  const rows = r.shuffle(orders).slice(0, 3).map((order) => {
    const items = Array.from({ length: rule.length }, (_, i) => order[rule.pattern.charCodeAt(i % rule.pattern.length) - 65]);
    const gaps = r.shuffle(rule.holes).slice(0, rule.gaps).sort((a, b) => a - b);
    return { items, gaps, order };
  });
  return { rows, choices: r.shuffle([0, 1, 2]), groups: rule.groups || null, period: rule.pattern.length };
}

/** Word search: squares on each side, and how many words. Levels 4 and 5 also go down. */
export const wordSize = { 1: [4, 2], 2: [5, 3], 3: [6, 4], 4: [8, 6], 5: [9, 7] };
const others = { en: [...'bcdfghjkmpqvwxyz'], zh: [...'布瓜傘鼓窗筆鏡帽梯箏碗'] };
/** The written words that fit at this level. */
export const wordsFor = (words, level) => words.filter((w) => [...w].length >= 2 && [...w].length <= wordSize[level][0]);
export function wordsearch(seed, level, words, lang) {
  const r = rng(seed);
  const [size, most] = wordSize[level];
  const fit = wordsFor(words, level);
  for (let turn = 0; ; turn++) {
    const list = r.shuffle(fit).slice(0, most);
    const grid = Array(size * size).fill('');
    const spots = [];
    // Long words first: they are the hardest to place.
    for (const word of [...list].sort((a, b) => [...b].length - [...a].length)) {
      const n = [...word].length;
      const ways = [];
      for (const down of level >= 4 ? [false, true] : [false]) for (let a = 0; a < size; a++) for (let b = 0; b + n <= size; b++) {
        const cells = [...word].map((_, i) => (down ? (b + i) * size + a : a * size + b + i));
        if (cells.every((c, i) => !grid[c] || grid[c] === [...word][i])) ways.push({ word, down, cells });
      }
      if (!ways.length) break;
      // Both directions are used, when there are two.
      const down = r.int(2) === 1;
      const best = ways.filter((x) => x.down === down);
      const spot = r.pick(best.length ? best : ways);
      spot.cells.forEach((c, i) => { grid[c] = [...word][i]; });
      spots.push(spot);
    }
    if (spots.length < list.length) continue;
    const used = new Set(list.join(''));
    const free = others[lang].filter((c) => !used.has(c));
    grid.forEach((c, i) => { if (!c) grid[i] = r.pick(free.filter((x) => x !== grid[i - 1] && x !== grid[i - size])); });
    if (level >= 4 && turn < 60 && new Set(spots.map((x) => x.down)).size < 2) continue;
    if (list.every((w) => places(grid, size, w).length === 1)) return { size, grid, words: list.map((w) => spots.find((x) => x.word === w)) };
  }
}
/** Every place where a word can be read, in any straight direction. */
export function places(grid, size, word) {
  const letters = [...word];
  const found = [];
  const squares = new Set(); // a word like "noon" reads the same from both ends
  for (let i = 0; i < grid.length; i++) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const x = (i % size) + dx * (letters.length - 1), y = Math.floor(i / size) + dy * (letters.length - 1);
    if (x >= 0 && x < size && y >= 0 && y < size && letters.every((c, k) => grid[i + k * (dx + dy * size)] === c)) {
      const ends = [i, i + (letters.length - 1) * (dx + dy * size)].sort((a, b) => a - b).join();
      if (!squares.has(ends)) { squares.add(ends); found.push([i, dx, dy]); }
    }
  }
  return found;
}

/** Written games: how many things at each level. A story may hold fewer; then all of them are shown. */
export const changeCount = { 1: 3, 2: 4, 3: 5, 4: 6, 5: 8 };
export const pairCount = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };
/** Word and picture: the cards and the words, each in its own order. */
export function pairs(seed, level, list) {
  const r = rng(seed);
  const cards = r.shuffle(list).slice(0, pairCount[level]);
  return { cards, words: r.shuffle(cards) };
}
