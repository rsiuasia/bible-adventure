// Teacher mode: the 41 stories, each with its lesson plan and its answers.
import { el, art, button, page, dayBackground, isWide } from '../ui.js';
import { t, pick } from '../i18n.js';
import { go } from '../router.js';
import { data } from '../content.js';
import { chapterPicture, face, shortTitle } from '../screens/map.js';

let last = null; // the chapter the teacher looked at
export const teacherBar = (rest) => ({ homeName: t('teacherHome'), onHome: () => go('teacher'), ...rest });

export default function lessons({ chapter } = {}) {
  const now = chapter || last || data.stories.find((s) => s.ready).chapter;
  last = now;
  const wide = isWide();
  const tabs = data.chapters.map((c) => {
    const b = button(`tchapter ${c.id === now ? 'gold' : ''}`, t('chapterN', { n: c.id, t: pick(c) }), () => go('teacher', { chapter: c.id }),
      art(chapterPicture[c.id], face(chapterPicture[c.id]) && 'round-art skyback'), el('span', {}, wide ? pick(c) : String(c.id)));
    b.setAttribute('aria-pressed', c.id === now);
    return b;
  });
  const rows = data.stories.filter((s) => s.chapter === now).map((s) => el('div', { class: 'lessonrow' },
    el('strong', {}, String(s.id)), el('span', { class: 'name' }, shortTitle(s)), wide && el('span', { class: 'where' }, pick(s.passage)),
    button('mini on', `${t('lessonPlan')}${t('comma')}${pick(s.title)}`, () => go('lesson', { id: s.id }), t(wide ? 'lessonPlan' : 'plan')),
    button('mini', `${t('answers')}${t('comma')}${pick(s.title)}`, () => go('answers', { id: s.id, from: 'teacher' }), t('answers'))));
  return { node: page({ background: dayBackground(), cls: 'teach', bar: teacherBar({ title: t('teacher'), sub: t('chooseLesson'), onBack: () => go('login') }) },
    el('div', { class: 'teachbody' }, el('nav', { class: 'tchapters' }, tabs), el('div', { class: 'card lessonlist scroll' }, rows))) };
}
