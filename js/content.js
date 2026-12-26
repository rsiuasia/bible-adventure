// Loads the content files once, when the app opens.
import { setText } from './i18n.js';
export const data = { chapters: [], stories: [], full: {}, verses: {}, motto: null, notice: null, version: '' };
const load = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(path); return r.json(); };
export async function loadContent() {
  const [text, list, verses, version] = await Promise.all(['./content/app-text.json', './content/stories.json', './content/verses.json', './version.json'].map(load));
  setText(text);
  Object.assign(data, { chapters: list.chapters, stories: list.stories, verses: verses.verses, motto: verses.motto, notice: verses.notice, version: version.version });
  await Promise.all(list.stories.filter((s) => s.ready).map(async (s) => { data.full[s.id] = await load(`./content/stories/${String(s.id).padStart(2, '0')}.json`); }));
}
export const story = (id) => data.stories.find((s) => s.id === id);
export const gameList = (s) => [...s.games.picture, ...s.games.word, ...s.games.math];
/** The games that are built so far. */
export const built = new Set(['maze', 'match', 'odd']);
