// The answers of one story, for each season. Games show the board that the class will play.
import { el, art, thing, button, page, dayBackground, device, isWide } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find, gameList, questionsFor, hasSeason } from '../content.js';
import * as store from '../store.js';
import * as make from '../games/generate.js';
import { paintMaze } from '../games/hedge.js';
import { shape } from '../games/match.js';
import { teacherBar } from './lessons.js';

export const gameName = (key) => t(key === 'next' ? 'whatNext' : key);

/** The board on this device now, or else the one the class will get. */
function boardOf(id, season, name) {
  const p = store.classPlayer(getLang());
  const old = p.boards[`${id}.${season}.${name}`];
  return old && !old.finished ? old : make.classBoard(id, season, name, store.level(p, season), device());
}
function mazePicture(board, height) {
  const m = make.maze(board.seed, make.mazeSize[board.device][board.level]);
  const cell = height / (m.rows + 0.5);
  const width = cell * (m.cols + 0.5);
  const canvas = el('canvas', { role: 'img', 'aria-label': t('mazeAnswer'), style: `width:${width}px;height:${height}px` });
  paintMaze(canvas, m, cell, width, height, board.seed);
  const c = canvas.getContext('2d');
  c.strokeStyle = '#D9480F';
  c.lineWidth = cell * 0.3;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  for (const [k, i] of make.route(m, m.start, m.goal).entries()) c[k ? 'lineTo' : 'moveTo'](cell / 4 + (i % m.cols + 0.5) * cell, cell / 4 + (Math.floor(i / m.cols) + 0.5) * cell);
  c.stroke();
  return canvas;
}
function matchPicture(board, wide) {
  const b = make.match(board.seed, board.level);
  const cols = shape[wide ? 'wide' : 'tall'][b.cards.length][0];
  const places = b.cards.flatMap((k, i) => (k === b.target ? [i + 1] : []));
  return el('div', { class: 'mini-herd', role: 'img', 'aria-label': places.join(', '), style: `--c:${cols}` }, b.cards.map((k) => el('span', { class: k === b.target ? 'yes' : '' }, k === b.target && art('i_sheep' + k))));
}
const signs = (terms) => terms.map((n, i) => (i ? (n < 0 ? ' − ' : ' + ') : '') + Math.abs(n)).join('');

export default function answers({ id, season = 1, tab = 'games', from = 'lesson', step = 0 }) {
  const wide = isWide();
  const lang = getLang();
  const s = find(id);
  const full = data.full[id];
  const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;
  const open = (change) => go('answers', { id, season, tab, from, step, ...change });
  const pill = (on, words, onTap) => { const b = button(`pilltab ${on ? 'gold' : ''}`, null, onTap, words); b.setAttribute('aria-pressed', on); return b; };
  const seasons = el('div', { class: 'pilltabs' }, [1, 2, 3].map((n) => pill(n === season, t('seasonN', { n }), () => open({ season: n }))));

  const list = questionsFor(id, season);
  const box = (title, ...inside) => el('section', {}, el('h3', {}, title), ...inside);
  const line = (title, words) => el('section', { class: 'line' }, el('h3', {}, title, wide && el('span', {}, t('comma'))), el('p', {}, words));
  const across = (title, words) => el('section', { class: 'across' }, el('h3', {}, title), el('p', {}, words));
  const spaced = (parts) => parts.map((x) => el('span', { class: 'sum' }, x));
  const numbers = (from2) => [
    across(t('sums'), spaced(from2.sums[season].map((q) => `${signs(q.terms)} = ${q.answer}`))),
    across(t('balance'), spaced(from2.balance[season].map((q) => [`${q.left.join(' + ')} = ${q.right} + `, el('u', {}, String(q.answer))])))];

  function games() {
    if (!list.length) return [el('p', { class: 'soonline' }, t('comingSoon'))];
    if (!s.ready) return [el('div', { class: 'answergrid' }, across(t('comingSoon'), gameList(s).filter((g) => !['sums', 'balance'].includes(g)).map(gameName).join(t('listComma'))), numbers(data.sums[id]))];
    if (!hasSeason(id, season)) return [el('p', { class: 'soonline' }, t('comingSoon'))];
    const sound = full.sounds[lang][season];
    const odd = full.odd[season];
    const cross = make.crossword(full.crossword[lang][season], full.crosswordBlanks[lang][season], 0).words;
    const m = boardOf(id, season, 'missing');
    const gaps = make.missing(full, m.seed, m.level, season, lang).gaps.map((g) => g.letter);
    const v = pick(data.verses[id]);
    let verse = [v.text];
    if (season === 2) for (const gap of v.gaps) verse = verse.flatMap((x) => { if (typeof x !== 'string' || !x.includes(gap)) return [x]; const i = x.indexOf(gap); return [x.slice(0, i), el('u', {}, gap), x.slice(i + gap.length)]; });
    const known = {
      maze: () => box(t('maze'), mazePicture(boardOf(id, season, 'maze'), (wide ? 108 : 104) * unit)),
      match: () => box(t('match'), matchPicture(boardOf(id, season, 'match'), wide)),
      sounds: () => box(`${t('sounds')}${t('comma')}${sound.sound.toLowerCase()}`, el('div', { class: 'soundnames' }, sound.pictures.filter((x) => x.right).map((x) => el('span', {}, thing(x.art), x.note)))),
      crossword: () => box(t('crossword'), el('p', {}, cross.map((w, i) => `${i + 1} ${w.word}`).join(t('listComma')))),
      odd: () => { const c = odd.choices.find((x) => x.name === odd.answer); return line(t('odd'), lang === 'zh' ? c.zh : c.name); },
      missing: () => line(t('missingLetters'), gaps.join(t('listComma'))),
    };
    const order = ['maze', 'match', 'sounds', 'crossword', 'odd', 'missing'].filter((g) => gameList(s).includes(g));
    return [el('div', { class: 'answergrid' }, order.map((g) => known[g]()), numbers(full), across(t('verse' + season), lang === 'zh' ? ['「', ...verse, '」'] : verse))];
  }
  const questions = () => (list.length ? el('ol', { class: 'answerlist' }, list.map((q) => el('li', {}, el('b', {}, String(q.number)), el('div', {}, el('p', {}, pick(q).ask), el('p', { class: 'yes' }, pick(q).answer), pick(q).talk && el('p', { class: 'talkline' }, `${t('talkAbout')}${t('comma')}${pick(q).talk}`)))))
    : el('p', { class: 'soonline' }, t('comingSoon')));
  const card = (cls, title, inside) => el('section', { class: `card scroll ${cls}` }, wide && el('h2', {}, title), inside);
  const left = () => card('gameanswers', t('gameAnswers'), games());
  const right = () => card('questionanswers', t('questionAnswers'), questions());
  const back = () => (from === 'teacher' ? go('teacher', { chapter: s.chapter }) : go('lesson', { id, step }));
  return { node: page({ background: dayBackground(), cls: 'answers', bar: teacherBar({ title: t('answers'), sub: pick(s.title), onBack: back }) },
    seasons, !wide && el('div', { class: 'pilltabs' }, pill(tab === 'games', t('games'), () => open({ tab: 'games' })), pill(tab !== 'games', t('questions'), () => open({ tab: 'questions' }))),
    wide ? el('div', { class: 'answerbody' }, left(), right()) : tab === 'games' ? left() : right()) };
}
