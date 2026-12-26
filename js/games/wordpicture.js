// Word and picture: one card has a golden frame. Tap the word that belongs to it.
import { el, button, isWide } from '../ui.js';
import { t, pick } from '../i18n.js';
import * as make from './generate.js';
import { choiceCard, tilt } from './choices.js';
import { fillCard } from './odd.js';
import { listOf } from './path.js';

export default function wordpicture({ board, full, season, level, say, save, done, right, wrong }) {
  const m = make.pairs(board.seed, level, full.wordpicture[season]);
  const found = (board.state.found ??= []);
  let now = m.cards.find((c) => !found.includes(c.art));
  const cards = m.cards.map((c, i) => choiceCard(t('choice', { n: i + 1 }), () => { if (!found.includes(c.art)) { now = c; paint(); } },
    el('span', { class: 'oddcard' }, el('span', { class: 'drawing' }), el('span', { class: 'name' }))));
  const names = cards.map((c) => c.querySelector('.name'));
  const tiles = m.words.map((c) => {
    const tile = button('key wordkey', pick(c), () => {
      if (board.finished || found.includes(c.art)) return;
      if (c !== now) { tilt(tiles, tile); if (wrong(t('pairWrong', { w: pick(c) }))) show(); return; }
      found.push(c.art);
      board.tries = 0;
      tiles.forEach((x) => x.classList.remove('wrong', 'show'));
      now = m.cards.find((x) => !found.includes(x.art));
      paint();
      right();
      if (now) { save(); say(t('pairRight', { w: listOf([pick(c)]) })); } else done(t('pairDone'));
    }, el('span', {}, pick(c)));
    return tile;
  });
  const show = () => tiles[m.words.indexOf(now)].classList.add('show');
  function paint() {
    m.cards.forEach((c, i) => {
      const ok = found.includes(c.art);
      cards[i].classList.toggle('right', ok);
      cards[i].classList.toggle('now', c === now);
      cards[i].setAttribute('aria-label', ok ? pick(c) : t('choice', { n: i + 1 }));
      names[i].textContent = ok ? pick(c) : '';
      names[i].classList.toggle('empty', !ok);
    });
    tiles.forEach((x, i) => x.classList.toggle('used', found.includes(m.words[i].art)));
  }
  paint();
  if (board.tries >= 3 && !board.finished) show();
  const box = el('div', { class: 'oddset' }, cards);
  const keys = el('div', { class: `wordkeys k${tiles.length}` }, tiles);
  return {
    ask: { en: t('pairAsk'), zh: t('pairAsk') },
    message: board.finished ? t('pairDone') : t('pairStart'),
    node: el('div', { class: 'pairset' }, box, keys),
    mounted(w, h) {
      const wide = isWide();
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      const gap = (wide ? 20 : 14) * unit;
      const room = h - keys.offsetHeight - (wide ? 24 : 14) * unit;
      const n = cards.length;
      const cols = n > 4 || (wide && n === 3) ? 3 : 2;
      const rows = Math.ceil(n / cols);
      const cw = Math.floor((w - gap * (cols - 1)) / cols), ch = Math.floor((room - gap * (rows - 1)) / rows);
      box.style.gap = gap + 'px';
      box.style.height = room + 'px';
      const small = !wide && (n > 4 || (rows > 1 && ch < 125 * unit));
      box.classList.toggle('small', small);
      const name = (wide ? 62 : small ? 34 : 40) * unit;
      m.cards.forEach((c, i) => {
        Object.assign(cards[i].style, { width: cw + 'px', height: Math.min(ch, cw * 1.25) + 'px' });
        fillCard(cards[i].querySelector('.drawing'), c.art, [cw - (small ? 16 : 40) * unit, Math.min(ch, cw * 1.25) - name - (small ? 12 : 26) * unit], true);
      });
    },
    hint: () => say(t('pairHint')),
  };
}
