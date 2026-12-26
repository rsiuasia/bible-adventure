// A parent records verses and story pages here. The recordings stay on this device.
import { el, button, icon, page, wideButton, guideSays, dayBackground } from '../ui.js';
import { t, pick, getLang } from '../i18n.js';
import { go } from '../router.js';
import { data } from '../content.js';
import { player } from '../session.js';
import { playRecording, stop } from '../voice.js';
import { verseKey, pageKey, listRecordings, saveRecording, deleteRecording, startRecording } from '../record.js';
import { reference } from './verse.js';

let saving = Promise.resolve(); // a recording that is still being put away

export default function recordings({ from, l = getLang() }) {
  let have = new Set();
  let now = null; // { key, session } while the microphone is on
  let busy = false;
  let gone = false;
  const rows = [];
  const lang = l === 'zh' ? 'zh-Hant-TW' : 'en';
  const paint = () => rows.forEach((r) => r.paint());

  async function finish(keep) {
    const { key, session } = now;
    busy = true;
    try {
      const blob = keep ? await session.finish() : await session.cancel();
      if (keep && !blob?.size) throw new Error('no sound');
      if (keep) { await saveRecording(key, blob); have.add(key); }
    } catch (e) { console.warn('Could not save the recording', e.message); if (!gone) guideSays(t('notSaved')); }
    now = null;
    busy = false;
    paint();
  }
  async function toggle(key) {
    if (busy) return;
    if (now) { const same = now.key === key; await finish(true); if (same) return; }
    stop();
    busy = true;
    try {
      const session = await startRecording();
      if (gone) { session.cancel(); return; }
      now = { key, session };
    } catch (e) { console.info('No microphone', e.name); guideSays(t('noMic')); }
    busy = false;
    paint();
  }
  function row(key, label, words) {
    const main = button('btn gold small', null, () => toggle(key));
    const hear = button('btn small', null, () => { if (!now) playRecording(key); }, el('span', {}, t('listen')), icon('speaker'));
    const remove = button('btn small', null, () => { if (!now) guideSays(t('deleteAsk'), [t('keep'), null, true], [t('deleteRecord'), async () => { stop(); await deleteRecording(key); have.delete(key); paint(); }]); }, t('deleteRecord'));
    const node = el('div', { class: 'recrow' }, el('div', { class: 'recwords' }, el('small', {}, label), el('p', { lang }, words)), el('div', { class: 'recbuttons' }, main, hear, remove));
    rows.push({ paint() {
      const on = now?.key === key;
      main.replaceChildren(el('span', {}, t(on ? 'stopRecord' : have.has(key) ? 'again' : 'record')), icon(on ? 'stop' : 'mic'));
      node.classList.toggle('on', on);
      hear.hidden = remove.hidden = on || !have.has(key);
    } });
    return node;
  }
  const sections = data.stories.filter((s) => s.ready).map((s) => {
    const v = data.verses[s.id];
    const pages = data.full[s.id].pages;
    return el('section', { class: 'card' }, el('h2', {}, pick(s.title)),
      v && row(verseKey(s.id, l), `${t('verse')}${t('comma')}${reference(v, l)}`, v[l].text),
      pages.map((x, i) => row(pageKey(s.id, x.page, l), t('storyPageOf', { n: i + 1, m: pages.length }), x[l].text)));
  });
  paint();
  saving.then(listRecordings).then((x) => { have = x; paint(); });
  const choice = el('div', { class: 'choice', role: 'group', 'aria-label': t('language'), style: '--n:2' }, [['en', 'English'], ['zh', '中文']].map(([k, name]) => {
    const b = button(k === l ? 'on' : '', null, () => go('recordings', { from, l: k }), name);
    b.setAttribute('aria-pressed', k === l);
    b.lang = k === 'zh' ? 'zh-Hant-TW' : 'en';
    return b;
  }));
  return { node: page({ background: dayBackground(), cls: 'settings recordings', bar: { title: t('recordings'), onBack: () => go('settings', { from }), onHome: () => go(player() ? 'map' : 'login') } },
    el('div', { class: 'body scroll' }, el('div', { class: 'cols' }, el('section', { class: 'card' }, el('div', { class: 'row' }, el('span', {}, t('recordHelp')), choice)), sections))),
  onLeave: () => { gone = true; if (now && !busy) saving = finish(true); stop(); } };
}
