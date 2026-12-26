// Saves on this device only. One object for the app and one for each player,
// each with a copy of the last good save.
export const FORMAT = 1;
export const MAX_PLAYERS = 6;
export const STORIES = 41;
/** The test player. Only there when the page is opened with ?preview=1. */
export const PREVIEW = 'preview';
/** The class. Teacher mode plays with it, so no child's progress is changed. */
export const CLASS = 'class';
const APP = 'ba.app';
const key = (id) => 'ba.player.' + id;
let appVersion = '';
let app = null;
const players = new Map();

function read(k) {
  for (const name of [k, k + '.good']) {
    try {
      const v = JSON.parse(localStorage.getItem(name));
      if (v && typeof v === 'object' && v.format) return v;
    } catch { /* try the safe copy */ }
  }
  return null;
}
function write(k, value) {
  try {
    const old = localStorage.getItem(k);
    if (old) { try { JSON.parse(old); localStorage.setItem(k + '.good', old); } catch { /* keep the older good copy */ } }
    localStorage.setItem(k, JSON.stringify(value));
    return true;
  } catch (e) { console.error('Could not save', e); return false; }
}
/** Brings an older save forward. Add a step here when FORMAT changes. */
function migrate(p) { return p; }

export function init(version, preview = false) {
  appVersion = version;
  app = read(APP) || { format: FORMAT, lang: null, teacher: 'queen', last: null, order: [] };
  // Find any player whose name dropped out of the list.
  for (let i = 0; i < localStorage.length; i++) {
    const m = /^ba\.player\.(\w+)$/.exec(localStorage.key(i));
    if (m && m[1] !== PREVIEW && m[1] !== CLASS && !app.order.includes(m[1])) app.order.push(m[1]);
  }
  app.order = app.order.filter((id) => {
    const p = read(key(id));
    if (p) players.set(id, migrate(p));
    return !!p;
  });
  if (preview) {
    const p = read(key(PREVIEW)) || blankPlayer(PREVIEW, 'Preview', 'g4', app.lang || 'en');
    p.open = 3;
    players.set(PREVIEW, p);
  }
  navigator.storage?.persist?.().catch(() => {});
}
export const getApp = () => app;
export function saveApp(change) { Object.assign(app, change, { format: FORMAT, appVersion }); write(APP, app); }
export const listPlayers = () => app.order.map((id) => players.get(id));
export const previewPlayer = () => players.get(PREVIEW) || null;
export const getPlayer = (id) => players.get(id) || null;

export const blankPlayer = (id, name, picture, lang) => ({ format: FORMAT, appVersion, id, name, picture, lang, difficulty: 1, nextSeason: 'opens', voice: 'parent', readAloud: true, effects: true, here: 34, open: 1, stories: {}, boards: {}, used: {}, plays: {} });
export function addPlayer(name, picture, lang) {
  if (app.order.length >= MAX_PLAYERS) return null;
  const id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const p = blankPlayer(id, name, picture, lang);
  players.set(id, p);
  save(p);
  save(p); // the second save makes the safe copy
  saveApp({ order: [...app.order, id], last: id });
  return p;
}
export function removePlayer(id) {
  players.delete(id);
  saveApp({ order: app.order.filter((x) => x !== id), last: app.last === id ? null : app.last });
  saveApp({}); // also takes the name out of the safe copy
  localStorage.removeItem(key(id));
  localStorage.removeItem(key(id) + '.good');
}
/** Puts players from a backup on this device: all of them, or none when there is no space. */
export function restorePlayers(list) {
  const before = list.map((p) => [p.id, localStorage.getItem(key(p.id)), localStorage.getItem(key(p.id) + '.good')]);
  const ok = list.every((p) => { p.appVersion = appVersion; return write(key(p.id), p) && write(key(p.id), p); });
  if (!ok) {
    for (const [id, now, good] of before) for (const [k, v] of [[key(id), now], [key(id) + '.good', good]]) if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    return false;
  }
  for (const p of list) players.set(p.id, migrate(p));
  saveApp({ order: [...new Set([...app.order, ...list.map((p) => p.id)])] });
  return true;
}
/** The class starts afresh each day. On the same day it carries on where it was. */
export function classPlayer(lang) {
  const day = new Date().toDateString();
  let p = players.get(CLASS) || read(key(CLASS));
  if (!p || p.day !== day) p = { ...blankPlayer(CLASS, 'Class', 'g1', lang), open: 3, day };
  p.lang = lang;
  players.set(CLASS, p);
  return p;
}
export function save(p) { p.appVersion = appVersion; write(key(p.id), p); }

/** Progress of one story in one season. */
export function progress(p, story, season) {
  const s = (p.stories[story] ??= {});
  return (s[season] ??= { read: false, page: 0, games: {}, verse: false, quiz: false, talk: false });
}
export const peek = (p, story, season) => p.stories[story]?.[season] || { read: false, page: 0, games: {} };
export function isFinished(p, story, season) {
  const s = p.stories[story]?.[season];
  return !!(s && s.read && s.verse && s.quiz && s.talk && Object.keys(s.games).length >= 8);
}
export const countFinished = (p, season) => Object.keys(p.stories).filter((id) => isFinished(p, id, season)).length;
/** 1 to 5, from the difficulty (0, 1, 2) and the season (1, 2, 3). */
export const level = (p, season) => p.difficulty + season;

/** The next season may open when all 41 stories of the season before it are finished. */
export const canOpen = (p, n) => n <= 3 && n === (p.open || 1) + 1 && countFinished(p, n - 1) >= STORIES;
/** A season that is open stays open, whatever is changed in Settings later. */
export function openSeason(p, n) { if (canOpen(p, n)) { p.open = n; save(p); } }
/** Opens by itself, unless Settings says that a grown-up opens it. */
export function isOpen(p, n) {
  if (p.nextSeason === 'opens') openSeason(p, n);
  return n <= (p.open || 1);
}
/** The season the journey is in: the first open one that still has unfinished stories. */
export function currentSeason(p) {
  let n = 1;
  while (n < 3 && countFinished(p, n) >= STORIES && isOpen(p, n + 1)) n++;
  return n;
}
