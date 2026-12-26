import { el, art, button, badge, icon, page, comingSoon, guideSays, device, preload } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find, gameList, hasSeason } from '../content.js';
import * as store from '../store.js';
import samples from './samples.js';
import { later, storyArt } from '../ui.js';
import { player, inClass } from '../session.js';

const pictures = { maze: 'i_maze', match: 'i_sheep', odd: 'i_fish', sounds: { en: 'i_sh', zh: 'i_bo' }, crossword: { en: 'i_abc', zh: 'i_zi' }, sums: 'i_sum', balance: 'i_scale', next: 'i_boat', wordsearch: 'i_shell', path: 'i_shoe', differences: 'i_star', wordpicture: 'i_basket' };

/** The next step in the suggested order, among the parts that are not done. */
export function nextStep(p, s, season) {
  const g = store.peek(p, s.id, season);
  if (!g.read) return 'story';
  return gameList(s).find((x) => !g.games[x]) || (!g.verse && 'verse') || (!g.quiz && 'questions') || (!g.talk && 'talk') || null;
}
const screens = { story: 'pages', verse: 'verse', questions: 'quiz', talk: 'talk' };
export function openStep(id, step, season) { return screens[step] ? go(screens[step], { id, season }) : go('game', { id, game: step, season }); }
/** Goes to the next step. When the last part is done, "Story finished" comes once. */
export function goOn(id, season, show = false) {
  const p = player();
  if (!find(id).ready) return go('samples', { season });
  const step = nextStep(p, find(id), season);
  if (step) return openStep(id, step, season);
  // The last of the 41 stories shows "Season finished", once.
  if (store.countFinished(p, season) >= store.STORIES && !p.seasonsShown?.includes(season)) return go('seasonDone', { id, season });
  if (show || !store.peek(p, id, season).shown) return go('finish', { id, season });
  return go('story', { id, season });
}

/** "The lost sheep, Season 2". The first season has only the name. */
export const titleLine = (s, season) => (season > 1 ? t('titleSeason', { t: pick(s.title), n: season }) : pick(s.title));

export default function storyHome({ id, season: wanted }) {
  if (!find(id).ready) return samples({ season: wanted });
  const p = player();
  const s = find(id);
  const d = device();
  const usable = (n) => store.isOpen(p, n) && hasSeason(id, n);
  const now = store.currentSeason(p);
  const season = [wanted, now, 1].find((n) => n && usable(n)) || 1;
  const g = store.peek(p, id, season);
  if (p.here !== id) { p.here = id; store.save(p); }
  const full = data.full[id];
  preload([...full.pages.map((x) => x.picture[d]), 'i_wise', 'b_shepherd', 'i_ewe', `s_night_${d}`]);
  later(storyArt(id, season));
  const next = nextStep(p, s, season);
  const card = (key, done, picture, onTap) => {
    const b = button(`tile ${key === 'differences' ? key : ''} ${key === next ? 'gold' : ''}`, null, onTap, picture, el('span', {}, t(key === 'next' ? 'whatNext' : key)), done && badge('check'));
    if (done) b.setAttribute('aria-label', `${t(key === 'next' ? 'whatNext' : key)}, ${t('finished')}`);
    return b;
  };
  const picture = (key) => {
    if (key === 'missing') return getLang() === 'zh' ? el('span', { class: 'word' }, '小', el('i')) : el('span', { class: 'word' }, 'h', el('i'), 'me');
    const a = pictures[key];
    return art(typeof a === 'string' ? a : a[getLang()]);
  };
  const seasonTab = (n) => {
    const open = store.isOpen(p, n);
    const done = store.isFinished(p, id, n);
    const words = el('span', {}, el('strong', {}, t('seasonN', { n })), el('small', {}, t('season' + n)));
    const b = button(`season ${n === season ? 'gold' : open ? 'free' : 'shut'}`, [t('seasonN', { n }), t('season' + n), !open ? t('locked') : done ? t('finished') : t('openNow')].join(', '), () => {
      if (n === season) return;
      if (open && hasSeason(id, n)) go('story', { id, season: n });
      else if (open) comingSoon();
      else if (store.canOpen(p, n)) go('pin', { season: n, id });
      else guideSays(t('seasonLocked', { n: store.countFinished(p, n - 1) }));
    }, words, !open ? icon('lock') : done && icon('check'));
    b.setAttribute('aria-pressed', n === season);
    return b;
  };
  const home = id === 34 ? `s_stop_${d}` : (full.home?.picture || s.art.scene)[d];
  return { node: page({ background: s.art.background[d], cls: 'story', bar: { title: pick(s.title), sub: pick(s.passage), onBack: () => (inClass() ? go('pin', { to: 'lesson', params: { id } }) : go('map')) } },
    el('div', { class: 'home' },
      el('div', { class: 'scene' }, art(home, '', pick(full.home?.alt || full.pages[3]?.alt)), pick(s.message) && el('p', {}, pick(s.message))),
      el('div', { class: 'parts' },
        el('div', { class: 'seasons' }, [1, 2, 3].map(seasonTab)),
        el('div', { class: 'tiles four' },
          card('story', g.read, art('i_book'), () => go('pages', { id, season })),
          card('verse', g.verse, art('i_lamp'), () => go('verse', { id, season })),
          card('questions', g.quiz, el('span', { class: 'ask' }, '?'), () => (g.read ? go('quiz', { id, season }) : guideSays(t('readFirst')))),
          card('talk', g.talk, art('i_talk'), () => go('talk', { id, season }))),
        el('div', { class: 'tiles eight' }, gameList(s).map((key) => card(key, g.games[key], picture(key), () => go('game', { id, game: key, season }))))))) };
}
