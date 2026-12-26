// The backup file: every player with all progress. Nothing leaves the device unless a grown-up saves the file.
import { FORMAT, PREVIEW, CLASS, blankPlayer } from './store.js';

const KIND = 'bible-adventure-backup';
export function makeBackup(players, appVersion) {
  return JSON.stringify({ kind: KIND, format: FORMAT, appVersion, saved: new Date().toISOString(), players });
}

const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const only = (x, list, other) => (list.includes(x) ? x : other);
const whole = (x, from, to, other) => (Number.isInteger(x) && x >= from && x <= to ? x : other);
/** Takes only what the app knows, so a damaged file can never break the app. */
function clean(x) {
  if (!isObject(x) || !/^\w{1,40}$/.test(x.id) || [PREVIEW, CLASS].includes(x.id) || typeof x.name !== 'string' || !x.name.trim()) return null;
  const p = blankPlayer(x.id, [...x.name.trim()].slice(0, 14).join(''), only(x.picture, ['b1', 'b2', 'b3', 'b4', 'g1', 'g2', 'g3', 'g4'], 'g2'), only(x.lang, ['en', 'zh'], 'en'));
  p.difficulty = whole(x.difficulty, 0, 2, 1);
  p.nextSeason = only(x.nextSeason, ['opens', 'ask'], 'opens');
  p.voice = only(x.voice, ['parent', 'device'], 'parent');
  p.readAloud = x.readAloud !== false;
  p.effects = x.effects !== false;
  p.here = whole(x.here, 1, 41, 34);
  p.open = whole(x.open, 1, 3, 1);
  if (Array.isArray(x.seasonsShown)) p.seasonsShown = x.seasonsShown.filter((n) => [1, 2, 3].includes(n));
  for (const [id, seasons] of Object.entries(isObject(x.stories) ? x.stories : {})) {
    if (!whole(Number(id), 1, 41, 0) || !isObject(seasons)) continue;
    for (const n of [1, 2, 3]) if (isObject(seasons[n])) (p.stories[Number(id)] ??= {})[n] = { ...seasons[n], page: whole(seasons[n].page, 0, 9, 0), games: isObject(seasons[n].games) ? seasons[n].games : {} };
  }
  for (const [k, b] of Object.entries(isObject(x.boards) ? x.boards : {})) if (/^\d+\.[123]\.\w+$/.test(k) && isObject(b) && Number.isFinite(b.seed) && whole(b.level, 1, 5, 0) && isObject(b.state)) p.boards[k] = b;
  for (const [k, list] of Object.entries(isObject(x.used) ? x.used : {})) if (/^\w+$/.test(k) && Array.isArray(list)) p.used[k] = list.filter((y) => ['string', 'number'].includes(typeof y));
  if (isObject(x.plays)) p.plays = x.plays;
  return p;
}
/** Reads a file. Gives { saved, players }, or { problem }: "wrong" or "newer". */
export function readBackup(text) {
  let x;
  try { x = JSON.parse(text); } catch { return { problem: 'wrong' }; }
  if (!isObject(x) || x.kind !== KIND || !Array.isArray(x.players)) return { problem: 'wrong' };
  if (x.format > FORMAT) return { problem: 'newer' };
  const players = x.players.map(clean).filter(Boolean).filter((p, i, all) => all.findIndex((y) => y.id === p.id) === i);
  if (!players.length) return { problem: 'wrong' };
  const saved = new Date(x.saved);
  return { saved: Number.isNaN(saved.getTime()) ? null : saved, players };
}

/** Opens the share sheet. Where there is none, the browser saves the file. Gives true when the file went out. */
export async function sendFile(text) {
  const d = new Date();
  const name = `Bible-Adventure-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const file = [['.json', 'application/json'], ['.txt', 'text/plain']].map(([end, type]) => new File([text], name + end, { type })).find((f) => navigator.canShare?.({ files: [f] }));
  if (file) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
