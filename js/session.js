// The player who is playing now.
import * as store from './store.js';
import { setLang, getLang } from './i18n.js';
import { setEffects } from './sound.js';
import { setReadAloud, setVoice } from './voice.js';
let id = null;
let langTouched = false;
export const player = () => (id ? store.getPlayer(id) : null);
export function apply(p) { setEffects(p.effects); setReadAloud(p.readAloud); setVoice(p.voice); }
export function enter(p) {
  id = p.id;
  // A language chosen on the login page goes with the player; otherwise the player's own is used.
  if (langTouched) { p.lang = getLang(); store.save(p); } else { setLang(p.lang); }
  langTouched = false;
  if (p.id !== store.PREVIEW) store.saveApp({ last: p.id, lang: p.lang });
  apply(p);
}
/** The teacher opens a story for the class, with every season open. */
export function enterClass(story) {
  const p = store.classPlayer(getLang());
  p.here = story;
  store.save(p);
  id = p.id;
  langTouched = false;
  apply(p);
}
export const inClass = () => id === store.CLASS;
export function leaveSession() { id = null; }
export function switchLanguage(l, p) {
  setLang(l);
  if (p?.id !== store.PREVIEW) store.saveApp({ lang: l });
  if (p) { p.lang = l; store.save(p); } else { langTouched = true; }
}
export const saveNow = () => { const p = player(); if (p) store.save(p); };
