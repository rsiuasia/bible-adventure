// Talk and do, "Story finished", and My verses.
import { el, art, button, icon, page, wideButton, roundButton, device, isWide } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find } from '../content.js';
import * as store from '../store.js';
import { player } from '../session.js';
import { autoSpeak, stop } from '../voice.js';
import { play } from '../sound.js';
import { goOn, titleLine } from './story.js';
import { listen, reference } from './verse.js';

export function talk({ id, season, again, chosen = null }) {
  const p = player();
  const s = find(id);
  const full = data.full[id];
  const words = pick(full.talk[season]);
  const place = pick(full.bible);
  // What the child chooses is not saved, and there is no reward for it.
  const params = { chosen };
  const cards = words.do.map((x, i) => {
    const b = button('deed pick', x, () => { params.chosen = i; paint(); autoSpeak(x); }, art(full.talk[season].art?.[i] || full.talk[1].art[i]), el('span', {}, x), el('span', { class: 'mark yes' }, icon('check')));
    return b;
  });
  const paint = () => cards.forEach((b, i) => { b.classList.toggle('right', i === params.chosen); b.setAttribute('aria-pressed', i === params.chosen); });
  paint();
  const section = (picture, title, ...rest) => el('section', { class: 'card' }, el('header', {}, art(picture), el('h2', {}, title)), ...rest);
  const chip = (x) => el('span', { class: 'chip' }, x);
  const g = store.peek(p, id, season);
  const finishing = g.read && g.verse && g.quiz && Object.keys(g.games).length >= 8;
  const light = wideButton(t(finishing ? 'lightLantern' : 'next'), () => { store.progress(p, id, season).talk = true; store.save(p); goOn(id, season, true); }, { gold: true, mark: 'next' });
  const together = section('i_talk', t('talkTogether'), el('p', {}, words.ask), isWide() && words.feelings && el('div', { class: 'chips' }, words.feelings.map(chip)));
  const bible = section('i_book', t('openBible'), el('p', {}, t('find'), getLang() === 'en' && ' ', el('strong', {}, `${place.book} ${place.chapter}:${place.verses}`), t('readWith')),
    isWide() && el('div', { class: 'chips' }, chip(place.book), icon('next'), chip(place.chapter), icon('next'), chip(place.verses)));
  const deeds = section('i_star', t('chooseOne'), el('div', { class: 'deeds' }, cards));
  if (!again) autoSpeak(words.ask);
  return { node: page({ background: s.art.background[device()], cls: 'talk', bar: { title: t('talk'), sub: titleLine(s, season), onBack: () => go('story', { id, season }) } },
    el('div', { class: 'talkbody' }, isWide() ? [el('div', {}, together, bible), el('div', {}, deeds, light)] : [together, bible, deeds, light])), onLeave: stop };
}

export function finish({ id, season, again }) {
  const p = player();
  const s = find(id);
  const g = store.progress(p, id, season);
  g.shown = true;
  store.save(p);
  if (!again) { play('lantern'); autoSpeak(`${t('storyFinished')} ${t('lanternLit')}`); }
  const lamps = [1, 2, 3].map((n) => {
    const lit = store.isFinished(p, id, n);
    const count = store.countFinished(p, n);
    return el('div', { class: `bigLamp ${lit ? 'lit g' + n : ''} ${n === season && !again ? 'fresh' : ''}` }, el('span', {}, art(lit ? 'i_lamp' : 'i_lampoff')), el('strong', {}, t('seasonN', { n })), el('small', {}, lit || n <= season ? t('ofStories', { n: count }) : t(store.isOpen(p, n) ? 'openNow' : 'locked')));
  });
  const left = 41 - store.countFinished(p, season);
  return { node: page({ background: `s_night_${device()}`, dark: true, cls: 'finish', bar: { title: titleLine(s, season), onBack: () => go('story', { id, season }) } },
    el('div', { class: 'finished' }, el('h2', {}, t('storyFinished')), el('p', {}, t('lanternLit'))),
    el('div', { class: 'threeLamps' }, lamps),
    el('div', { class: 'card more' }, art('i_wise', 'wise', t('guide')), el('div', { class: 'words' }, el('h2', {}, t(left > 1 ? 'moreStories' : left ? 'moreStories1' : 'allStories', { n: left })), left > 0 && season < 3 && el('p', {}, t('openSeason2', { n: season + 1 }))),
      el('div', { class: 'buttons' }, wideButton(t('nextStory'), () => go('map'), { gold: true, mark: 'next' }), wideButton(t('myVerses'), () => go('lamps', { fresh: id }))))), onLeave: stop };
}

