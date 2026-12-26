// Shared building blocks: elements, icons, top bar, buttons, guide, backgrounds.
import { data } from './content.js';
import { t } from './i18n.js';
import { go } from './router.js';
import { play } from './sound.js';
import { sheep } from './games/generate.js';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'style') node.style.cssText = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat(9).filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

const paths = {
  back: '<path d="M20 6L10 16l10 10"/>',
  home: '<path d="M5 15L16 6l11 9M8 14v12h16V14"/>',
  exit: '<path d="M8 8l16 16M24 8L8 24"/>',
  next: '<path d="M6 16h20M18 8l8 8-8 8"/>',
  check: '<path d="M7 17l6 6L25 10"/>',
  plus: '<path d="M16 6v20M6 16h20"/>',
  lock: '<rect x="7" y="14" width="18" height="13" rx="3"/><path d="M11 14v-4a5 5 0 0 1 10 0v4"/>',
  speaker: '<path d="M5 13v6h5l7 6V7l-7 6ZM22 12q3 4 0 8M25 9q6 7 0 14"/>',
  bulb: '<path d="M12 22h8M13 27h6M16 5a8 8 0 0 0-5 14c1 1 1 2 1 3h8c0-1 0-2 1-3a8 8 0 0 0-5-14Z"/>',
  stop: '<rect x="8" y="8" width="16" height="16" rx="2"/>',
  clock: '<circle cx="16" cy="16" r="11"/><path d="M16 9v7l5 3"/>',
  mic: '<rect x="12" y="4" width="8" height="14" rx="4"/><path d="M7 15q0 8 9 8t9-8M16 23v5"/>',
};
export function icon(name, cls = '') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 32 32');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('class', 'icon ' + cls);
  s.innerHTML = paths[name];
  return s;
}
export const art = (name, cls = '', alt = '') => el('img', { src: `./art/${name}.webp`, alt, class: cls, draggable: 'false' });
export const isWide = () => document.documentElement.classList.contains('wide');
export const device = () => (isWide() ? 'ipad' : 'iphone');

/** Every button goes through here, so each has a sound and a name. */
export function button(cls, label, onTap, ...children) {
  return el('button', { type: 'button', class: cls, 'aria-label': label, onclick: (e) => { play('tap'); onTap(e); } }, ...children);
}
export const roundButton = (name, label, onTap, cls = '') => button('round ' + cls, label, onTap, icon(name));
export const wideButton = (label, onTap, { gold = false, mark = null, cls = '' } = {}) =>
  button(`btn ${gold ? 'gold' : ''} ${cls}`, null, onTap, el('span', {}, label), mark && icon(mark));

export function topBar({ title, sub, onBack, onHome, onExit, homeName }) {
  return el('header', { class: 'top' },
    roundButton('back', t('back'), onBack),
    roundButton('home', homeName || t('home'), onHome || (() => go('map'))),
    el('div', { class: 'title' }, el('h1', {}, title), sub && el('div', { class: 'sub' }, sub)),
    el('div', { class: 'gap' }),
    roundButton('exit', t('exit'), onExit || (() => go('login'))));
}
/** A full page: painted background, top bar, content. */
export function page({ background, dark = data.dark.includes(background.replace(/_(ipad|iphone)$/, '')), cls = '', bar }, ...children) {
  return el('div', { class: `page ${dark ? 'dark' : ''} ${cls}` }, art(background, 'bg'), el('div', { class: 'column' }, bar && topBar(bar), ...children));
}
export const dayBackground = () => `s_day_${device()}`;
export const speakerButton = (onTap) => roundButton('speaker', t('readAloudBtn'), onTap, 'pale speaker');
export const badge = (name) => el('span', { class: 'badge' }, icon(name));

/** A picture named in a content file. Names without a prefix are i_<name>. */
export function thing(name, cls = '') {
  if (name === 'lost') return el('span', { class: 'thing lost ' + cls }, art('i_sheep1000'), el('b', {}, '?'));
  const file = /^[a-z]_/.test(name) ? name : 'i_' + name;
  return art(file, `thing ${file.startsWith('b_') ? 'round-art skyback' : ''} ${file.startsWith('c_') ? 'person' : ''} ${cls}`);
}

/** The guide says something in a card over the screen. */
export function guideSays(words, ...buttons) {
  const layer = document.getElementById('overlay');
  const close = () => layer.replaceChildren();
  layer.replaceChildren(el('div', { class: 'veil', onclick: (e) => { if (e.target === e.currentTarget) close(); } },
    el('div', { class: 'card say', role: 'dialog', 'aria-modal': 'true' },
      art('i_wise', 'wise', t('guide')), el('p', {}, words), buttons.length ? el('div', { class: 'two' }, buttons.map(([label, onTap, gold]) => wideButton(label, () => { close(); onTap?.(); }, { gold }))) : wideButton(t('close'), close, { gold: true }))));
  layer.querySelector('.btn').focus({ preventScroll: true });
}
export const comingSoon = () => guideSays(t('comingSoon'));

/** Loads pictures early, so they never pop in. */
const kept = new Map();
export function preload(names) {
  for (const n of names) if (n && !kept.has(n)) { const i = new Image(); i.src = `./art/${n}.webp`; i.decode?.().catch(() => {}); kept.set(n, i); }
}
/** The same, but quietly: one picture after the other, so nothing on the screen has to wait. */
const waiting = [];
let working = false;
export async function later(names) {
  waiting.unshift(...names.filter((n) => n && !kept.has(n))); // what was asked last is needed first
  if (working) return;
  working = true;
  await new Promise((r) => setTimeout(r, 350));
  while (waiting.length) {
    const n = waiting.shift();
    if (kept.has(n)) continue;
    preload([n]);
    await kept.get(n).decode?.().catch(() => {});
    await new Promise((r) => setTimeout(r, 16));
  }
  working = false;
}
/** Every picture that the games and the other parts of a story use. */
export function storyArt(id, season) {
  const full = data.full[id];
  if (!full) return [];
  const names = new Set();
  const file = (n) => (n === 'lost' ? 'i_sheep1000' : /^[a-z]_/.test(n) ? n : 'i_' + n);
  const look = (x) => {
    if (Array.isArray(x)) x.forEach(look);
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { if (k === 'art' && typeof v === 'string' && v !== 'friends') names.add(file(v)); else look(v); }
  };
  for (const part of ['odd', 'sounds', 'missing', 'differences', 'wordpicture']) for (const x of [full[part], full[part]?.en, full[part]?.zh]) look(x?.[season]);
  look([full.path, full.next]);
  if (full.odd) names.add('c_builder').add('c_ruth');
  for (const l of ['en', 'zh']) for (const w of full.crossword?.[l][season] || []) if (/^[a-z_0-9]+$/.test(w.clue)) names.add(file(w.clue));
  (full.talk?.[season]?.art || full.talk?.[1].art || []).forEach((n) => names.add(n));
  if (full.match) { const m = full.match.pictures || { prefix: 'i_sheep', kinds: sheep }; m.kinds.forEach((k) => names.add(m.prefix + k)); }
  if (full.maze) names.add(full.maze.start).add(full.maze.goal);
  names.add(full.count).add('i_star').add('i_lamp').add('i_talk').add('i_book').add(`s_night_${device()}`);
  return [...names].filter(Boolean);
}
/** A small jump, to show where something is new. */
export function hop(node) { if (!calm()) node.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); }
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
