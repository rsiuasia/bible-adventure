import { el, thing, button, isWide } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { rng } from '../rng.js';
import * as make from './generate.js';
import { tilt } from './choices.js';

export default function crossword({ board, full, season, level, say, save, done, right, wrong }) {
  const lang = getLang();
  const help = level - season - 1;
  const g = make.crossword(full.crossword[lang][season], full.crosswordBlanks[lang][season], help);
  const mine = (board.state[lang] ??= { used: [] });
  if (board.finished) mine.used = g.blanks.map((_, i) => i);
  const letters = rng(board.seed).shuffle(g.blanks.map((c) => c.letter));
  const at = () => mine.used.length;
  const now = () => g.blanks[at()];
  const squares = g.cells.map((c) => el('div', { class: 'square' }, c.numbers.length > 0 && el('small', {}, c.numbers.join('/')), el('span', {})));
  const isPicture = (w) => /^([a-z]+_)?[a-z]+\d*$/.test(w.clue);
  const inWords = !g.words.every(isPicture);
  const clues = g.words.map((w, i) => {
    const picture = isPicture(w);
    return el('div', { class: 'clue' }, picture && thing(w.clue), el('span', {}, picture ? (help > 0 ? String(i + 1) : `${i + 1} ${w.word}`) : `${i + 1}. ${w.clue}`));
  });
  const tiles = letters.map((x, i) => button('key', t('letter', { x }), () => {
    if (board.finished || mine.used.includes(i)) return;
    if (x !== now().letter) { tilt(tiles, tiles[i]); if (wrong(t('crossWrong'))) show(); return; }
    mine.used.push(i);
    board.tries = 0;
    tiles.forEach((k) => k.classList.remove('wrong', 'show'));
    right();
    if (at() < g.blanks.length) { save(); draw(); say(message()); } else { done(t('crossDone')); draw(); }
  }, el('span', {}, x)));
  const show = () => { const i = letters.findIndex((x, k) => x === now().letter && !mine.used.includes(k)); tiles[i].classList.add('show'); };
  const message = () => (at() >= g.blanks.length ? t('crossDone') : t('crossNext', { n: now().word + 1 }));
  function draw() {
    g.cells.forEach((c, i) => {
      const b = g.blanks.indexOf(c);
      squares[i].lastChild.textContent = b < 0 || b < at() ? c.letter : '';
      squares[i].classList.toggle('now', b >= 0 && b === at());
    });
    clues.forEach((c, i) => c.classList.toggle('now', !!now() && now().word === i));
    tiles.forEach((k, i) => { k.classList.toggle('used', mine.used.includes(i)); k.disabled = mine.used.includes(i); });
  }
  draw();
  if (board.tries >= 3 && !board.finished) show();
  const grid = el('div', { class: 'grid' }, squares);
  const under = el('div', { class: `keys ${tiles.length > 8 ? 'many' : ''}`, style: `--k:${tiles.length > 6 ? Math.ceil(tiles.length / 2) : tiles.length}` }, tiles);
  const clueBox = el('div', { class: `clues n${g.words.length} ${inWords ? 'inwords' : help > 0 ? 'bare' : ''}`, style: `--n:${g.words.length}` }, clues);
  return {
    ask: { en: t('crosswordAsk'), zh: t('crosswordAsk') },
    message: message(),
    node: el('div', { class: 'cross' }, el('div', { class: 'crosstop' }, inWords && !isWide() ? [clueBox, grid] : [grid, clueBox]), under),
    mounted(w, h) {
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      const rest = under.offsetHeight + (isWide() ? 30 : 24) * unit + (isWide() ? 0 : clueBox.offsetHeight);
      const wide = isWide();
      const wish = wide ? Math.min(104, 430 / g.cols, 440 / g.rows) : Math.min(62, 334 / g.cols, (g.rows > 5 ? 256 : 236) / g.rows);
      const cell = Math.min(wish * unit, (h - rest) / g.rows);
      const gap = 4 * unit;
      grid.style.cssText = `width:${cell * g.cols - gap}px;height:${cell * g.rows - gap}px;font-size:${(cell - gap) * 0.575}px`;
      squares.forEach((s, i) => { s.style.cssText = `left:${g.cells[i].col * cell}px;top:${g.cells[i].row * cell}px;width:${cell - gap}px;height:${cell - gap}px;border-radius:${Math.min(10 * unit, cell * 0.22)}px;border-width:${Math.min(3 * unit, Math.max(1.5, cell * 0.07))}px`; });
    },
    hint() { if (now()) say(t('sayWord', { w: g.words[now().word].word })); },
  };
}
