// All words on screen come from content/app-text.json and the story files.
let text = {};
let lang = 'en';

export function setText(t) { text = t; }
export function getLang() { return lang; }
export function setLang(l) {
  lang = l === 'zh' ? 'zh' : 'en';
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant-TW' : 'en';
  document.title = t('appTitle');
}
export function t(key, params = {}, l = lang) {
  const line = text[key];
  if (!line) { console.error('Missing text: ' + key); return key; }
  return line[l].replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m));
}
/** Picks the current language out of a { en, zh } pair in a content file. */
export const pick = (pair) => (pair ? pair[lang] : '');
