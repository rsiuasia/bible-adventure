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
export function match(seed, level) {
  const r = rng(seed);
  const [count, find] = matchSize[level];
  const target = r.pick(sheep);
  const near = r.shuffle(sheep.filter((k) => difference(k, target) === 1 || difference(k, target) === 2));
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
