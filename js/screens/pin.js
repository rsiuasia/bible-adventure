// The teacher PIN. A grown-up uses it to open the next season.
import { el, art, button, page, wideButton, dayBackground } from '../ui.js';
import { t } from '../i18n.js';
import { go } from '../router.js';
import * as store from '../store.js';
import { player } from '../session.js';
import { autoSpeak, stop } from '../voice.js';
import { play } from '../sound.js';

/** It only keeps children away. It is not real security. */
export const rightPin = () => store.getApp().pin || '2027';

export default function pin({ season, id }) {
  const p = player();
  const back = () => (id ? go('story', { id }) : go('seasonDone', { season: season - 1 }));
  let typed = '';
  const dots = [0, 1, 2, 3].map(() => el('i'));
  const row = el('div', { class: 'pindots', role: 'img' }, dots);
  const words = el('p', { 'aria-live': 'polite' }, t('grownOpens', { n: season }));
  const draw = () => {
    dots.forEach((d, i) => d.classList.toggle('on', i < typed.length));
    row.setAttribute('aria-label', t('pinDots', { n: typed.length }));
    open.classList.toggle('waiting', typed.length < 4);
    open.setAttribute('aria-disabled', typed.length < 4);
  };
  const type = (n) => { if (typed.length < 4) { typed += n; draw(); } };
  const open = wideButton(t('startSeason', { n: season }), () => {
    if (typed.length < 4) return;
    if (typed !== rightPin()) { typed = ''; play('wrong'); words.textContent = t('wrongPin'); autoSpeak(words.textContent); draw(); return; }
    store.openSeason(p, season);
    play('done');
    go('map');
  }, { gold: true, mark: 'next' });
  const digit = (n) => button('digit', null, () => type(n), n);
  draw();
  return { node: page({ background: dayBackground(), cls: 'pin', bar: { title: t('teacherPin'), onBack: back } },
    el('div', { class: 'card pinbox' },
      el('div', { class: 'who' }, art('b_' + store.getApp().teacher, 'round-art skyback', t('teacher')), el('h2', {}, t('enterPin')), words, row),
      el('div', { class: 'pad' }, el('div', { class: 'digits' }, [...'123456789'].map(digit), el('span'), digit('0'), button('erase', null, () => { typed = typed.slice(0, -1); draw(); }, t('deleteRecord'))), open))), onLeave: stop };
}
