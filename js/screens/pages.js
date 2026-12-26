import { el, art, button, page, wideButton, roundButton, speakerButton, device, isWide, preload } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find } from '../content.js';
import * as store from '../store.js';
import { player } from '../session.js';
import { readPage, autoSpeak, speak, stop } from '../voice.js';
import { play } from '../sound.js';
import { rng, newSeed } from '../rng.js';
import { tilt } from '../games/choices.js';
import { hasRecording, pageKey } from '../record.js';
import { goOn, titleLine } from './story.js';

/** Puts the key word in gold. In "joy ... joy" stories the first one is marked. */
export function marked(words, key) {
  const at = words.indexOf(key);
  if (at < 0) return [words];
  return [words.slice(0, at), el('strong', {}, key), words.slice(at + key.length)];
}

/** Season 2: the key words of the story are the choices, so no new words are needed. */
export function pageChoices(full, i, seed, l) {
  const key = full.pages[i][l].highlight;
  const others = [...new Set(full.pages.map((x) => x[l].highlight))].filter((w) => w !== key);
  const r = rng(seed + i * 977);
  return r.shuffle([key, ...r.shuffle(others).slice(0, 2)]);
}

// Season 1: read or listen. Season 2: one word is missing on each page.
// Season 3: only the picture. The child tells the story, and can then check the words.
export default function pages({ id, season, n, again, shown }) {
  const p = player();
  const s = find(id);
  const full = data.full[id];
  const total = full.pages.length;
  const g = store.progress(p, id, season);
  // Comes back to the page the child was on.
  const i = n ?? (g.read || g.page >= total ? 0 : g.page);
  const last = i === total - 1;
  const fills = season === 2;
  if (fills && (!g.fill || (n === undefined && !again && g.read))) g.fill = { seed: newSeed(), done: [], tries: 0 };
  const empty = fills && !g.fill.done.includes(i);
  const hidden = season === 3 && !shown;
  if (g.page !== i && fills) g.fill.tries = 0;
  g.page = i;
  if (last && !empty) g.read = true;
  store.save(p);
  const d = device();
  const now = full.pages[i];
  if (!last) preload([full.pages[i + 1].picture[d]]);
  const open = (k) => { if (k !== i) play('page'); go('pages', { id, season, n: k }); };
  const forward = () => {
    if (empty) { play('tap'); say(t('fillAsk')); return undefined; }
    if (!last) return open(i + 1);
    return goOn(id, season);
  };
  const words = pick(now).text;
  const dots = el('div', { class: 'pagedots', role: 'img', 'aria-label': t('pageOf', { n: i + 1, m: total }) }, full.pages.map((x, k) => el('i', { class: k <= i ? 'on' : '' })));
  const key = pick(now).highlight;
  // While the word is missing, the voice leaves it out too.
  const withGap = words.replace(key, ' … ');
  const aloud = (auto) => {
    if (hidden) return (auto ? autoSpeak : speak)(t('tellIt'));
    if (empty) return (auto ? autoSpeak : speak)(withGap);
    return readPage(id, now.page, words, auto);
  };
  const speaker = speakerButton(() => aloud(false));
  const parts = marked(words, key);
  if (empty) parts[1] = el('strong', { class: 'gapword', 'aria-label': '…' });
  const text = el('p', { class: 'read' }, parts);
  const note = el('p', { class: 'note', 'aria-live': 'polite' }, t('fillAsk'));
  const say = (line) => { note.textContent = line; autoSpeak(line); };
  const choices = empty ? pageChoices(full, i, g.fill.seed, getLang()) : [];
  const cards = choices.map((w, k) => button('fillword pick', w, () => {
    if (w !== key) {
      play('wrong');
      g.fill.tries++;
      store.save(p);
      tilt(cards, cards[k]);
      if (g.fill.tries >= 3) { show(); say(t('showAnswer')); } else say(t('fillWrong'));
      return;
    }
    g.fill.done.push(i);
    g.fill.tries = 0;
    store.save(p);
    play(last ? 'done' : 'right');
    open(i);
  }, el('span', {}, w), el('span', { class: 'mark no' }, '?')));
  const show = () => cards[choices.indexOf(key)].classList.add('show');
  if (empty && g.fill.tries >= 3) { show(); note.textContent = t('showAnswer'); }
  const picture = el('div', { class: 'picture' }, art(now.picture[d], '', pick(now.alt)));
  // The picture is lower in Seasons 2 and 3, so the faces must stay in it.
  if (season > 1 && !isWide()) picture.firstChild.style.objectPosition = now.focus || '50% 8%';
  const label = last ? t('games') : t('nextPage');
  if (!again) aloud(true);
  // A recorded page has its speaker even without a device voice.
  hasRecording(pageKey(id, now.page, getLang())).then((yes) => { if (yes && !empty && !hidden) speaker.classList.remove('speaker'); });
  const bar = { title: titleLine(s, season), sub: t('storyPage', { n: i + 1, m: total }), onBack: () => (i > 0 ? open(i - 1) : go('story', { id, season })) };
  let inside = [text];
  if (empty) inside = [el('div', { class: 'fillset' }, text, el('div', { class: 'fillwords' }, cards), note)];
  if (hidden) inside = [art('i_wise', 'wise', t('guide')), el('div', { class: 'fillset' }, el('p', { class: 'read' }, t('tellIt')), wideButton(t('checkWords'), () => go('pages', { id, season, n: i, shown: true })))];
  const kind = empty ? 'fill' : season === 3 ? 'tell' : '';
  const body = isWide()
    ? [picture, el('div', { class: 'under' }, el('div', { class: 'card text' }, inside, speaker), el('div', { class: 'side' }, wideButton(label, forward, { gold: true, mark: 'next' }), dots))]
    : [picture, el('div', { class: 'card text' }, inside), el('div', { class: 'under' }, speaker, dots, roundButton('next', label, forward, 'gold'))];
  return { node: page({ background: (now.background || s.art.background)[d], cls: `pages ${kind} ${getLang()}`, bar }, ...body), onLeave: stop };
}
