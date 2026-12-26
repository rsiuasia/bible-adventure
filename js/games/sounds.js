import { el, thing } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { rng } from '../rng.js';
import { choiceCard, tilt } from './choices.js';

export default function sounds({ board, full, season, level, say, save, done, right, wrong }) {
  // Each language has its own sounds, and its own unfinished game.
  const words = full.sounds[getLang()][season];
  const mine = (board.state[getLang()] ??= { found: [] });
  const r = rng(board.seed);
  let list = words.pictures;
  const example = list.find((x) => x.right); // the guide has already named this one
  if (level < season + 1) { const drop = r.pick(list.filter((x) => !x.right)); list = list.filter((x) => x !== drop); }
  list = r.shuffle(list);
  const need = list.filter((x) => x.right).length;
  const isFound = (x) => board.finished || x === example || mine.found.includes(x.art);
  const cards = list.map((x, i) => {
    const node = choiceCard(t('choice', { n: i + 1 }), () => {
      if (board.finished || isFound(x)) return;
      if (!x.right) { tilt(cards, node); if (wrong(x.note)) show(); return; }
      mine.found.push(x.art);
      cards.forEach((c) => c.classList.remove('wrong'));
      node.classList.remove('show');
      node.classList.add('right');
      right();
      if (list.filter(isFound).length < need) { save(); say(x.note); } else done(words.done);
    }, thing(x.art));
    if (x.right && isFound(x)) node.classList.add('right');
    return node;
  });
  const show = () => cards.forEach((c, i) => { if (list[i].right && !isFound(list[i])) c.classList.add('show'); });
  if (board.tries >= 3 && !board.finished) show();
  return {
    ask: { en: t('soundsAsk', { s: words.sound }), zh: t('soundsAsk', { s: words.sound }) },
    message: board.finished ? words.done : words.start,
    node: el('div', { class: 'soundset' }, el('div', { class: 'soundtile' }, words.sound), el('div', { class: `soundcards c${list.length}` }, cards)),
    hint: () => say(t('soundsHint')),
  };
}
