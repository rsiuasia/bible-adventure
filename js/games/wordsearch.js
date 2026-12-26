// Word search: drag across the letters of a word.
import { el, icon, isWide } from '../ui.js';
import { t, getLang } from '../i18n.js';
import * as make from './generate.js';

const colors = ['#A9DDE6', '#F7C3AE', '#CFE3A8', '#FFE08A', '#D9C8EE', '#BFE0C8', '#F3D1B0'];
const U = 104; // one square of the drawing
const say2 = (w) => (getLang() === 'zh' ? `「${w}」` : w);
/** The grid as a drawing. "found" is a list of rows of squares, each with its color. */
export function gridPicture(m, found) {
  const at = (i) => [(i % m.size + 0.5) * U, (Math.floor(i / m.size) + 0.5) * U];
  const bar = ([cells, color]) => `<path d="M${at(cells[0])}L${at(cells[cells.length - 1])}" stroke="${color}"/>`;
  return `<g stroke-width="79" stroke-linecap="round" style="mix-blend-mode:multiply">${found.map(bar).join('')}</g><g class="letters">${m.grid.map((c, i) => `<text x="${at(i)[0]}" y="${at(i)[1] + (getLang() === 'zh' ? 20 : 18)}">${c}</text>`).join('')}</g>`;
}
export const gridBox = (m) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${m.size * U} ${m.size * U}`);
  svg.setAttribute('class', 'wordgrid');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', t('wordGrid', { n: m.size }));
  return svg;
};
const build = (b, full, season, lang) => make.wordsearch(b.seed, b.level, full.wordsearch[lang][season], lang);

export default function wordsearch({ board, full, season, level, say, save, done, right, wrong }) {
  const lang = getLang();
  const m = build(board, full, season, lang);
  // The two languages have their own words, so each keeps its own place.
  const found = (board.state[lang] ??= []);
  const svg = gridBox(m);
  const next = () => m.words.find((w) => !found.includes(w.word));
  const color = (w) => colors[m.words.indexOf(w) % colors.length];
  let finger = null, from = null, to = null, help = null;
  const line = () => {
    if (from === null) return [];
    const [x1, y1, x2, y2] = [from % m.size, Math.floor(from / m.size), to % m.size, Math.floor(to / m.size)];
    const across = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
    const n = across ? x2 - x1 : y2 - y1;
    return Array.from({ length: Math.abs(n) + 1 }, (_, i) => from + i * Math.sign(n) * (across ? 1 : m.size));
  };
  const list = m.words.map((w) => el('li', {}, w.word, icon('check')));
  function draw() {
    const bars = m.words.filter((w) => found.includes(w.word)).map((w) => [w.cells, color(w)]);
    if (help) bars.push([help.cells, '#FFD978']);
    if (from !== null) bars.push([line(), '#F7C3AE']);
    svg.innerHTML = gridPicture(m, bars);
    list.forEach((x, i) => x.classList.toggle('found', found.includes(m.words[i].word)));
  }
  const square = (e) => {
    const b = svg.getBoundingClientRect();
    const place = (v, size) => Math.min(m.size - 1, Math.max(0, Math.floor((v / size) * m.size)));
    return place(e.clientY - b.top, b.height) * m.size + place(e.clientX - b.left, b.width);
  };
  const message = () => (!next() ? t('wordsDone') : found.length ? t('wordFound', { w: say2(found[found.length - 1]), n: say2(next().word) }) : t('wordNow', { n: say2(next().word) }));
  svg.addEventListener('pointerdown', (e) => {
    if (finger !== null || board.finished) return;
    finger = e.pointerId;
    from = to = square(e);
    try { svg.setPointerCapture(finger); } catch { /* the finger is already up */ }
    draw();
  });
  svg.addEventListener('pointermove', (e) => { if (e.pointerId !== finger) return; const i = square(e); if (i !== to) { to = i; draw(); } });
  const up = (e) => {
    if (e.pointerId !== finger) return;
    const cells = line();
    finger = from = null;
    const key = [...cells].sort((a, b) => a - b).join();
    const hit = e.type === 'pointerup' && m.words.find((w) => w.cells.join() === key);
    if (hit && !found.includes(hit.word)) {
      found.push(hit.word);
      board.tries = 0;
      help = null;
      draw();
      right();
      if (next()) { save(); say(message()); } else done(message());
      return;
    }
    // A tap on one letter, or a word that was found before, is not a wrong answer.
    if (e.type === 'pointerup' && cells.length > 1 && !hit && wrong(t('wordWrong', { n: say2(next().word) }))) { help = next(); say(t('wordShow')); }
    draw();
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  // A game that was finished in the other language is finished here too.
  if (board.finished) m.words.forEach((w) => { if (!found.includes(w.word)) found.push(w.word); });
  if (board.tries >= 3 && !board.finished) help = next();
  draw();
  const ask = t(level >= 4 ? 'wordsAskDown' : 'wordsAsk', { n: t('number' + m.words.length) });
  const words = el('ul', { class: 'wordlist' }, list);
  return {
    ask: { en: ask, zh: ask },
    message: message(),
    node: el('div', { class: `wordset w${m.words.length}` }, svg, words),
    mounted(w, h) {
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      const size = isWide() ? Math.min(520 * unit, h) : Math.min(w, h - words.offsetHeight - (m.words.length > 4 ? 10 : 26) * unit);
      svg.style.width = svg.style.height = size + 'px';
    },
    hint: () => say(t('wordHint', { n: say2(next().word), x: [...next().word][0] })),
  };
}
wordsearch.key = (b, full, season) => ['en', 'zh'].map((l) => build(b, full, season, l).grid);
