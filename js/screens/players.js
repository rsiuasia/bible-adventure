// Players and backup, for grown-ups. It opens after the teacher PIN.
import { el, art, badge, button, page, wideButton, dayBackground, guideSays } from '../ui.js';
import { t, getLang } from '../i18n.js';
import { go, redraw } from '../router.js';
import { data } from '../content.js';
import * as store from '../store.js';
import { lock } from '../teacher/state.js';
import { play } from '../sound.js';
import { makeBackup, readBackup, sendFile } from '../backup.js';

const lanterns = (p) => { const n = [1, 2, 3].reduce((sum, s) => sum + store.countFinished(p, s), 0); return n === 1 ? t('lanterns1') : t('lanterns', { n }); };
const face = (p) => art('t_kid_' + p.picture, 'round-art');

/** "found" is an opened backup file. "chosen" holds the players to bring back. */
export default function players({ found = null, chosen = [] } = {}) {
  const list = store.listPlayers();
  const out = (name, params) => { lock(); go(name, params); };

  function rename(p) {
    const input = el('input', { type: 'text', maxlength: '14', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': t('name') });
    input.value = p.name;
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) input.blur(); });
    guideSays([el('label', {}, t('name'), input)], [t('cancel')], [t('save'), () => {
      const name = [...input.value.trim()].slice(0, 14).join('');
      if (!name) { guideSays(t('typeName')); return; }
      p.name = name;
      store.save(p);
      redraw();
    }, true]);
  }
  // Two questions, so no player is lost by one wrong tap.
  const remove = (p) => guideSays(t('deletePlayer', { name: p.name }), [t('cancel'), null, true], [t('deleteRecord'), () =>
    guideSays(t('deletePlayerSure', { name: p.name, lanterns: lanterns(p) }), [t('cancel'), null, true], [t('deleteRecord'), () => { store.removePlayer(p.id); redraw(); }])]);
  const rows = list.map((p) => el('div', { class: 'recrow person' }, face(p), el('div', { class: 'recwords' }, el('strong', {}, p.name), el('small', {}, lanterns(p))),
    el('div', { class: 'recbuttons' }, button('btn small', `${t('rename')}, ${p.name}`, () => rename(p), t('rename')), button('btn small', `${t('deleteRecord')}, ${p.name}`, () => remove(p), t('deleteRecord')))));

  const file = el('input', { type: 'file', hidden: true, 'aria-label': t('restore') });
  file.addEventListener('change', async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    const x = f.size > 2e7 ? { problem: 'wrong' } : readBackup(await f.text().catch(() => ''));
    if (x.problem) { play('wrong'); guideSays(t(x.problem === 'newer' ? 'backupNewer' : 'backupWrong')); return; }
    // Players that are not on this device are chosen first.
    let room = store.MAX_PLAYERS - list.length;
    go('players', { found: x, chosen: x.players.filter((p) => !store.getPlayer(p.id) && room-- > 0).map((p) => p.id) });
  });

  const save = async () => { if (await sendFile(makeBackup(list, data.version))) guideSays(t('backupSaved')); };
  const backup = () => el('section', { class: 'card' }, el('h2', {}, t('backup')), el('p', {}, t('backupHelp')), el('p', {}, t('backupNoRecordings')),
    el('div', { class: 'backupbuttons' }, wideButton(t('saveBackup'), () => (list.length ? save() : guideSays(t('noPlayers'))), { gold: true }), wideButton(t('restore'), () => file.click())), file);

  function inside() {
    const picks = found.players.map((p) => {
      const old = store.getPlayer(p.id);
      const on = chosen.includes(p.id);
      const b = button(`recrow person pickrow ${on ? 'on' : ''}`, null, () => go('players', { found, chosen: on ? chosen.filter((x) => x !== p.id) : [...chosen, p.id] }),
        face(p), el('span', { class: 'recwords' }, el('strong', {}, p.name), el('small', {}, lanterns(p)), el('small', { class: 'takes' }, old ? t('replaces', { name: old.name, lanterns: lanterns(old) }) : t('isNew'))), on ? badge('check') : el('span', { class: 'badge off' }));
      b.setAttribute('aria-pressed', on);
      return b;
    });
    const bring = () => {
      const some = found.players.filter((p) => chosen.includes(p.id));
      if (!some.length) { guideSays(t('choosePlayers')); return; }
      if (list.length + some.filter((p) => !store.getPlayer(p.id)).length > store.MAX_PLAYERS) { guideSays(t('full')); return; }
      const now = () => {
        const ok = store.restorePlayers(some);
        go('players');
        play(ok ? 'done' : 'wrong');
        guideSays(t(ok ? 'restored' : 'notRestored'));
      };
      if (some.some((p) => store.getPlayer(p.id))) guideSays(t('replaceAsk'), [t('cancel'), null, true], [t('restore'), now]); else now();
    };
    const date = found.saved?.toLocaleDateString(getLang() === 'zh' ? 'zh-TW' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    return el('section', { class: 'card' }, el('h2', {}, t('inBackup')), date && el('p', {}, t('savedOn', { date })), picks,
      el('div', { class: 'backupbuttons' }, wideButton(t('restore'), bring, { gold: true }), wideButton(t('cancel'), () => go('players'))));
  }
  const people = el('section', { class: 'card' }, el('h2', {}, t('players')), rows.length ? rows : el('p', {}, t('noPlayers')));
  const right = found ? inside() : backup();
  return { node: page({ background: dayBackground(), cls: 'settings playerlist', bar: { title: t('playersBackup'), onBack: () => (found ? go('players') : out('settings', { from: 'login' })), onHome: () => out('login') } },
    el('div', { class: 'body scroll' }, el('div', { class: 'cols' }, found ? [right, people] : [people, right]))) };
}
