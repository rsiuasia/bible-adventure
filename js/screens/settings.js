import { el, art, button, page, wideButton, dayBackground, isWide } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go, redraw } from '../router.js';
import { data } from '../content.js';
import * as store from '../store.js';
import { player, apply, switchLanguage } from '../session.js';
import { refreshVoice } from '../voice.js';

const isTablet = () => Math.min(screen.width, screen.height) >= 700;

export default function settings({ from }) {
  // From the login page, Settings belongs to the player who played last.
  const p = player() || store.getPlayer(store.getApp().last) || store.listPlayers()[0] || null;
  const wide = isWide();
  const changePin = () => go('pin', { to: 'change', params: { from } });
  const change = (values) => { Object.assign(p, values); store.save(p); apply(p); redraw(); };
  const choice = (label, options, value, onPick) => el('div', { class: 'row' }, el('span', {}, label),
    el('div', { class: 'choice', role: 'group', 'aria-label': label, style: `--n:${options.length}` }, options.map(([v, words, l]) => {
      const b = button(v === value ? 'on' : '', null, () => onPick(v), words);
      b.setAttribute('aria-pressed', v === value);
      if (l) b.lang = l;
      return b;
    })));
  const card = (title, ...rest) => el('section', { class: 'card' }, title && el('h2', {}, title), ...rest);

  const about = p && card(p.name,
    choice(t('difficulty'), [[0, t('easier')], [1, t(wide ? 'justRight' : 'right')], [2, t('harder')]], p.difficulty, (difficulty) => change({ difficulty })),
    el('div', { class: 'levels', role: 'img', 'aria-label': t('levels') }, [1, 2, 3].map((n) => el('div', {}, el('i', { class: 'l' + n }), el('span', {}, t('seasonN', { n }), el('br'), el('small', {}, t('levelN', { n: store.level(p, n) })))))),
    choice(t('nextSeason'), [['opens', t('opens')], ['ask', t('askMe')]], p.nextSeason, (nextSeason) => change({ nextSeason })));
  const language = card(t('language'),
    choice(t('wholeApp'), [['en', 'English', 'en'], ['zh', '中文', 'zh-Hant-TW']], getLang(), (l) => { switchLanguage(l, p); refreshVoice(); redraw(); }),
    p && choice(t('voice'), [['parent', t('dad')], ['device', t(isTablet() ? 'ipad' : 'iphone')]], p.voice, (voice) => change({ voice })));
  const teacherFaces = ['queen', 'king'].map((k) => {
    const b = button('tface', t(k), () => { store.saveApp({ teacher: k }); redraw(); }, art('b_' + k));
    b.setAttribute('aria-pressed', store.getApp().teacher === k);
    return b;
  });
  const onOff = (label, key) => p && choice(label, [[false, t('off')], [true, t('on')]], p[key], (v) => change({ [key]: v }));
  const sound = card(wide ? t('sound') : null, onOff(t('readAloud'), 'readAloud'), onOff(t('soundEffects'), 'effects'),
    el('div', { class: 'row' }, el('span', {}, t(wide ? 'teacherPicture' : 'teacher')), el('div', { class: 'faces' }, !wide && button('soft', null, changePin, t('changePin')), teacherFaces)));
  const verse = data.verses[34];
  const quote = getLang() === 'zh' ? `「${verse.zh.text}」` : verse.en.text;
  const record = card(t('recordVerse'), wide && el('p', {}, quote), wideButton(t('record'), () => go('recordings', { from }), { gold: true, mark: 'mic' }));
  record.classList.add('record');
  // Next to the PIN row on the iPad, in its own card on the iPhone.
  const backup = el('div', { class: 'row' }, el('span', {}, t('playersBackup')), button('soft', t('playersBackup'), () => go('players', { from }), t('open')));
  const grown = card(t('grownUps'), wide && el('div', { class: 'row' }, el('span', {}, t('teacherPin')), button('soft', t('changePin'), changePin, t('change'))), backup);
  grown.classList.add('grownups');
  const bible = button('bibleline', null, () => go('bibleText', { from }), t('bibleText'));
  const back = () => go(from === 'login' ? 'login' : 'map');
  return { node: page({ background: dayBackground(), cls: 'settings', bar: { title: t('settings'), onBack: back, onHome: () => go(player() ? 'map' : 'login') } },
    el('div', { class: 'body scroll' }, wide
      ? el('div', { class: 'cols' }, el('div', {}, about, sound), el('div', {}, language, record, grown))
      : el('div', { class: 'cols' }, about, language, sound, record, grown), bible)) };
}

export function bibleText({ from }) {
  return { node: page({ background: dayBackground(), cls: 'bible', bar: { title: t('bibleTextTitle'), onBack: () => go('settings', { from }), onHome: () => go(player() ? 'map' : 'login') } },
    el('div', { class: 'card notice scroll' }, el('p', { lang: 'en' }, data.notice.en), el('p', { lang: 'zh-Hant-TW' }, data.notice.zh))) };
}
