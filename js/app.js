import { loadContent, data } from './content.js';
import { setLang } from './i18n.js';
import { t } from './i18n.js';
import * as store from './store.js';
import { register, go, redraw, where } from './router.js';
import { unlock } from './sound.js';
import { initVoice, unlockVoice } from './voice.js';
import { el, art } from './ui.js';
import login from './screens/login.js';
import newplayer from './screens/newplayer.js';
import map from './screens/map.js';
import story from './screens/story.js';
import pages from './screens/pages.js';
import settings, { bibleText } from './screens/settings.js';
import verse from './screens/verse.js';
import quiz from './screens/quiz.js';
import { talk, finish, seasonDone, lamps } from './screens/finish.js';
import pin from './screens/pin.js';
import teacher from './teacher/lessons.js';
import lesson from './teacher/lesson.js';
import answers from './teacher/answers.js';
import { guarded } from './teacher/state.js';
import players from './screens/players.js';
import people from './screens/people.js';
import samples from './screens/samples.js';
import recordings from './screens/recordings.js';
import game from './games/game.js';

const root = document.documentElement;
/** 1rem is 10 units of the design. The design is 1180 x 820 (wide) or 390 x 844 (tall). */
function fit() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const wide = w > h;
  const scale = wide ? Math.min(w / 1180, h / 820) : w < 500 ? Math.min(w / 390, h / 640) : Math.min(w / 390, h / 844);
  root.classList.toggle('wide', wide);
  root.classList.toggle('tall', !wide);
  root.classList.toggle('sideways', wide && h < 500);
  root.classList.toggle('short', !wide && h / scale < 760);
  root.style.fontSize = scale * 10 + 'px';
}
let size = '';
function onResize() {
  if (document.activeElement?.tagName === 'INPUT') return; // the keyboard is open
  const now = innerWidth + 'x' + innerHeight;
  if (now === size) return;
  size = now;
  fit();
  redraw();
}

function guardGestures() {
  for (const name of ['gesturestart', 'gesturechange', 'contextmenu', 'dragstart']) document.addEventListener(name, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
  for (const name of ['pointerdown', 'pointerup', 'click', 'keydown']) document.addEventListener(name, () => { unlock(); if (name !== 'pointerdown') unlockVoice(); }, { capture: true });
  document.addEventListener('focusout', () => setTimeout(() => { window.scrollTo(0, 0); onResize(); }, 50));
}

async function start() {
  const preview = new URLSearchParams(location.search).get('preview') === '1';
  await loadContent(preview);
  store.init(data.version, preview);
  console.info('Bible Adventure ' + data.version);
  setLang(store.getApp().lang || (/^zh/i.test(navigator.language) ? 'zh' : 'en'));
  register({ login, newplayer, map, story, pages, settings, bibleText, game, verse, quiz, talk, finish, seasonDone, lamps, recordings, samples, people, players: guarded('players', players), pin, teacher: guarded('teacher', teacher), lesson: guarded('lesson', lesson), answers: guarded('answers', answers) });
  initVoice();
  fit();
  size = innerWidth + 'x' + innerHeight;
  window.addEventListener('resize', onResize);
  guardGestures();
  const card = document.getElementById('turn');
  const drawTurn = () => card.replaceChildren(el('div', { class: 'card say' }, art('i_wise', 'wise'), el('p', {}, t('turnPhone'))));
  drawTurn();
  new MutationObserver(drawTurn).observe(root, { attributes: true, attributeFilter: ['lang'] });
  await Promise.race([Promise.all(['700 20px "Baloo 2"', '400 20px Andika', '700 20px Andika', '400 20px Huninn'].map((f) => document.fonts.load(f, 'A羊'))), new Promise((r) => setTimeout(r, 2500))]);
  go('login');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((e) => console.warn('Offline copy is not available', e));
}
start();
export { where };
