// Spot the difference: tap what has changed, in the first or in the second picture.
import { el, art, icon, isWide } from '../ui.js';
import { t, pick } from '../i18n.js';
import * as make from './generate.js';

const W = 1180; // the places in the story file are measured on a picture this wide
export const changesAt = (set, level) => Math.min(make.changeCount[level], set.changes.length);

export default function differences({ board, full, season, level, say, save, done, right, wrong }) {
  const set = full.differences[season];
  const need = changesAt(set, level);
  const found = (board.state.found ??= []);
  const left = () => need - found.length;
  const more = () => t('more' + Math.min(left(), 7));
  const ask = pick(set.ask).replace('{n}', need);
  const show = () => rings[set.changes.findIndex((_, i) => !found.includes(i))].classList.add('show');
  const rings = set.changes.map((c) => el('span', { class: 'ring', role: 'img', 'aria-label': pick(c.name) }, icon('check')));
  function tap(e) {
    if (board.finished) return;
    const b = e.currentTarget.getBoundingClientRect();
    const k = b.width / W;
    const near = set.changes.map((c, i) => [Math.hypot(e.clientX - b.left - c.x * k, e.clientY - b.top - c.y * k), i]).sort((a, z) => a[0] - z[0])[0];
    const i = near[1];
    // A finger may be a little beside it.
    if (near[0] > Math.max(set.changes[i].r * k, 30)) { if (wrong(t('diffWrong'))) show(); return; }
    if (found.includes(i)) return;
    found.push(i);
    board.tries = 0;
    rings.forEach((r) => r.classList.remove('show'));
    paint();
    right();
    if (left()) { save(); say(`${pick(set.changes[i].found)} ${more()}`); } else done(pick(set.done));
  }
  const picture = (n, inside) => el('div', { class: 'scene2', onclick: tap }, art(set.pictures[n].art, '', pick(set.pictures[n].alt)), set.pictures[n].label && el('strong', {}, pick(set.pictures[n].label)), inside);
  const paint = () => rings.forEach((r, i) => r.classList.toggle('on', found.includes(i)));
  paint();
  if (board.tries >= 3 && !board.finished) show();
  return {
    ask: { en: ask, zh: ask },
    message: board.finished ? pick(set.done) : found.length ? `${pick(set.changes[found[found.length - 1]].found)} ${more()}` : t('diffStart'),
    node: el('div', { class: 'diffset' }, picture(0), picture(1, rings)),
    mounted(w, h) {
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      const gap = 16 * unit;
      const width = Math.min((isWide() ? 590 : 334) * unit, w, (h - gap) * 1);
      set.changes.forEach((c, i) => {
        const r = Math.max((c.r * width) / W, 18 * unit);
        Object.assign(rings[i].style, { left: (c.x * width) / W - r + 'px', top: (c.y * width) / W - r + 'px', width: r * 2 + 'px', height: r * 2 + 'px' });
      });
      rings[0].closest('.diffset').style.setProperty('--w', width + 'px');
    },
    hint: () => say(t('diffHint')),
  };
}
