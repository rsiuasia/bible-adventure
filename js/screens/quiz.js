// Five questions. After a wrong answer the child reads that page of the story again.
import { el, art, button, icon, page, wideButton, roundButton, speakerButton, device, isWide, preload } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find, questionsFor } from '../content.js';
import * as store from '../store.js';
import { player, inClass } from '../session.js';
import { titleLine } from './story.js';
import { rng, newSeed } from '../rng.js';
import { speak, autoSpeak, stop, readPage } from '../voice.js';
import { hasRecording, pageKey } from '../record.js';
import { play } from '../sound.js';

/** A new order of the three choices. The right answer (0) also moves to a new place. */
export function newOrder(seed, old) {
  const r = rng(seed);
  let order;
  do { order = r.shuffle([0, 1, 2]); } while (old && order.indexOf(0) === old.indexOf(0));
  return order;
}

export default function quiz({ id, season, again }) {
  const p = player();
  const s = find(id);
  const d = device();
  const wide = isWide();
  const g = store.progress(p, id, season);
  const list = questionsFor(id, season);
  const start = (n) => ({ n, view: 'ask', turn: 0, picked: null, ok: false, order: newOrder(newSeed()) });
  if (!g.q || (!again && g.quiz && g.q.ok && g.q.n === list.length - 1 && !g.q.now)) g.q = start(0);
  const state = g.q;
  delete state.now;
  store.save(p);
  const q = list[state.n];
  const words = pick(q);
  const life = q.kind !== 'story';
  const from = q.pageStory || id;
  // A page of another story comes from the question itself, until that story is ready.
  const pages = data.full[from]?.pages || [];
  const reading = pages[q.page - 1] || { page: null, en: { text: q.read?.en }, zh: { text: q.read?.zh }, picture: find(from).art.scene, alt: find(from).title };
  const last = state.n === list.length - 1;
  const choices = [words.answer, ...words.wrong];
  const talk = life && state.ok;
  preload([reading.picture[d], 'i_lamp', 'i_lampoff', 'i_talk', ...list.map((x) => x.picture?.[d])]);

  /** Changes something, saves it, and draws the screen again. */
  const move = (change) => { Object.assign(state, change, { now: true }); store.save(p); go('quiz', { id, season }); };
  const forward = () => {
    if (!state.ok) { bubble.textContent = t(state.view === 'ask' ? 'answerFirst' : 'readPart'); autoSpeak(bubble.textContent); return; }
    if (!last) { g.q = start(state.n + 1); store.save(p); go('quiz', { id, season }); return; }
    go('talk', { id, season });
  };
  const choose = (i) => {
    if (state.ok) return;
    if (i !== 0) { play('wrong'); move({ view: 'wrong', picked: i }); return; }
    if (last) g.quiz = true;
    play(last ? 'done' : 'right');
    move({ ok: true, picked: 0 });
  };

  const message = state.view === 'wrong' ? t('readPart')
    : state.view === 'read' ? t(life ? 'pageShows' : 'lookHere')
      : state.ok ? pick(data.full[id].quizYes[season])[state.n]
        : t(state.turn > 0 ? 'tryAgain' : life ? 'whatDo' : 'fromStory');
  const ask = t(life ? 'pickBest' : 'pickRight');
  const letters = ['A', 'B', 'C'];
  const stops = (x) => (/[.!?。！？]$/.test(x) ? x : x + (getLang() === 'zh' ? '。' : '.'));
  const question = [words.ask, ...state.order.map((i, k) => `${letters[k]}${getLang() === 'zh' ? '，' : ', '}${stops(choices[i])}`)].join(' ');
  const wrongTitle = t(life ? 'betterWay' : 'notAnswer');

  let inside;
  let aloud = () => speak(question);
  if (state.view === 'wrong') {
    aloud = () => speak(`${stops(wrongTitle)} ${t('readThen')}`);
    inside = el('div', { class: 'wrongview' }, art('i_wise', 'wise'), el('h2', {}, wrongTitle), el('span', { class: 'chosen' }, choices[state.picked]), el('p', {}, t('readThen')),
      wideButton(t('readAgain'), () => move({ view: 'read' }), { gold: true, mark: 'next' }));
  } else if (state.view === 'read') {
    const text = pick(reading).text;
    aloud = () => (reading.page ? readPage(from, reading.page, text) : speak(text));
    const speaker = speakerButton(aloud);
    if (reading.page) hasRecording(pageKey(from, reading.page, getLang())).then((yes) => { if (yes) speaker.classList.remove('speaker'); });
    const name = from === id ? t('storyPageOf', { n: q.page, m: pages.length }) : pick(find(from).title);
    inside = el('div', { class: 'readview' }, el('div', { class: 'quizpicture' }, art(reading.picture[d], '', pick(reading.alt))),
      el('div', {}, el('small', {}, name), el('div', { class: 'readline' }, el('p', {}, text), speaker)),
      wideButton(t('backToQuestion'), () => move({ view: 'ask', turn: state.turn + 1, picked: null, order: newOrder(newSeed(), state.order) }), { gold: true, mark: 'next' }));
    if (!wide) reading.focus && (inside.querySelector('img').style.objectPosition = reading.focus);
  } else {
    const picture = talk
      ? el('div', { class: 'quizpicture talkcard' }, art('i_talk'), el('div', {}, el('h3', {}, t(inClass() ? 'talkAbout' : 'talkWith')), el('p', {}, words.talk)))
      : el('div', { class: 'quizpicture' }, life ? art(q.picture[d], 'life', pick(q.alt)) : art(s.art.scene[d], 'scenery'), life && el('span', { class: 'kind' }, t(q.kind === 'self' ? 'inHeart' : 'withOthers')));
    const answers = state.order.map((i, k) => button(`reply pick ${state.ok ? (i === 0 ? 'right' : 'rest') : ''}`, `${letters[k]}, ${choices[i]}`, () => choose(i),
      el('b', {}, letters[k]), el('span', {}, choices[i]), el('span', { class: 'mark yes' }, icon('check'))));
    inside = el('div', { class: 'askview' }, picture, el('div', { class: 'questionline' }, el('h2', {}, words.ask), !wide && speakerButton(() => aloud())), el('div', { class: 'replies' }, answers));
  }
  const heard = state.view === 'ask' && state.ok ? `${message} ${talk ? words.talk : ''}` : null;
  if (!again) {
    if (heard) autoSpeak(heard);
    else if (state.view === 'ask') autoSpeak(question);
    else if (state.view === 'wrong') autoSpeak(`${stops(wrongTitle)} ${t('readThen')}`);
    else if (reading.page) readPage(from, reading.page, pick(reading).text, true);
    else autoSpeak(pick(reading).text);
  }

  const bubble = el('div', { class: 'bubble', 'aria-live': 'polite' }, message);
  const guide = [art('i_wise', 'wise', t('guide')), bubble];
  const lit = state.n + (state.ok ? 1 : 0);
  const lamps = el('div', { class: 'five' }, list.map((_, i) => art(i < lit ? 'i_lamp' : 'i_lampoff', i < lit ? 'lit' : '')));
  const label = t(last ? 'talk' : 'next');
  const next = wide ? wideButton(label, forward, { gold: true, mark: 'next' }) : roundButton('next', last ? label : t('nextQuestion'), forward, 'gold');
  next.classList.toggle('waiting', !state.ok);
  next.setAttribute('aria-disabled', !state.ok);
  const board = el('div', { class: `board view-${state.view}` }, inside);
  const count = t('questionOf', { n: state.n + 1 });
  const body = wide
    ? [el('div', { class: 'play' }, board, el('div', { class: 'aside' },
      el('div', { class: 'card askcard' }, el('p', {}, ask), speakerButton(() => aloud())),
      el('div', { class: 'guide' }, guide),
      el('div', { class: 'card count' }, el('h2', {}, count), lamps), next))]
    : [board, el('div', { class: 'guide' }, guide, next), el('div', { class: 'card count' }, el('strong', { 'aria-label': count }, t('questionWord'), el('br'), t('ofFive', { n: state.n + 1 })), lamps)];
  return { node: page({ background: s.art.background[d], cls: 'quiz', bar: { title: t('storyQuestions'), sub: titleLine(s, season), onBack: () => go('story', { id, season }) } }, ...body), onLeave: stop };
}
