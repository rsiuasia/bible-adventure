// The teacher PIN. It opens Teacher mode or the next season, and it can be changed here.
import { el, art, button, page, wideButton, dayBackground, guideSays } from '../ui.js';
import { t } from '../i18n.js';
import { go } from '../router.js';
import * as store from '../store.js';
import { player, inClass, leaveSession } from '../session.js';
import { autoSpeak, stop } from '../voice.js';
import { play } from '../sound.js';
import { unlock } from '../teacher/state.js';

/** It only keeps children away. It is not real security. */
export const rightPin = () => store.getApp().pin || '2027';

/** What the PIN is for: the next season, a new PIN, or a screen of Teacher mode. */
function purpose({ season, id, to, params }) {
  const p = player();
  if (season) return {
    title: t('teacherPin'), words: t('grownOpens', { n: season }), label: t('startSeason', { n: season }),
    back: () => (id ? go('story', { id }) : go('seasonDone', { season: season - 1 })),
    right: () => { store.openSeason(p, season); play('done'); go('map'); },
  };
  if (to === 'change') return { title: t('changePin'), words: t('pinNow'), label: t('next'), back: () => go('settings', params) };
  if (to === 'players') return { title: t('playersBackup'), words: t('forGrownUps'), label: t('open'), back: () => go('settings', { from: 'login', ...params }), right: () => { leaveSession(); unlock(); go(to); } };
  return {
    title: t('teacher'), words: t('teacherLocked'), label: t('openTeacher'),
    back: () => (inClass() ? go('story', { id: p.here }) : go('login')),
    right: () => { leaveSession(); unlock(); go(to, params); },
  };
}

export default function pin(options) {
  const job = purpose(options);
  let typed = '';
  let fresh = null; // the new PIN, typed once
  let known = false; // the PIN in use was typed first
  const dots = [0, 1, 2, 3].map(() => el('i'));
  const row = el('div', { class: 'pindots', role: 'img' }, dots);
  const title = el('h2', {}, options.to === 'change' ? job.title : t('enterPin'));
  const words = el('p', { 'aria-live': 'polite' }, job.words);
  const say = (line) => { words.textContent = line; autoSpeak(line); };
  const draw = () => {
    dots.forEach((d, i) => d.classList.toggle('on', i < typed.length));
    row.setAttribute('aria-label', t('pinDots', { n: typed.length }));
    open.classList.toggle('waiting', typed.length < 4);
    open.setAttribute('aria-disabled', typed.length < 4);
  };
  const type = (n) => { if (typed.length < 4) { typed += n; draw(); } };
  function change(now) {
    if (!known) { known = true; say(t('pinNew')); return; }
    if (!fresh) { fresh = now; say(t('pinAgain')); return; }
    if (fresh !== now) { fresh = null; play('wrong'); say(t('pinDiffers')); return; }
    store.saveApp({ pin: now });
    play('done');
    job.back();
    guideSays(t('pinChanged'));
  }
  const open = wideButton(job.label, () => {
    if (typed.length < 4) return;
    const now = typed;
    typed = '';
    if (!known && now !== rightPin()) { play('wrong'); say(t('wrongPin')); } else if (job.right) job.right(); else change(now);
    draw();
  }, { gold: true, mark: 'next' });
  const digit = (n) => button('digit', null, () => type(n), n);
  draw();
  return { node: page({ background: dayBackground(), cls: 'pin', bar: { title: job.title, onBack: job.back, onHome: () => go(player() ? 'map' : 'login') } },
    el('div', { class: 'card pinbox' },
      el('div', { class: 'who' }, art('b_' + store.getApp().teacher, 'round-art skyback', t('teacher')), title, words, row),
      el('div', { class: 'pad' }, el('div', { class: 'digits' }, [...'123456789'].map(digit), el('span'), digit('0'), button('erase', null, () => { typed = typed.slice(0, -1); draw(); }, t('deleteRecord'))), open))), onLeave: stop };
}
