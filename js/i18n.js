// All words on screen come from content/app-text.json and the story files.
let text = {};
let own = null; // lines that belong to the story on screen
let lang = 'en';

export function setText(t) { text = t; }
/** A story file can say some lines in its own words. */
export function storyLines(lines) { own = lines || null; }
export function getLang() { return lang; }
export function setLang(l) {
  lang = l === 'zh' ? 'zh' : 'en';
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant-TW' : 'en';
  document.title = t('appTitle');
}
export function t(key, params = {}, l = lang) {
  const line = own?.[key] || text[key];
  if (!line) { console.error('Missing text: ' + key); return key; }
  return line[l].replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m));
}
/** Picks the current language out of a { en, zh } pair in a content file. */
export const pick = (pair) => (pair ? pair[lang] : '');
