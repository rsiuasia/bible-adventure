// The frame around every game: question, guide, verse panel, Hint and Next.
import { hop, el, art, page, wideButton, roundButton, speakerButton, device, isWide } from '../ui.js';
import { t, pick, storyLines } from '../i18n.js';
import { go, redraw } from '../router.js';
import { data, story as find, gameList, fullOf } from '../content.js';
import * as store from '../store.js';
import { player } from '../session.js';
import { newSeed } from '../rng.js';
import { boardKey, classBoard } from './generate.js';
import { speak, autoSpeak, stop } from '../voice.js';
import { play } from '../sound.js';
import { goOn } from '../screens/story.js';
import maze from './maze.js';
import match from './match.js';
import odd from './odd.js';
import sounds from './sounds.js';
import crossword from './crossword.js';
import missing from './missing.js';
import { sums, balance } from './numbers.js';
import path from './path.js';
import next from './next.js';
import differences from './differences.js';
import wordsearch from './wordsearch.js';
import wordpicture from './wordpicture.js';

const games = { maze, match, odd, sounds, crossword, missing, sums, balance, path, next, differences, wordsearch, wordpicture };

/** The saved board of an unfinished game, or a new board that was never used. */
function getBoard(p, id, season, name, again) {
  const slot = `${id}.${season}.${name}`;
  const level = store.level(p, season);
  const old = p.boards[slot];
  if (old && (again || (!old.finished && old.level === level))) return old;
  if (p.id === store.CLASS) {
    const board = classBoard(id, season, name, level, device());
    p.boards[slot] = board;
    store.save(p);
    return board;
  }
  const used = (p.used[name] ??= []);
  const full = fullOf(id);
  let board;
  let times = 0;
  do {
    const seed = newSeed();
    board = { seed, level, device: device(), tries: 0, finished: false, state: {} };
    // The written sums come first. After that, new ones are made.
    if (games[name].written && !times && level === season + 1) board.written = true;
    board.key = games[name].key ? boardKey(games[name].key(board, full, season)) : null;
    // A very small game can run out of new boards; then an old one may come again.
  } while (board.key && used.includes(board.key) && ++times < 400);
  if (board.key) used.push(board.key);
  p.boards[slot] = board;
  store.save(p);
  return board;
}

export default function game({ id, game: name, season, again }) {
  const p = player();
  const s = find(id);
  storyLines(fullOf(id).lines);
  const board = getBoard(p, id, season, name, again);
  const progress = store.progress(p, id, season);
  const verse = pick(data.verses[id]);
  const d = device();
  const save = () => store.save(p);

  const bubble = el('div', { class: 'bubble', 'aria-live': 'polite' });
  const say = (words, aloud = true) => { bubble.textContent = words; if (aloud) { hop(bubble); autoSpeak(words); } };

  // A short verse has room for a small lantern on each part.
  const few = verse.parts.length <= 4;
  const panel = el('div', { class: `panel ${few ? 'few' : ''}` });
  const drawVerse = (fresh) => {
    const count = Math.floor((Object.keys(progress.games).length * verse.parts.length) / 8);
    panel.replaceChildren(...verse.parts.map((words, i) => el('div', { class: `part ${i < count ? 'lit' : ''} ${fresh && i === count - 1 ? 'fresh' : ''}` }, few && art(i < count ? 'i_lamp' : 'i_lampoff'), i < count ? words : '• • •')));
  };
  drawVerse();

  const forwardButton = isWide() ? wideButton(t('next'), forward, { gold: true, mark: 'next' }) : roundButton('next', t('next'), forward, 'gold');
  function forward() {
    if (g.advance?.()) return;
    if (!progress.games[name] && !board.finished) { say(t('finishFirst')); return; }
    goOn(id, season);
  }

  const g = games[name]({
    board, season, d, level: board.level, story: s, full: fullOf(id), say, save, redraw,
    right: () => play('right'),
    /** Counts a wrong try. After the third one the game shows the answer. */
    wrong(hint) {
      play('wrong');
      board.tries++;
      save();
      const show = board.tries >= 3;
      say(show ? t('showAnswer') : hint);
      return show;
    },
    done(words) {
      board.finished = true;
      const first = !progress.games[name];
      progress.games[name] = true;
      save();
      play('done');
      say(words);
      if (first) { const lit = panel.querySelectorAll('.lit').length; drawVerse(true); if (panel.querySelectorAll('.lit').length > lit) play('light'); }
      forwardButton.classList.add('ready');
    },
  });
  const hint = () => { if (!board.finished) g.hint(); };
  const hintButton = isWide() ? wideButton(t('hint'), hint, { mark: 'bulb' }) : roundButton('bulb', t('hint'), hint);
  const ask = pick(g.ask);
  say(g.message, false);
  const aloud = g.aloud ? `${ask} ${g.aloud}` : ask;
  if (!again) autoSpeak(aloud); else if (g.aloud && !board.finished && !board.state.ok) autoSpeak(g.aloud);
  const speaker = speakerButton(() => speak(aloud));
  const guide = [art('i_wise', 'wise', t('guide')), bubble];
  const boardBox = el('div', { class: 'board' }, g.node);
  const number = gameList(s).indexOf(name) + 1;
  const bar = { title: t(name === 'next' ? 'whatNextTitle' : name), sub: t('gameOf', { s: season, n: number }), onBack: () => go('story', { id, season }) };
  const body = isWide()
    ? [el('div', { class: 'play' }, boardBox, el('div', { class: 'aside' },
      el('div', { class: 'card askcard' }, el('p', {}, ask), speaker),
      el('div', { class: 'guide' }, guide),
      el('div', { class: 'card versecard' }, el('h2', {}, t('lightVerse')), panel),
      el('div', { class: 'actions' }, hintButton, forwardButton)))]
    : [el('div', { class: 'askline' }, el('p', {}, ask), speaker), boardBox, el('div', { class: 'guide' }, guide, hintButton, forwardButton), panel];
  // Runs after the page is on screen, when the size of the board is known.
  queueMicrotask(() => { if (boardBox.isConnected) { const c = getComputedStyle(boardBox); g.mounted?.(boardBox.clientWidth - 2 * parseFloat(c.paddingLeft), boardBox.clientHeight - 2 * parseFloat(c.paddingTop)); } });
  return { node: page({ background: s.art.background[d], cls: 'game ' + name, bar }, ...body), onLeave: () => { stop(); storyLines(null); g.leave?.(); save(); } };
}