/** After the last of the 41 stories of a season. */
export function seasonDone({ season, again }) {
  const p = player();
  if (!p.seasonsShown?.includes(season)) { p.seasonsShown = [...(p.seasonsShown || []), season]; store.save(p); }
  const next = season + 1;
  const title = t('seasonFinished', { n: season });
  if (!again) { play('season'); autoSpeak(`${title} ${t('allStories')}`); }
  const lamps = [1, 2, 3].map((n) => el('div', { class: `bigLamp ${n <= season ? 'lit g' + n : ''} ${n === season && !again ? 'fresh' : ''}` }, el('span', {}, art(n <= season ? 'i_lamp' : 'i_lampoff')), el('strong', {}, t('seasonN', { n })),
    el('small', {}, t(n <= season ? 'all41' : store.isOpen(p, n) ? 'openNow' : 'locked'))));
  const [head, words] = [['asksWhy', 'readStoriesAgain'], ['livesIt', 'tellStories'], ['journeyDone', 'stillOpen']][season - 1];
  const start = season < 3
    ? wideButton(t('startSeason', { n: next }), () => (store.isOpen(p, next) ? go('map') : go('pin', { season: next })), { gold: true, mark: 'next' })
    : wideButton(t('journeyMap'), () => go('map'), { gold: true, mark: 'next' });
  return { node: page({ background: `s_night_${device()}`, dark: true, cls: 'finish seasondone', bar: { title: t('appTitle'), onBack: () => go('map') } },
    el('div', { class: 'finished' }, el('h2', {}, title), el('p', {}, t('allStories'))),
    el('div', { class: 'threeLamps' }, lamps),
    el('div', { class: 'card more' }, art('i_wise', 'wise', t('guide')), el('div', { class: 'words' }, el('h2', {}, t(head)), el('p', {}, t(words))),
      el('div', { class: 'buttons' }, start, wideButton(t('myVerses'), () => go('lamps'))))), onLeave: stop };
}

// How far each lantern hangs down, in units of the design.
const hang = {
  wide: [7, 18, 17, 4, 11, 15, 18, 2, 0, 15, 8, 17, 7, 6, 15, 17, 17, 15, 12, 4, 7, 4, 16, 12, 0, 2, 5, 18, 1, 9, 0, 8, 15, 12, 13, 12, 18, 14, 4, 11, 3],
  tall: [3, 9, 8, 2, 5, 9, 7, 10, 9, 1, 9, 0, 7, 4, 8, 3, 3, 7, 8, 8, 7, 6, 10, 2, 3, 10, 2, 8, 6, 0, 10, 1, 2, 9, 0, 4, 0, 4, 7, 9, 6],
};
export function lamps({ fresh, chosen }) {
  const p = player();
  const isLit = (s) => [1, 2, 3].some((n) => store.isFinished(p, s.id, n));
  const list = [...data.stories].sort((a, b) => a.id - b.id);
  const lit = list.filter(isLit);
  const now = find(chosen) || lit.find((s) => s.id === fresh) || lit.find((s) => s.id === p.here) || lit[lit.length - 1] || null;
  const l = getLang();
  const grid = el('div', { class: 'lampgrid' }, list.map((s, i) => {
    const on = isLit(s);
    const b = button(`lamp ${on ? 'lit g' + [1, 2, 3].filter((n) => store.isFinished(p, s.id, n)).length : ''}`, on ? t('lampLit', { t: pick(s.title) }) : t('lampOff', { n: s.id }), () => go('lamps', { fresh, chosen: s.id }), art(on ? 'i_lamp' : 'i_lampoff'), el('span', {}, String(s.id)));
    b.style.paddingTop = hang[isWide() ? 'wide' : 'tall'][i] / 10 + 'rem';
    if (s === now) b.setAttribute('aria-current', 'true');
    return b;
  }));
  const v = now && isLit(now) && data.verses[now.id];
  const card = v
    ? [art('i_lamp', 'lit'), el('div', { class: 'words' }, el('strong', {}, v[l].text), el('small', {}, reference(v, l), now.id === fresh && t('justLit'))), roundButton('speaker', t('hearVerse'), () => listen(now.id, l), 'pale')]
    : [art('i_lampoff'), el('div', { class: 'words' }, now ? [el('strong', {}, pick(now.title)), el('small', {}, t('lampOff', { n: now.id }))] : el('strong', {}, t('noLantern')))];
  return { node: page({ background: `s_night_${device()}`, dark: true, cls: 'lamps', bar: { title: t('myVerses'), sub: t('lanternsLit', { n: lit.length }), onBack: () => go('map') } }, grid, el('div', { class: 'card more' }, card)), onLeave: stop };
}
