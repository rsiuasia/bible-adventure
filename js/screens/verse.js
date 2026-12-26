// The verse. Season 1: put the words in order. Season 2: two words are missing.
// Season 3: say it from memory, and look at a word when it is needed.
import { hop, el, art, button, icon, page, wideButton, roundButton, guideSays, device, isWide } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find } from '../content.js';
import * as store from '../store.js';
import { player } from '../session.js';
import { rng, newSeed } from '../rng.js';
import { autoSpeak, stop, playRecording } from '../voice.js';
import { verseKey } from '../record.js';
import { play } from '../sound.js';
import { tilt } from '../games/choices.js';
import { goOn, titleLine } from './story.js';

export const verseWords = (v, l) => v[l].words || v[l].text.split(' ');
export const versionName = (v, l) => t('version' + v[l].version, {}, l);
/** "Luke 15:6 (ESV)", in the language of the verse. */
export const reference = (v, l) => (l === 'zh' ? `${v.ref.zh}（${versionName(v, l)}）` : `${v.ref.en} (${versionName(v, l)})`);
/** A verse is only ever heard from a recording, never from the device voice. */
export async function listen(id, l) {
  if (!(await playRecording(verseKey(id, l)))) guideSays(t('askRecord'));
}

export default function verse({ id, season, l = getLang(), again, keep }) {
  const p = player();
  const s = find(id);
  const v = data.verses[id];
  const g = store.progress(p, id, season);
  const words = verseWords(v, l);
  const all = (g.verseGame ??= {});
  const byHeart = season === 3;
  // The places to fill, in order. In Season 3 the first word is already there.
  const places = season === 2 ? v[l].gaps.map((w) => words.indexOf(w)).sort((a, b) => a - b) : words.map((_, i) => i);
  // Comes back as it was. A verse that is done starts again in a new order.
  if (!all[l] || (all[l].n >= places.length && !again && !keep)) all[l] = { n: byHeart ? 1 : 0, seed: newSeed(), used: [], tries: 0 };
  const mine = all[l];
  const save = () => store.save(p);
  save();
  const choices = byHeart ? [] : season === 2 ? data.full[id].verseTiles[l] : words;
  const order = rng(mine.seed).shuffle(choices.map((_, i) => i));
  const isDone = () => mine.n >= places.length;
  const start = ['verseStart', 'verseStart2', 'verseStart3'][season - 1];
  const end = byHeart ? 'verseDone3' : 'verseDone';
  const wide = isWide();
  const cols = wide ? Math.max(4, Math.ceil(words.length / 2)) : 3;

  const bubble = el('div', { class: 'bubble', 'aria-live': 'polite' });
  const say = (line, aloud = true) => { bubble.textContent = line; if (aloud) { hop(bubble); autoSpeak(line); } };
  const slots = words.map(() => el('div', { class: 'slot' }));
  const tiles = order.map((w) => button('wordtile pick', choices[w], () => {
    if (mine.used.includes(w) || isDone()) return;
    if (choices[w] !== words[places[mine.n]]) {
      play('wrong');
      mine.tries++;
      save();
      tilt(tiles, tiles[order.indexOf(w)]);
      if (mine.tries >= 3) { show(); say(t('showAnswer')); } else say(t(season === 2 ? 'verseWrong2' : 'verseWrong'));
      return;
    }
    mine.used.push(w);
    mine.tries = 0;
    tiles.forEach((x) => x.classList.remove('wrong', 'show'));
    fill(mine.n + 1);
  }, el('span', {}, choices[w]), el('span', { class: 'mark no' }, '?')));
  /** Fills the verse up to a number of places, and saves it. */
  function fill(n) {
    mine.n = n;
    if (isDone()) g.verse = true;
    save();
    draw(true);
    if (isDone()) play('light');
    play(isDone() ? 'done' : byHeart ? 'tap' : 'right');
    if (isDone() || !byHeart) say(t(isDone() ? end : start));
  }
  const peeks = byHeart ? [['showWord', () => fill(mine.n + 1)], ['saidIt', () => fill(places.length)]].map(([key, onTap]) =>
    button('wordtile pick', null, () => { if (!isDone()) onTap(); }, el('span', {}, t(key)))) : [];
  const show = () => tiles[order.findIndex((w) => choices[w] === words[places[mine.n]] && !mine.used.includes(w))]?.classList.add('show');
  function draw(fresh) {
    slots.forEach((x, i) => {
      const at = places.indexOf(i);
      const filled = at >= 0 && at < mine.n;
      x.textContent = at < 0 || filled ? words[i] : season === 2 ? (l === 'zh' ? '＿＿' : '___') : '';
      x.classList.toggle('given', at < 0);
      x.classList.toggle('lit', filled || (season === 2 && at === mine.n));
      x.classList.toggle('fresh', !!fresh && filled && at === mine.n - 1);
    });
    tiles.forEach((x, i) => { const used = mine.used.includes(order[i]); x.classList.toggle('used', used); x.disabled = used; });
    peeks.forEach((x) => { x.classList.toggle('used', isDone()); x.disabled = isDone(); });
  }
  draw();
  if (mine.tries >= 3 && !isDone()) show();
  const message = t(isDone() ? end : start);
  say(message, !again);

  const forward = () => { if (!g.verse) { play('tap'); say(t('verseFirst')); return; } goOn(id, season); };
  const other = l === 'en' ? 'zh' : 'en';
  const change = button('btn flat', null, () => go('verse', { id, season, l: other, keep: true }), t('verseIn', {}, other));
  change.lang = other === 'zh' ? 'zh-Hant-TW' : 'en';
  const lang = l === 'zh' ? 'zh-Hant-TW' : 'en';
  const hear = button('btn flat pale', t('hearVerse'), () => listen(id, l), el('span', {}, t('listen')), icon('speaker'));
  const ref = wide ? el('strong', { class: 'ref', lang }, reference(v, l)) : el('strong', { class: 'ref', lang }, v.ref[l], el('br'), versionName(v, l));
  return { node: page({ background: `s_night_${device()}`, dark: true, cls: 'verse', bar: { title: t('lightTheVerse'), sub: titleLine(s, season), onBack: () => go('story', { id, season }) } },
    el('div', { class: 'versebody', style: `--cols:${cols}` },
      el('div', { class: 'card sheet' }, el('div', { class: 'slots', lang }, slots), el('div', { class: 'refline' }, ref, el('span', { class: 'two' }, change, hear))),
      byHeart ? el('div', { class: 'wordtiles peeks' }, peeks) : el('div', { class: `wordtiles ${season === 2 ? 'four' : ''}`, lang }, tiles),
      el('div', { class: 'guide' }, art('i_wise', 'wise', t('guide')), bubble, wide ? wideButton(t('next'), forward, { gold: true, mark: 'next' }) : roundButton('next', t('next'), forward, 'gold')))),
  onLeave: () => { stop(); save(); } };
}
