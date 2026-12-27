// The answers of one story, for each season. Games show the board that the class will play.
import { el, art, thing, button, page, dayBackground, device, isWide } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find, gameList, questionsFor, hasSeason } from '../content.js';
import * as store from '../store.js';
import * as make from '../games/generate.js';
import { paintMaze } from '../games/hedge.js';
import { shape, pictures } from '../games/match.js';
import { gridBox, gridPicture } from '../games/wordsearch.js';
import { changesAt } from '../games/differences.js';
import { roads } from '../games/path.js';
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
function matchPicture(board, wide, { prefix, kinds }) {
  const b = make.match(board.seed, board.level, kinds);
  const cols = shape[wide ? 'wide' : 'tall'][b.cards.length][0];
  const places = b.cards.flatMap((k, i) => (k === b.target ? [i + 1] : []));
  return el('div', { class: 'mini-herd', role: 'img', 'aria-label': places.join(', '), style: `--c:${cols}` }, b.cards.map((k) => el('span', { class: k === b.target ? 'yes' : '' }, k === b.target && art(prefix + k))));
}
function pathPicture(board, words, unit) {
  const m = make.path(board.seed, board.level, board.device);
  const size = Math.min(30, (isWide() ? 200 : 126) / m.cols, 130 / m.rows) * unit;
  const svg = roads(m, 100, 100, 14);
  svg.insertAdjacentHTML('beforeend', `<path d="M${m.walk.map((i) => [(i % m.cols + 0.5) * 100, (Math.floor(i / m.cols) + 0.5) * 100]).join('L')}" stroke="#D9480F" stroke-width="24" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
  return el('div', { class: 'mini-path', role: 'img', 'aria-label': m.walk.map((i) => i + 1).join(', '), style: `width:${m.cols * size}px;height:${m.rows * size}px;--c:${m.cols}` }, svg, m.items.map((k) => art(words.items[k].art)));
}
function wordPicture(board, words, unit) {
  const m = make.wordsearch(board.seed, board.level, words, getLang());
  const svg = gridBox(m);
  svg.style.width = svg.style.height = 120 * unit + 'px';
  svg.innerHTML = gridPicture(m, m.words.map((w) => [w.cells, '#FFC94A']));
  return svg;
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
    const v = pick(data.verses[id]);
    let verse = [v.text];
    if (season === 2) for (const gap of v.gaps) verse = verse.flatMap((x) => { if (typeof x !== 'string' || !x.includes(gap)) return [x]; const i = x.indexOf(gap); return [x.slice(0, i), el('u', {}, gap), x.slice(i + gap.length)]; });
    const known = {
      maze: () => box(t('maze'), mazePicture(boardOf(id, season, 'maze'), (wide ? 108 : 104) * unit)),
      match: () => box(t('match'), matchPicture(boardOf(id, season, 'match'), wide, pictures(full))),
      path: () => box(t('path'), pathPicture(boardOf(id, season, 'path'), full.path, unit)),
      wordsearch: () => box(t('wordsearch'), wordPicture(boardOf(id, season, 'wordsearch'), full.wordsearch[lang][season], unit)),
      next: () => { const b = boardOf(id, season, 'next'); return line(t('whatNext'), make.next(b.seed, b.level).rows.map((row, i) => `${i + 1} ${row.gaps.map((at) => pick(full.next.items[row.items[at]])).join(' + ')}`).join(t('listComma'))); },
      differences: () => box(t('differences'), el('p', {}, full.differences[season].changes.map((c) => pick(c.name)).join(t('listComma')))),
      wordpicture: () => { const b = boardOf(id, season, 'wordpicture'); return box(t('wordpicture'), el('div', { class: 'soundnames' }, make.pairs(b.seed, b.level, full.wordpicture[season]).cards.map((x) => el('span', {}, art(x.art, 'thing'), pick(x))))); },
      sounds: () => { const sound = full.sounds[lang][season]; return box(`${t('sounds')}${t('comma')}${sound.sound.toLowerCase()}`, el('div', { class: 'soundnames' }, sound.pictures.filter((x) => x.right).map((x) => el('span', {}, thing(x.art), x.note)))); },
      crossword: () => box(t('crossword'), el('p', {}, make.crossword(full.crossword[lang][season], full.crosswordBlanks[lang][season], 0).words.map((w, i) => `${i + 1} ${w.word}`).join(t('listComma')))),
      odd: () => { const odd = full.odd[season]; const c = odd.choices.find((x) => x.name === odd.answer); return line(t('odd'), lang === 'zh' ? c.zh : c.name); },
      missing: () => { const m = boardOf(id, season, 'missing'); return line(t('missingLetters'), make.missing(full, m.seed, m.level, season, lang).gaps.map((g) => g.letter).join(t('listComma'))); },
    };
    const order = ['maze', 'match', 'path', 'wordsearch', 'sounds', 'crossword', 'wordpicture', 'differences', 'next', 'odd', 'missing'].filter((g) => gameList(s).includes(g));
    return [el('div', { class: `answergrid ${['match', 'sounds', 'odd', 'missing'].every((g) => order.includes(g)) ? '' : 'even'}` }, order.map((g) => known[g]()), numbers(full), across(t('verse' + season), lang === 'zh' ? ['「', ...verse, '」'] : verse))];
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
