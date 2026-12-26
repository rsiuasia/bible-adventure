// Saves on this device only. One object for the app and one for each player,
// each with a copy of the last good save.
export const FORMAT = 1;
export const MAX_PLAYERS = 6;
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
  } catch (e) { console.error('Could not save', e); }
}
/** Brings an older save forward. Add a step here when FORMAT changes. */
function migrate(p) { return p; }

export function init(version) {
  appVersion = version;
  app = read(APP) || { format: FORMAT, lang: null, teacher: 'queen', last: null, order: [] };
  // Find any player whose name dropped out of the list.
  for (let i = 0; i < localStorage.length; i++) {
    const m = /^ba\.player\.(\w+)$/.exec(localStorage.key(i));
    if (m && !app.order.includes(m[1])) app.order.push(m[1]);
  }
  app.order = app.order.filter((id) => {
    const p = read(key(id));
    if (p) players.set(id, migrate(p));
    return !!p;
  });
  navigator.storage?.persist?.().catch(() => {});
}
export const getApp = () => app;
export function saveApp(change) { Object.assign(app, change, { format: FORMAT, appVersion }); write(APP, app); }
export const listPlayers = () => app.order.map((id) => players.get(id));
export const getPlayer = (id) => players.get(id) || null;

export function addPlayer(name, picture, lang) {
  if (app.order.length >= MAX_PLAYERS) return null;
  const id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const p = { format: FORMAT, appVersion, id, name, picture, lang, difficulty: 1, nextSeason: 'opens', voice: 'parent', readAloud: true, effects: true, here: 34, stories: {}, boards: {}, used: {}, plays: {} };
  players.set(id, p);
  save(p);
  save(p); // the second save makes the safe copy
  saveApp({ order: [...app.order, id], last: id });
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
