import { el, art, icon, button, guideSays, preload, device, isWide } from '../ui.js';
import { t, getLang, pick } from '../i18n.js';
import { go, redraw } from '../router.js';
import { data } from '../content.js';
import * as store from '../store.js';
import { enter, leaveSession, switchLanguage } from '../session.js';
import { stop, refreshVoice } from '../voice.js';
import { lock } from '../teacher/state.js';

const isTab = () => /iPad|iPhone|iPod/.test(navigator.userAgent + (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 ? 'iPad' : '')) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
let toldHome = false;

export default function login() {
  stop();
  leaveSession();
  lock();
  const d = device();
  preload([`s_map_${d}`, `s_day_${d}`, 'i_lampoff', 'i_lamp', 'b_shepherd', 'b_king', 'b_queen', ...['noah', 'moses', 'esther'].map((x) => 'b_' + x), 'i_stable', 'i_chest', 'i_sun', ...Object.values(data.full).map((x) => x.icon)]);
  const other = getLang() === 'en' ? 'zh' : 'en';
  const tile = (picture, name, note, onTap, extra) => button('player', null, onTap,
    el('span', { class: 'face' }, art(picture)), el('span', { class: 'who' }, el('strong', {}, name), el('small', {}, note)), extra);
  const everyone = [...store.listPlayers(), store.previewPlayer()].filter(Boolean);
  const tiles = everyone.map((p) => {
    const n = store.countFinished(p, 1);
    return tile('t_kid_' + p.picture, p.name, n === 1 ? t('lanterns1') : t('lanterns', { n }), () => { enter(p); refreshVoice(); go(p.id === store.PREVIEW ? 'samples' : 'map'); });
  });
  everyone.forEach((p, i) => { if ([...p.name].reduce((n, c) => n + (c > '\u2e7f' ? 2 : 1), 0) > 7) tiles[i].classList.add('long'); });
  const add = button('player add', null, () => (store.listPlayers().length >= store.MAX_PLAYERS ? guideSays(t('full')) : go('newplayer')),
    el('span', { class: 'plus' }, icon('plus')), el('span', { class: 'who' }, getLang() === 'zh' ? [t('newPlayer').slice(0, 2), el('br'), t('newPlayer').slice(2)] : t('newPlayer')));
  const teacher = tile('b_' + store.getApp().teacher, t('teacher'), t('lessonPlans'), () => go('pin', { to: 'teacher' }), el('span', { class: 'locktag' }, icon('lock')));
  teacher.classList.add('teacher');
  const row = el('div', { class: 'players scroll' }, el('div', { class: 'inner' }, tiles, add, teacher));
  const title = t('appTitle');
  const lines = isWide() ? [title] : getLang() === 'zh' ? [title.slice(0, 2), el('br'), title.slice(2)] : [title.split(' ')[0], el('br'), title.split(' ')[1]];
  const m = data.motto;
  const node = el('div', { class: 'page login' }, art(isWide() || innerWidth >= 500 ? 's_start_ipad' : 's_start_iphone', 'bg'),
    el('div', { class: 'brand' }, el('h1', {}, lines), el('p', {}, el('span', {}, pick(m)), ' ', el('small', {}, pick(m.ref)))),
    el('button', { type: 'button', class: 'pill left', lang: other === 'zh' ? 'zh-Hant-TW' : 'en', onclick: () => { switchLanguage(other); refreshVoice(); redraw(); } }, other === 'zh' ? '中文' : 'English'),
    button('pill right', null, () => go('settings', { from: 'login' }), art('i_gear'), t('settings')),
    row);
  if (isTab() && !toldHome) { toldHome = true; setTimeout(() => guideSays(t('addHome')), 0); }
  return { node };
}
