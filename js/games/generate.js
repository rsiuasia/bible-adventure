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
