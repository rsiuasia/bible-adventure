import { el, art, isWide } from '../ui.js';
import { t, pick } from '../i18n.js';
import * as make from './generate.js';
import { choiceCard, tilt } from './choices.js';

// Columns and tallest row for each number of cards, on a wide and a tall screen.
export const shape = { wide: { 6: [3, 19.6], 8: [4, 19.6], 9: [3, 14.4], 12: [4, 14.4], 16: [4, 10.5] }, tall: { 6: [2, 10.4], 8: [2, 7.8], 9: [3, 10.4], 12: [3, 7.8], 16: [4, 7.8] } };

/** The set of nearly equal pictures. A story file can name its own. */
export const pictures = (full) => full.match.pictures || { prefix: 'i_sheep', kinds: make.sheep };

export default function match({ board, full, say, save, done, right, wrong }) {
  const words = full.match;
  const { prefix, kinds } = pictures(full);
  const b = make.match(board.seed, board.level, kinds);
  const found = (board.state.found ??= []);
  const [cols, row] = shape[isWide() ? 'wide' : 'tall'][b.cards.length];
  const left = () => b.find - found.length;
  const message = () => {
    if (!left()) return pick(words.done[b.find]);
    if (!found.length) return pick(words.like[b.find]);
    return pick((found.length === 1 && words.first[left()]) || words.left[left()]);
  };
  const cards = b.cards.map((k, i) => {
    const node = choiceCard(t('choice', { n: i + 1 }), () => {
      if (board.finished || found.includes(i)) return;
      if (k !== b.target) {
        tilt(cards, node);
        const change = [...k].findIndex((c, j) => c !== b.target[j]);
        if (wrong(pick(words.hints[change]))) show();
        return;
      }
      found.push(i);
      cards.forEach((x) => x.classList.remove('wrong'));
      node.classList.remove('show');
      node.classList.add('right');
      right();
      if (left()) { save(); say(message()); } else done(message());
    }, art(prefix + k));
    if (found.includes(i)) node.classList.add('right');
    return node;
  });
  const show = () => cards.forEach((c, i) => { if (b.cards[i] === b.target && !found.includes(i)) c.classList.add('show'); });
  if (board.tries >= 3 && !board.finished) show();
  return {
    ask: words.ask[b.find],
    message: message(),
    node: el('div', { class: 'matchset', style: 'display:contents' },
      el('div', { class: 'like' }, art(prefix + b.target), el('strong', {}, pick(words.like[b.find]))),
      el('div', { class: 'herd', style: `grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:minmax(0,${row}rem);flex:0 1 ${Math.ceil(b.cards.length / cols) * row + (Math.ceil(b.cards.length / cols) - 1) * (isWide() ? 1.4 : 0.8)}rem` }, cards)),
    hint: () => say(t('allMatchHint')),
  };
}
match.key = (b, full) => make.match(b.seed, b.level, pictures(full).kinds);
