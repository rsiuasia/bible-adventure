import { el, thing, button } from '../ui.js';
import { t, getLang } from '../i18n.js';
import * as make from './generate.js';
import { tilt } from './choices.js';

export default function missing({ board, full, season, level, say, save, done, right, wrong }) {
  const lang = getLang();
  const set = full.missing[lang][season];
  const { words, gaps, middle, help, r } = make.missing(full, board.seed, level, season, lang);
  const mine = (board.state[lang] ??= { n: 0 });
  if (board.finished) mine.n = gaps.length;
  const others = middle ? full.missing.en[2].tiles : help > 0 && words.every((w) => [...w.word].length === 2) ? [...set.tiles, ...words.flatMap((w) => [...w.word])] : set.tiles;
  const letters = r.shuffle([...new Set([...others, ...gaps.map((g) => g.letter)])]);
  const now = () => gaps[mine.n];
  const boxes = words.map((w, row) => [...w.word].map((c, at) => el('span', { class: 'box ' + (gaps.some((g) => g.row === row && g.at === at) ? 'hole' : '') })));
  const rows = words.map((w, row) => el('div', { class: 'wordrow' }, thing(w.art), el('span', { class: 'boxes' }, boxes[row])));
  const tiles = letters.map((x, i) => button('key letterkey', t('letter', { x }), () => {
    if (board.finished) return;
    if (x !== now().letter) { tilt(tiles, tiles[i]); if (wrong(t('missingWrong', { w: words[now().row].word }))) show(); return; }
    mine.n++;
    board.tries = 0;
    tiles.forEach((k) => k.classList.remove('wrong', 'show'));
    right();
    if (now()) { save(); draw(); say(message()); } else { done(t('missingDone')); draw(); }
  }, el('span', {}, x)));
  const message = () => t(!now() ? 'missingDone' : now().at === 0 || lang === 'zh' ? 'missingStart' : 'missingWhich');
  const show = () => tiles[letters.indexOf(now().letter)].classList.add('show');
  function draw() {
    words.forEach((w, row) => {
      [...w.word].forEach((c, at) => {
        const n = gaps.findIndex((g) => g.row === row && g.at === at);
        const box = boxes[row][at];
        box.textContent = n < 0 || n < mine.n ? c : '';
        box.classList.toggle('filled', n >= 0 && n < mine.n);
        box.classList.toggle('now', n === mine.n);
      });
      rows[row].classList.toggle('now', now()?.row === row);
    });
  }
  draw();
  if (board.tries >= 3 && !board.finished) show();
  const longest = Math.max(...words.map((w) => [...w.word].length));
  const ask = t(help > 0 || season > 1 ? 'missingAsk2' : 'missingAsk');
  return {
    ask: { en: ask, zh: ask },
    message: message(),
    node: el('div', { class: 'missingset' }, el('div', { class: `wordrows ${longest > 5 ? 'long' : ''}`, style: `--n:${longest}` }, rows), el('div', { class: `keys ${tiles.length > 6 ? 'many' : tiles.length === 6 ? 'six' : tiles.length === 5 ? 'five' : ''}` }, tiles)),
    hint() { if (now()) say(t('sayWord', { w: words[now().row].word })); },
  };
}
