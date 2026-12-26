// The verse, Season 1: put the words in order.
import { el, art, button, icon, page, wideButton, roundButton, guideSays, device, isWide } from '../ui.js';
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
import { goOn } from './story.js';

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
  // Comes back as it was. A verse that is done starts again in a new order.
  if (!all[l] || (all[l].n >= words.length && !again && !keep)) all[l] = { n: 0, seed: newSeed(), used: [], tries: 0 };
  const mine = all[l];
  const save = () => store.save(p);
  save();
  const order = rng(mine.seed).shuffle(words.map((_, i) => i));
  const wide = isWide();
  const cols = wide ? Math.max(4, Math.ceil(words.length / 2)) : 3;

  const bubble = el('div', { class: 'bubble', 'aria-live': 'polite' });
  const say = (line, aloud = true) => { bubble.textContent = line; if (aloud) autoSpeak(line); };
  const slots = words.map(() => el('div', { class: 'slot' }));
  const tiles = order.map((w) => button('wordtile pick', words[w], () => {
    if (mine.used.includes(w) || mine.n >= words.length) return;
    if (words[w] !== words[mine.n]) {
      play('wrong');
      mine.tries++;
      save();
      tilt(tiles, tiles[order.indexOf(w)]);
      if (mine.tries >= 3) { show(); say(t('showAnswer')); } else say(t('verseWrong'));
      return;
    }
    mine.used.push(w);
    mine.n++;
    mine.tries = 0;
    tiles.forEach((x) => x.classList.remove('wrong', 'show'));
    const done = mine.n >= words.length;
    if (done) g.verse = true;
    save();
    draw(true);
    play(done ? 'done' : 'right');
    say(t(done ? 'verseDone' : 'verseStart'));
  }, el('span', {}, words[w]), el('span', { class: 'mark no' }, '?')));
  const show = () => tiles[order.findIndex((w) => words[w] === words[mine.n] && !mine.used.includes(w))]?.classList.add('show');
  function draw(fresh) {
    slots.forEach((x, i) => {
      x.textContent = i < mine.n ? words[i] : '';
      x.classList.toggle('lit', i < mine.n);
      x.classList.toggle('fresh', !!fresh && i === mine.n - 1);
    });
    tiles.forEach((x, i) => { const used = mine.used.includes(order[i]); x.classList.toggle('used', used); x.disabled = used; });
  }
  draw();
  if (mine.tries >= 3 && mine.n < words.length) show();
  const message = t(mine.n >= words.length ? 'verseDone' : 'verseStart');
  say(message, !again);

  const forward = () => { if (!g.verse) { play('tap'); say(t('verseFirst')); return; } goOn(id, season); };
  const other = l === 'en' ? 'zh' : 'en';
  const change = button('btn flat', null, () => go('verse', { id, season, l: other, keep: true }), t('verseIn', {}, other));
  change.lang = other === 'zh' ? 'zh-Hant-TW' : 'en';
  const lang = l === 'zh' ? 'zh-Hant-TW' : 'en';
  const hear = button('btn flat pale', t('hearVerse'), () => listen(id, l), el('span', {}, t('listen')), icon('speaker'));
  const ref = wide ? el('strong', { class: 'ref', lang }, reference(v, l)) : el('strong', { class: 'ref', lang }, v.ref[l], el('br'), versionName(v, l));
  return { node: page({ background: `s_night_${device()}`, dark: true, cls: 'verse', bar: { title: t('lightTheVerse'), sub: pick(s.title), onBack: () => go('story', { id }) } },
    el('div', { class: 'versebody', style: `--cols:${cols}` },
      el('div', { class: 'card sheet' }, el('div', { class: 'slots', lang }, slots), el('div', { class: 'refline' }, ref, el('span', { class: 'two' }, change, hear))),
      el('div', { class: 'wordtiles', lang }, tiles),
      el('div', { class: 'guide' }, art('i_wise', 'wise', t('guide')), bubble, wide ? wideButton(t('next'), forward, { gold: true, mark: 'next' }) : roundButton('next', t('next'), forward, 'gold')))),
  onLeave: () => { stop(); save(); } };
}
