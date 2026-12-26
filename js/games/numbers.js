// The two math games: Story sums and Make it balance. Three questions in each.
import { el, art, isWide } from '../ui.js';
import { t, pick } from '../i18n.js';
import * as make from './generate.js';
import { choiceCard, tilt } from './choices.js';

/** The part that both games share: the question line, four numbers and three dots. */
function threeQuestions({ board, right, wrong, done, say, save, redraw }, set, lines, draw) {
  const at = (board.state.n ??= 0);
  const last = at === set.length - 1;
  const q = set[at];
  const solved = () => board.finished || !!board.state.ok;
  const box = el('span', { class: 'answer' });
  const choices = make.numbers(board.seed, at, q.answer);
  const cards = choices.map((n) => choiceCard(String(n), () => {
    if (solved()) return;
    if (n !== q.answer) { tilt(cards, cards[choices.indexOf(n)]); if (wrong(t(lines.wrong))) show(); return; }
    board.state.ok = true;
    board.tries = 0;
    cards.forEach((c) => c.classList.remove('wrong', 'show'));
    right();
    if (last) done(t(lines.done)); else { save(); say(t(lines.right)); }
    paint();
  }, el('b', {}, String(n))));
  const show = () => cards[choices.indexOf(q.answer)].classList.add('show');
  const dots = set.map(() => el('i'));
  function paint() {
    box.textContent = solved() ? String(q.answer) : '?';
    box.classList.toggle('ok', solved());
    if (solved()) cards[choices.indexOf(q.answer)].classList.add('right');
    dots.forEach((d, i) => d.classList.toggle('on', i < at || (i === at && solved())));
    draw(solved());
  }
  paint();
  if (board.tries >= 3 && !solved()) show();
  return {
    message: board.finished ? t(lines.done) : solved() ? t(lines.right) : t(lines.start),
    parts: (equation) => [el('div', { class: 'equation' }, el('span', {}, equation), box), el('div', { class: 'numbers' }, cards), el('div', { class: 'rounds', role: 'img', 'aria-label': t('threeSums') }, dots)],
    /** "Next" goes to the next question first. */
    advance() {
      if (!board.state.ok || last || board.finished) return false;
      board.state.n = at + 1;
      board.state.ok = false;
      save();
      redraw();
      return true;
    },
  };
}
const sign = (terms) => terms.map((n, i) => (i ? (n < 0 ? ' − ' : ' + ') : '') + Math.abs(n)).join('');
const setKey = (set) => set.map((q) => JSON.stringify([q.terms || q.left, q.right])).sort().join();

const sumSet = (b, full, season) => (b.written ? full.sums[season].map((q, i) => ({ terms: q.terms, answer: q.answer, words: i })) : make.sums(b.seed, b.level));
/** Puts new numbers into the written question. */
export function sumWords(full, level, q, lang) {
  const from = full.sums[level <= 2 || level === 5 ? 1 : level === 3 ? 2 : 3][q.words];
  let i = 0;
  const words = from[lang].replace(/\d+/g, () => Math.abs(q.terms[i++]));
  return lang === 'en' ? words.replace(/\b1 (\w+)/g, (all, w) => (full.one?.[w] ? '1 ' + full.one[w] : all)).replace(/\b1( \w+)? are\b/g, '1$1 is') : words;
}
export function sums(ctx) {
  const { board, full, season } = ctx;
  const set = sumSet(board, full, season);
  const q = set[board.state.n || 0];
  const words = { en: sumWords(full, board.level, q, 'en'), zh: sumWords(full, board.level, q, 'zh') };
  const picture = (gone) => el('span', { class: gone ? 'one gone' : 'one' }, art(full.count));
  const field = (n, cols, gone = 0) => el('span', { class: 'field' }, el('span', { class: 'flock', style: `--c:${cols}` }, Array.from({ length: n }, (_, i) => picture(i >= n - gone))));
  const takeAway = q.terms.some((n) => n < 0);
  const more = q.terms.filter((n) => n > 0);
  const total = more.reduce((a, b) => a + b, 0);
  const away = total - q.answer;
  const single = takeAway && more.length === 1;
  const crowd = !takeAway && total > 18;
  const cols = (n) => (crowd ? (isWide() ? 5 : 4) : Math.min(3, n));
  // With two groups, the sheep that go away leave the second one first.
  const fields = single ? [field(total, isWide() ? 7 : total > 15 ? 6 : 5, away)] : more.map((n, i) => field(n, cols(n), i ? Math.min(n, away) : Math.max(0, away - more[1])));
  const g = threeQuestions(ctx, set, { start: 'sumsStart', right: 'sumsRight', wrong: 'sumsWrong', done: 'sumsDone' }, () => {});
  return {
    ask: { en: t('sumsAsk'), zh: t('sumsAsk') },
    aloud: pick(words),
    message: g.message,
    advance: g.advance,
    node: el('div', { class: 'math' }, el('p', { class: 'question' }, pick(words)), el('div', { class: `fields ${single ? 'single' : takeAway ? 'groups' : ''} ${single && total > 15 ? 'packed' : ''} ${crowd ? 'crowd' : ''}` }, fields), g.parts(sign(q.terms) + ' =')),
    hint: () => ctx.say(t('countHint')),
  };
}
sums.key = (b, full, season) => setKey(sumSet(b, full, season));
sums.written = true;

