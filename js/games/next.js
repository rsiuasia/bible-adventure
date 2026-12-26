// What comes next: three rows with a pattern. One picture is missing in each.
import { el, art } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import * as make from './generate.js';
import { choiceCard, tilt } from './choices.js';
import { listOf } from './path.js';

export default function next({ board, full, say, save, done, right, wrong }) {
  const m = make.next(board.seed, board.level);
  const items = full.next.items;
  const name = (k) => pick(items[k]);
  const gaps = m.rows.flatMap((row, r) => row.gaps.map((at) => ({ r, at, k: row.items[at] })));
  board.state.n ??= 0;
  const now = () => gaps[board.state.n];
  /** The pattern in words, up to the picture that is missing: "Fish, basket, loaf. Fish, basket…" */
  const groups = (list) => {
    const out = [];
    let i = 0;
    for (let n = 0; i < list.length; n++) { const size = m.groups?.[n] || m.period; out.push(listOf(list.slice(i, i + size).map(name))); i += size; }
    return out.join(getLang() === 'zh' ? '。' : '. ');
  };
  const start = () => groups(m.rows[now().r].items.slice(0, now().at)) + (getLang() === 'zh' ? '……' : '…');
  const yes = (r) => t('nextYes', { w: groups(m.rows[r].items.slice(0, m.groups ? m.rows[r].items.length : m.period)) });
  const cells = m.rows.map((row) => row.items.map((k, at) => (row.gaps.includes(at) ? el('span', { class: 'hole' }) : art(items[k].art, '', name(k)))));
  const rows = cells.map((x) => el('div', { class: `nextrow n${x.length}` }, x));
  const cards = m.choices.map((k) => choiceCard(name(k), () => {
    if (board.finished) return;
    if (k !== now().k) { tilt(cards, cards[m.choices.indexOf(k)]); if (wrong(t('nextWrong'))) show(); return; }
    const was = now();
    board.state.n++;
    board.tries = 0;
    cards.forEach((c) => c.classList.remove('wrong', 'show'));
    right();
    paint();
    if (!now()) done(yes(was.r)); else { save(); say(now().r === was.r ? t('nextSame') : `${yes(was.r)} ${start()}`); }
  }, art(items[k].art)));
  const show = () => cards[m.choices.indexOf(now().k)].classList.add('show');
  function paint() {
    rows.forEach((row, r) => row.classList.toggle('now', now()?.r === r));
    gaps.forEach((g, n) => {
      const cell = cells[g.r][g.at];
      cell.className = `hole ${n < board.state.n ? 'filled' : n === board.state.n ? 'now' : ''}`;
      cell.replaceChildren(...(n < board.state.n ? [art(items[g.k].art, '', name(g.k))] : n === board.state.n ? [] : ['?']));
    });
  }
  paint();
  if (board.tries >= 3 && !board.finished) show();
  return {
    ask: { en: t('nextAsk'), zh: t('nextAsk') },
    message: board.finished ? yes(gaps[gaps.length - 1].r) : start(),
    node: el('div', { class: 'nextset' }, el('div', { class: 'nextrows' }, rows), el('div', { class: 'nextcards' }, cards)),
    hint: () => say(start()),
  };
}
next.key = (b, full) => [make.next(b.seed, b.level).rows, full.next.items.map((x) => x.art)];
