import { el, art, isWide } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { rng } from '../rng.js';
import { choiceCard, tilt } from './choices.js';

/** Finds the edge of the drawing, so it can fill its card. */
const edges = new Map();
async function trim(name) {
  if (edges.has(name)) return edges.get(name);
  const img = new Image();
  img.src = `./art/${name}.webp`;
  await img.decode();
  const w = img.naturalWidth, h = img.naturalHeight;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0);
  const a = c.getImageData(0, 0, w, h).data;
  let x1 = w, y1 = h, x2 = 0, y2 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 16) { x1 = Math.min(x1, x); x2 = Math.max(x2, x + 1); y1 = Math.min(y1, y); y2 = Math.max(y2, y + 1); }
  const box = { src: img.src, w, h, x: x1, y: y1, bw: x2 - x1, bh: y2 - y1 };
  edges.set(name, box);
  return box;
}

/** "friends" is two people side by side in one card. */
export const drawings = (name) => (name === 'friends' ? ['c_builder', 'c_ruth'] : [name]);

/** Draws a picture as large as the room in its card. */
export async function fillCard(drawing, name, room, named) {
  drawing.style.height = named ? room[1] + 'px' : '';
  const list = drawings(name);
  if (named && list[0].startsWith('c_')) {
    // People stand in a frame, like a portrait.
    const side = Math.min(room[0], room[1] * 0.9);
    drawing.replaceChildren(el('span', { class: 'portrait', style: `width:${side}px;height:${side}px` }, list.map((x) => art(x))));
    return;
  }
  const boxes = await Promise.all(list.map(trim));
  // Everything in one card has the same height.
  const k = Math.min(room[0] / boxes.reduce((n, b) => n + b.bw / b.bh, 0), room[1]);
  drawing.replaceChildren(...boxes.map((b) => {
    const s = k / b.bh;
    return el('span', { style: `position:relative;display:block;overflow:hidden;width:${b.bw * s}px;height:${k}px` },
      el('img', { src: b.src, alt: '', style: `position:absolute;max-width:none;width:${b.w * s}px;height:${b.h * s}px;left:${-b.x * s}px;top:${-b.y * s}px` }));
  }));
}

export default function odd({ board, full, season, level, done, right, wrong, say }) {
  const words = full.odd[season];
  const r = rng(board.seed);
  // "Easier" shows the same pictures with one fewer.
  let list = words.choices.map((c, i) => ({ ...c, i }));
  if (level < season + 1) { const drop = r.pick(list.filter((c) => c.name !== words.answer)); list = list.filter((c) => c !== drop); }
  list = r.shuffle(list);
  // Words stand under the pictures when each picture has its own name. Three times "sheep" would give the answer away.
  const named = new Set(words.choices.map((c) => c.name)).size === words.choices.length;
  const nameOf = (c) => (getLang() === 'zh' ? c.zh : c.name);
  const cards = list.map((c, i) => {
    const node = choiceCard(named ? nameOf(c) : t('choice', { n: i + 1 }), () => {
      if (board.finished) return;
      if (c.name !== words.answer) { tilt(cards, node); if (wrong(getLang() === 'zh' ? c.whyZh : c.why)) show(); return; }
      cards.forEach((x) => x.classList.remove('wrong', 'show'));
      node.classList.add('right');
      right();
      done(pick(words).yes);
    }, el('span', { class: 'oddcard' }, el('span', { class: 'drawing' }), named && el('span', { class: 'name' }, nameOf(c))));
    if (board.finished && c.name === words.answer) node.classList.add('right');
    return node;
  });
  const show = () => cards[list.findIndex((c) => c.name === words.answer)].classList.add('show');
  if (board.tries >= 3 && !board.finished) show();
  return {
    ask: { en: words.en.ask, zh: words.zh.ask },
    message: board.finished ? pick(words).yes : pick(words).hint,
    node: el('div', { class: 'oddset' }, cards),
    mounted(w, h) {
      const wide = isWide();
      const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
      const gap = (wide ? 28 : 18) * unit;
      const cols = wide && list.length > 4 ? 3 : 2;
      const rows = Math.ceil(list.length / cols);
      const cw = Math.floor((w - gap * (cols - 1)) / cols), ch = Math.floor((h - gap * (rows - 1)) / rows);
      const room = named ? (wide ? [cw - 52 * unit, ch - 111 * unit] : [cw - 36 * unit, ch - 46 * unit]) : wide ? [cw - 72 * unit, ch - 60 * unit] : [cw - 24 * unit, ch - 40 * unit];
      list.forEach((c, i) => {
        cards[i].style.width = cw + 'px';
        cards[i].style.height = ch + 'px';
        fillCard(cards[i].querySelector('.drawing'), c.art, room, named);
      });
    },
    hint: () => say(pick(words).hint),
  };
}