const balanceSet = (b, full, season) => (b.written ? full.balance[season] : make.balance(b.seed, b.level));
export function balance(ctx) {
  const { board, full, season } = ctx;
  const set = balanceSet(board, full, season);
  const q = set[board.state.n || 0];
  const total = q.left.reduce((a, b) => a + b, 0);
  const wide = isWide();
  const H = wide ? 360 : 486, floor = wide ? 262 : 360;
  const pan = (x) => `<path d="M${x + 145} 70L${x + 17} ${floor}M${x + 145} 70L${x + 273} ${floor}" stroke="#8A6A3C" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/><path d="M${x + 3} ${floor}H${x + 287}Q${x + 265} ${floor + 44} ${x + 145} ${floor + 46}Q${x + 25} ${floor + 44} ${x + 3} ${floor}Z" fill="#E9B24A" stroke="#452C20" stroke-width="4" stroke-linejoin="round"/><path d="M${x + 27} ${floor + 14}H${x + 263}" stroke="#F8D98C" stroke-width="6" stroke-linecap="round"/>`;
  const drawing = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  drawing.setAttribute('viewBox', `0 0 700 ${H}`);
  drawing.innerHTML = `<path d="M338 66H362V${H - 34}H338Z" fill="#A8683A" stroke="#452C20" stroke-width="4"/><path d="M250 ${H - 6}Q262 ${H - 38} 300 ${H - 38}H400Q438 ${H - 38} 450 ${H - 6}Z" fill="#A8683A" stroke="#452C20" stroke-width="4" stroke-linejoin="round"/><g class="left">${pan(0)}</g><g class="right">${pan(410)}</g><g class="beam"><path d="M140 66Q350 26 560 66Q350 60 140 78Z" fill="#C98B50" stroke="#452C20" stroke-width="4" stroke-linejoin="round"/></g><circle cx="350" cy="56" r="18" fill="#E9B24A" stroke="#452C20" stroke-width="4"/>`;
  const small = Math.max(total, q.right) > 8;
  const perRow = small ? 6 : 4;
  const side = (cls, n, hidden, going = 0) => {
    const rows = Math.ceil((n + hidden) / perRow);
    return el('span', { class: `pan ${cls}`, style: `height:calc(var(--u) * ${floor})` }, el('span', { class: 'load' }, Array.from({ length: n + hidden }, (_, i) => art(full.count, i >= n ? 'later' : i >= n - going ? 'leaving' : ''))),
      hidden + going > 0 && el('span', { class: 'mystery', style: `bottom:calc(var(--u) * ${rows * (small ? 32 : wide ? 44 : 48) + 8})` }, '?'));
  };
  const scale = el('div', { class: `scale ${small ? 'small' : ''} ${q.take ? 'take' : ''}`, role: 'img', 'aria-label': t('scaleAlt'), style: `height:calc(var(--u) * ${H})` }, drawing, side('left', total, 0), side('right', q.right, q.take ? 0 : q.answer, q.take ? q.answer : 0));
  const g = threeQuestions(ctx, set, { start: q.take ? 'balanceTake' : 'balanceStart', right: 'balanceRight', wrong: 'balanceWrong', done: 'balanceDone' }, (ok) => scale.classList.toggle('level', ok));
  return {
    ask: { en: t('balanceAsk'), zh: t('balanceAsk') },
    aloud: t(q.take ? 'balanceTake' : 'balanceStart'),
    message: g.message,
    advance: g.advance,
    node: el('div', { class: 'math' }, scale, g.parts(q.take ? `${q.left.length} × ${q.left[0]} = ${q.right} −` : `${q.left.join(' + ')} = ${q.right} +`)),
    hint: () => ctx.say(t('balanceHint')),
  };
}
balance.key = (b, full, season) => setKey(balanceSet(b, full, season));
balance.written = true;
