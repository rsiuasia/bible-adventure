import { el, art, button, page, wideButton, guideSays, dayBackground } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { go } from '../router.js';
import * as store from '../store.js';
import { enter } from '../session.js';

const pictures = ['b1', 'b2', 'b3', 'b4', 'g1', 'g2', 'g3', 'g4'];
let draft = { name: '', picture: 'g2' };

export default function newplayer({ again } = {}) {
  if (!again) draft = { name: '', picture: 'g2' };
  const big = el('div', { class: 'bigface' }, art('t_kid_' + draft.picture, '', t(draft.picture)));
  const input = el('input', { type: 'text', maxlength: '14', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': t('name') });
  input.value = draft.name;
  input.addEventListener('input', () => { draft.name = input.value; });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) input.blur(); });
  const buttons = pictures.map((k) => {
    const b = button('kid', t(k), () => {
      draft.picture = k;
      big.replaceChildren(art('t_kid_' + k, '', t(k)));
      buttons.forEach((x, i) => x.setAttribute('aria-pressed', pictures[i] === k));
    }, art('t_kid_' + k));
    b.setAttribute('aria-pressed', k === draft.picture);
    return b;
  });
  const start = () => {
    const name = [...input.value.trim()].slice(0, 14).join('');
    if (!name) { guideSays(t('typeName')); return; }
    const p = store.addPlayer(name, draft.picture, getLang());
    if (!p) { guideSays(t('full')); return; }
    input.blur();
    enter(p);
    go('map');
  };
  const out = () => go('login');
  return { node: page({ background: dayBackground(), cls: 'newplayer', bar: { title: t('newPlayer'), onBack: out, onHome: out } },
    el('div', { class: 'card form' },
      el('div', { class: 'who' }, big, el('label', {}, t('name'), input)),
      el('div', { class: 'choose' }, el('h2', {}, t('choosePicture')), el('div', { class: 'kids' }, buttons)),
      wideButton(t('start'), start, { gold: true, mark: 'next', cls: 'huge' }))) };
}
