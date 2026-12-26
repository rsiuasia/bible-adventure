// One lesson of 45 minutes: six steps, and a timer that only the teacher starts.
import { el, button, icon, page, wideButton, comingSoon, dayBackground, isWide } from '../ui.js';
import { t, pick } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find, questionsFor } from '../content.js';
import { enterClass } from '../session.js';
import { play } from '../sound.js';
import { teacherBar } from './lessons.js';
import { lock } from './state.js';

// The timer goes on while the teacher looks at the answers or opens the story.
let timer = { key: '', left: 0, end: 0 };
const secondsLeft = () => (timer.end ? Math.max(0, Math.ceil((timer.end - Date.now()) / 1000)) : timer.left);

/** The words of one step. Without a full lesson, only the approved outline is shown. */
function content(id, name, index) {
  const lesson = pick(data.lessons.stories[id]);
  if (lesson.steps) return lesson.steps[index];
  const s = find(id);
  const verse = data.verses[id];
  return {
    song: { todo: [lesson.song] },
    iceBreaker: { todo: [lesson.iceBreaker], need: lesson.need },
    story: { todo: [`${pick(s.title)}${t('comma')}${pick(s.passage)}`], jesus: lesson.jesusLink },
    craft: { todo: [lesson.craft], younger: lesson.youngerChildren, need: lesson.need },
    summary: { todo: questionsFor(id, 1).map((q) => pick(q).ask) },
    prayer: { todo: [lesson.prayer], verse: verse && pick(verse) && `${pick(verse).text} (${pick(verse.ref)})` },
  }[name];
}

export default function lesson({ id, step }) {
  // Coming back to a lesson opens the step the teacher was on.
  const at = step ?? (timer.key.startsWith(id + '.') ? Number(timer.key.split('.')[1]) : 0);
  const wide = isWide();
  const steps = data.lessons.steps;
  const now = steps[at];
  const x = content(id, now.name, at);
  const full = now.minutes * 60;
  const key = `${id}.${at}`;
  if (timer.key !== key) timer = { key, left: full, end: 0 };

  const clock = el('span', { class: 'time' });
  const word = el('span', { class: 'doing' });
  const draw = () => {
    const n = secondsLeft();
    if (timer.end && !n) { timer.end = 0; timer.left = 0; play('done'); }
    clock.textContent = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
    word.textContent = t(timer.end ? 'pause' : 'start');
  };
  draw();
  const beat = setInterval(draw, 200);
  const clockButton = button('btn gold clock', null, () => {
    if (timer.end) { timer.left = secondsLeft(); timer.end = 0; } else { timer.left = timer.left || full; timer.end = Date.now() + timer.left * 1000; }
    draw();
  }, icon('clock'), clock, word);
  clockButton.title = t('startPause');

  const open = (n) => go('lesson', { id, step: n });
  const time = (m) => `0:${String(m).padStart(2, '0')}`;
  const tabs = steps.map((s, i) => {
    const b = button(`step ${i === at ? 'gold' : ''}`, `${t(s.name)}${t('comma')}${t('minutes', { n: s.minutes })}`, () => open(i),
      el('strong', {}, time(s.at)), wide && el('span', { class: 'name' }, t(s.name)), el('small', {}, t('minutes', { n: s.minutes })));
    b.setAttribute('aria-pressed', i === at);
    return b;
  });
  const box = (cls, title, words) => words && el('section', { class: 'note ' + cls }, el('h3', {}, title), el('p', {}, words));
  const start = () => {
    if (!find(id).ready) { comingSoon(); return; }
    lock(); // the iPad may go to the children now
    enterClass(id);
    go('pages', { id, season: 1 });
  };
  const last = at === steps.length - 1;
  const actions = el('div', { class: 'lessonactions' }, wideButton(t(wide ? 'openStory' : 'story'), start), wideButton(t('answers'), () => go('answers', { id, from: 'lesson', step: at })),
    wideButton(t(wide ? 'nextStep' : 'next'), () => { if (!last) open(at + 1); }, { gold: true, mark: 'next', cls: last ? 'waiting' : '' }));
  if (last) actions.lastChild.setAttribute('aria-disabled', true);
  const plan = el('div', { class: 'card plan' },
    el('header', {}, el('h2', {}, t(now.name)), clockButton),
    el('div', { class: `planwords scroll ${pick(data.lessons.stories[id]).steps ? '' : 'outline'}` },
      el(x.todo.length > 1 ? 'ol' : 'div', { class: 'todo' }, x.todo.map((words, i) => (x.todo.length > 1 ? el('li', {}, el('b', {}, String(i + 1)), el('p', {}, words)) : el('p', {}, words)))),
      box('speak', t('sayThis'), x.say), box('speak', t('verse'), x.verse), box('speak', t('linkJesus'), x.jesus), box('younger', t('younger'), x.younger), box('need', t('need'), x.need)),
    wide && actions);
  return { node: page({ background: dayBackground(), cls: 'lesson', bar: teacherBar({ title: pick(find(id).title), sub: t('lessonSub'), onBack: () => go('teacher', { chapter: find(id).chapter }) }) },
    el('div', { class: 'teachbody' }, el('nav', { class: 'steps' }, tabs), plan), !wide && actions), onLeave: () => clearInterval(beat) };
}
