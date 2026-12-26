// Pattern path: walk to the goal, always onto the picture that comes next in the pattern.
import { el, art, icon, isWide, thing } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import * as make from './generate.js';
import { choiceCard, tilt } from './choices.js';

const build = (b) => make.path(b.seed, b.level, b.device);
/** The roads between the circles, as a drawing. */
export function roads(m, x, y, thick) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${m.cols * x} ${m.rows * y}`);
  svg.setAttribute('aria-hidden', 'true');
  const at = (i) => [(i % m.cols + 0.5) * x, (Math.floor(i / m.cols) + 0.5) * y];
  svg.innerHTML = `<path d="${m.roads.map(([a, b]) => `M${at(a)}L${at(b)}`).join('')}" stroke="#D9B577" stroke-width="${thick}" stroke-linecap="round"/>`;
  return svg;
}

export default function path({ board, full, say, save, done, right, wrong }) {
  const m = build(board);
  const words = full.path;
  const name = (i) => pick(words.items[m.items[i]]);
  const walked = () => m.walk.slice(0, board.state.n + 1);
  board.state.n ??= 0;
  const near = (a, b) => m.roads.some((e) => e.includes(a) && e.includes(b));
  let tried = -1; // the circle under the finger, so it counts once
  function step(i) {
    if (board.finished || walked().includes(i)) return;
    const want = m.walk[board.state.n + 1];
    if (i === want) {
      board.state.n++;
      board.tries = 0;
      circles.forEach((c) => c.classList.remove('wrong', 'show'));
      right();
      paint();
      if (board.state.n === m.walk.length - 1) done(pick(words.done)); else { save(); say(t('pathGood')); }
      return;
    }
    tilt(circles, circles[i]);
    if (wrong(t(near(m.walk[board.state.n], i) ? 'pathWrong' : 'pathRoad'))) show();
  }
  const show = () => circles[m.walk[board.state.n + 1]].classList.add('show');
  const circles = m.items.map((k, i) => choiceCard(name(i), () => step(i), art(words.items[k].art)));
  const paint = () => circles.forEach((c, i) => {
    const on = walked().includes(i);
    c.classList.toggle('right', on);
    c.classList.toggle('lit', on || i === m.walk[m.walk.length - 1]);
  });
  paint();
  if (board.tries >= 3 && !board.finished) show();
  const goal = art(words.goal.art, 'goalpicture', pick(words.goal));
  const field = el('div', { class: 'pathfield' });
  // A finger can also be drawn along the road.
  const circleAt = (e) => circles.findIndex((c) => { const b = c.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < b.width * 0.42; });
  field.addEventListener('pointerdown', (e) => { tried = circleAt(e); try { e.target.releasePointerCapture(e.pointerId); } catch { /* no capture */ } });
  field.addEventListener('pointermove', (e) => {
    if (!e.buttons || board.finished) return;
    const i = circleAt(e);
    if (i < 0 || i === tried) return;
    tried = i;
    if (near(m.walk[board.state.n], i)) step(i);
  });
  const pattern = m.pattern.map((k) => words.items[k]);
  return {
    ask: words.ask,
    message: board.finished ? pick(words.done) : t('pathStart', { w: listOf(pattern.map((x) => pick(x))) }),
    node: el('div', { class: 'pathset' },
      el('div', { class: `patternline path${m.pattern.length + 1}` }, pattern.map((x, i) => [i > 0 && icon('next'), art(x.art, '', pick(x))]), el('strong', {}, t('repeat'))), field),
    mounted(w, h) {
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      const wide = isWide();
      const strip = field.previousElementSibling;
      const x = Math.min(w / m.cols, 170 * unit);
      const y = Math.min((h - strip.offsetHeight - parseFloat(getComputedStyle(strip).marginBottom)) / m.rows, (wide ? 122 : 92) * unit);
      const size = Math.min((wide ? 96 : 64) * unit, x * 0.9, y * 0.9);
      field.style.width = x * m.cols + 'px';
      field.style.height = y * m.rows + 'px';
      field.replaceChildren(roads(m, x, y, size * 0.146), ...circles, goal);
      circles.forEach((c, i) => {
        Object.assign(c.style, { left: (i % m.cols + 0.5) * x - size / 2 + 'px', top: (Math.floor(i / m.cols) + 0.5) * y - size / 2 + 'px', width: size + 'px', height: size + 'px' });
        c.style.setProperty('--more', Math.min(0, (size - Math.min(x, y)) / 2) + 'px');
      });
      Object.assign(goal.style, { width: size * 0.6 + 'px', height: size * 0.6 + 'px', left: Math.min((m.cols - 0.5) * x + size * 0.13, m.cols * x - size * 0.6 + 4 * unit) + 'px', top: (m.rows - 0.5) * y + size * 0.02 + 'px' });
    },
    hint: () => say(t('pathStart', { w: listOf(pattern.map((x) => pick(x))) })),
  };
}
path.key = (b, full) => [build(b), full.path.items.map((x) => x.art)];
/** "Oil, bandage, coins": the first letter is large in English. */
export function listOf(names) {
  const line = names.join(t('listComma'));
  return getLang() === 'en' ? line[0].toUpperCase() + line.slice(1) : line;
}
