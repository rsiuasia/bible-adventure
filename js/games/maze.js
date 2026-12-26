import { el, art } from '../ui.js';
import { t, pick } from '../i18n.js';
import * as make from './generate.js';
import { paintMaze } from './hedge.js';

const build = (b) => make.maze(b.seed, make.mazeSize[b.device][b.level]);

export default function maze({ board, full, say, save, done, right }) {
  const m = build(board);
  const words = full.maze;
  const trail = (board.state.trail ??= [m.start]);
  const box = el('div', { class: 'mazebox', role: 'img', 'aria-label': t('mazeBoard') });
  const floor = el('canvas');
  const top = el('canvas');
  const walker = art(words.start, 'walker');
  const goal = art(words.goal, 'goal');
  box.append(floor, top, goal, walker);
  let cell = 0, width = 0, height = 0, finger = null, dots = null, last = null;
  const middle = (i) => [cell / 4 + (i % m.cols + 0.5) * cell, cell / 4 + (Math.floor(i / m.cols) + 0.5) * cell];
  const head = () => trail[trail.length - 1];

  function draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const c = top.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    if (trail.length > 1) {
      c.lineCap = c.lineJoin = 'round';
      for (const [color, w] of [['#C4641C', 26 / 66], ['#FF9F1C', 22 / 66]]) {
        c.strokeStyle = color;
        c.lineWidth = cell * w;
        c.beginPath();
        trail.forEach((i, k) => c[k ? 'lineTo' : 'moveTo'](...middle(i)));
        c.stroke();
      }
      const [x, y] = middle(m.start);
      c.fillStyle = '#FFF';
      c.strokeStyle = '#C0451F';
      c.lineWidth = cell * 0.106;
      c.beginPath();
      c.arc(x, y, cell * 0.27, 0, 7);
      c.fill();
      c.stroke();
    }
    if (dots) for (const i of dots) {
      const [x, y] = middle(i);
      c.fillStyle = '#FFC94A';
      c.strokeStyle = '#452C20';
      c.lineWidth = cell * 0.035;
      c.beginPath();
      c.arc(x, y, cell * 0.12, 0, 7);
      c.fill();
      c.stroke();
    }
    const [x, y] = middle(head());
    walker.style.left = x + 'px';
    walker.style.top = y + 'px';
  }
  /** Moves toward a square. The path never crosses a hedge. */
  function toward(target) {
    const at = trail.indexOf(target);
    if (at >= 0) { if (at === trail.length - 1) return false; trail.length = at + 1; return true; }
    const way = make.route(m, head(), target);
    if (way.length > 4) return false; // a hedge is in between
    for (const i of way.slice(1)) {
      const seen = trail.indexOf(i);
      if (seen >= 0) trail.length = seen + 1; else trail.push(i);
      if (i === m.goal) break;
    }
    return true;
  }
  const point = (e) => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const square = ([x, y]) => {
    const cx = Math.min(m.cols - 1, Math.max(0, Math.floor((x - cell / 4) / cell)));
    const cy = Math.min(m.rows - 1, Math.max(0, Math.floor((y - cell / 4) / cell)));
    return cy * m.cols + cx;
  };
  function move(e) {
    if (e.pointerId !== finger || board.finished) return;
    const to = point(e);
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - last[0], to[1] - last[1]) / (cell / 3)));
    let changed = false;
    for (let i = 1; i <= steps && head() !== m.goal; i++) changed = toward(square([last[0] + ((to[0] - last[0]) * i) / steps, last[1] + ((to[1] - last[1]) * i) / steps])) || changed;
    last = to;
    if (!changed) return;
    dots = null;
    draw();
    if (head() === m.goal) { finger = null; right(); done(pick(words.done)); }
  }
  box.addEventListener('pointerdown', (e) => {
    if (finger !== null || board.finished) return;
    finger = e.pointerId;
    last = point(e);
    try { box.setPointerCapture(finger); } catch { /* the finger is already up */ }
  });
  box.addEventListener('pointermove', (e) => { for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) move(x); });
  const up = (e) => { if (e.pointerId === finger) { finger = null; save(); } };
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);

  return {
    ask: words.ask,
    message: board.finished ? pick(words.done) : t('mazeHelp'),
    node: box,
    mounted(w, h) {
      cell = Math.min(w / (m.cols + 0.5), h / (m.rows + 0.5));
      width = cell * (m.cols + 0.5);
      height = cell * (m.rows + 0.5);
      box.style.width = width + 'px';
      box.style.height = height + 'px';
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      top.width = Math.round(width * dpr);
      top.height = Math.round(height * dpr);
      walker.style.width = walker.style.height = cell * 1.27 + 'px';
      goal.style.width = goal.style.height = cell * 1.14 + 'px';
      const [x, y] = middle(m.goal);
      goal.style.left = x + 'px';
      goal.style.top = y + 'px';
      paintMaze(floor, m, cell, width, height, board.seed);
      draw();
    },
    hint() { dots = make.route(m, head(), m.goal).slice(1, 6); say(t('mazeHint')); draw(); },
  };
}
maze.key = (b) => build(b).open;
