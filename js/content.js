// Loads the content files once, when the app opens.
import { setText } from './i18n.js';
export const data = { chapters: [], stories: [], full: {}, verses: {}, motto: null, notice: null, version: '', questions: [], lessons: { steps: [], stories: {} }, sums: {}, samples: {}, dark: [], people: [] };
const load = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(path); return r.json(); };
export async function loadContent(preview) {
  const [text, list, verses, version, questions, lessons, sums, people] = await Promise.all(['./content/app-text.json', './content/stories.json', './content/verses.json', './version.json', './content/questions.json', './content/lessons.json', './content/sums.json', './content/people.json'].map(load));
  setText(text);
  Object.assign(data, { chapters: list.chapters, stories: list.stories, verses: verses.verses, motto: verses.motto, notice: verses.notice, version: version.version, questions, lessons, sums, people, dark: list.dark });
  if (preview) data.samples = await load('./content/samples.json');
  await Promise.all(list.stories.filter((s) => s.ready).map(async (s) => { data.full[s.id] = await load(`./content/stories/${String(s.id).padStart(2, '0')}.json`); }));
}
export const story = (id) => data.stories.find((s) => s.id === id);
export const gameList = (s) => [...s.games.picture, ...s.games.word, ...s.games.math];
/** The content of a story. The sample games are only there for the test player. */
export const fullOf = (id) => data.full[id] || data.samples[id];
/** The five questions of a story in one season, in order. */
export const questionsFor = (id, season) => data.questions.filter((q) => q.story === id && q.season === season).sort((a, b) => a.number - b.number);
/** False when a ready story has no words yet for this season. */
export const hasSeason = (id, season) => questionsFor(id, season).length === 5 && !!data.full[id]?.talk[season];
