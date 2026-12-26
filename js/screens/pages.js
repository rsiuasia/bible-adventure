import { el, art, page, wideButton, roundButton, speakerButton, device, isWide, preload } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find } from '../content.js';
import * as store from '../store.js';
import { player } from '../session.js';
import { readPage, stop } from '../voice.js';
import { hasRecording, pageKey } from '../record.js';
import { goOn } from './story.js';

/** Puts the key word in gold. In "joy ... joy" stories the first one is marked. */
export function marked(words, key) {
  const at = words.indexOf(key);
  if (at < 0) return [words];
  return [words.slice(0, at), el('strong', {}, key), words.slice(at + key.length)];
}

export default function pages({ id, season, n, again }) {
  const p = player();
  const s = find(id);
  const full = data.full[id];
  const total = full.pages.length;
  const g = store.progress(p, id, season);
  // Comes back to the page the child was on.
  const i = n ?? (g.read || g.page >= total ? 0 : g.page);
  const last = i === total - 1;
  g.page = i;
  if (last) g.read = true;
  store.save(p);
  const d = device();
  const now = full.pages[i];
  if (!last) preload([full.pages[i + 1].picture[d]]);
  const open = (k) => go('pages', { id, season, n: k });
  const forward = () => {
    if (!last) return open(i + 1);
    return goOn(id, season);
  };
  const words = pick(now).text;
  const dots = el('div', { class: 'pagedots', role: 'img', 'aria-label': t('pageOf', { n: i + 1, m: total }) }, full.pages.map((x, k) => el('i', { class: k <= i ? 'on' : '' })));
  const speaker = speakerButton(() => readPage(id, now.page, words));
  const text = el('p', { class: 'read' }, marked(words, pick(now).highlight));
  const picture = el('div', { class: 'picture' }, art(now.picture[d], '', pick(now.alt)));
  const label = last ? t('games') : t('nextPage');
  if (!again) readPage(id, now.page, words, true);
  // A recorded page has its speaker even without a device voice.
  hasRecording(pageKey(id, now.page, getLang())).then((yes) => { if (yes) speaker.classList.remove('speaker'); });
  const bar = { title: pick(s.title), sub: t('storyPage', { n: i + 1, m: total }), onBack: () => (i > 0 ? open(i - 1) : go('story', { id })) };
  const body = isWide()
    ? [picture, el('div', { class: 'under' }, el('div', { class: 'card text' }, text, speaker), el('div', { class: 'side' }, wideButton(label, forward, { gold: true, mark: 'next' }), dots))]
    : [picture, el('div', { class: 'card text' }, text), el('div', { class: 'under' }, speaker, dots, roundButton('next', label, forward, 'gold'))];
  return { node: page({ background: (now.background || s.art.background)[d], cls: 'pages ' + getLang(), bar }, ...body), onLeave: stop };
}
