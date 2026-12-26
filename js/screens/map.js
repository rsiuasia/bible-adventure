import { later, storyArt, el, art, button, roundButton, badge, page, guideSays, isWide, device, preload } from '../ui.js';
import { t, pick } from '../i18n.js';
import { go, redraw } from '../router.js';
import { data } from '../content.js';
import * as store from '../store.js';
import { player, inClass } from '../session.js';
import storyHome from './story.js';

// Where the stories stand on the painted path, for each number of stories in a chapter.
// These are the middles of the round pictures, in the units of the design.
const places = {
  wide: {
    5: [[105, 655], [348, 600], [595, 545], [841, 491], [1085, 470]],
    6: [[105, 655], [301, 550], [499, 474], [693, 603], [885, 560], [1085, 470]],
    7: [[105, 655], [235, 480], [385, 640], [525, 440], [665, 630], [815, 450], [1010, 570]],
    8: [[105, 655], [235, 480], [385, 640], [525, 440], [665, 630], [815, 450], [955, 650], [1085, 470]],
    10: [[80, 660], [193, 480], [305, 650], [417, 460], [530, 650], [645, 455], [757, 650], [870, 460], [982, 655], [1095, 465]],
  },
  tall: {
    5: [[92, 730], [284, 684], [100, 530], [286, 425], [106, 334]],
    6: [[92, 730], [285, 684], [100, 590], [286, 520], [104, 420], [284, 310]],
    7: [[92, 730], [285, 684], [100, 602], [286, 545], [104, 460], [286, 390], [106, 300]],
    8: [[92, 730], [282, 684], [100, 602], [286, 556], [104, 470], [286, 425], [106, 334], [284, 288]],
    10: [[82, 742], [308, 716], [196, 672], [82, 612], [308, 580], [82, 480], [308, 448], [196, 400], [82, 330], [308, 290]],
  },
};
export const chapterPicture = { 1: 'b_noah', 2: 'b_moses', 3: 'b_esther', 4: 'i_stable', 5: 'i_chest', 6: 'i_sun' };
export const face = (name) => (name.startsWith('b_') ? 'round-art' : '');
/** Two titles have a shorter form in the design. */
export const shortTitle = (s) => ([29, 31].includes(s.id) ? t('map' + s.id) : pick(s.title));

export default function map({ chapter } = {}) {
  const p = player();
  // The class has no journey of its own. It stays in the story of the lesson.
  if (inClass()) return storyHome({ id: p.here });
  const d = device();
  const here = data.stories.find((s) => s.id === p.here) || data.stories.find((s) => s.ready);
  const now = chapter || here.chapter;
  const list = data.stories.filter((s) => s.chapter === now);
  const season = store.currentSeason(p);
  preload(['i_lampoff', here.art.background[d], here.art.scene[d], `s_stop_${d}`, ...['book', 'lamp', 'talk', 'maze', 'fish', 'sh', 'abc', 'sum', 'scale', 'bo', 'zi'].map((x) => 'i_' + x)]);

  later(['b_shepherd', ...storyArt(here.id, season), ...data.people.map((x) => x.art)]);

  const spots = places[isWide() ? 'wide' : 'tall'][list.length];
  const stage = el('div', { class: `spots n${list.length}` });
  list.forEach((s, i) => {
    const done = [1, 2, 3].filter((n) => store.isFinished(p, s.id, n)).length;
    const isHere = s.ready && s.id === here.id;
    const name = shortTitle(s);
    const label = [name, !s.ready && t('comingSoon'), done > 0 && t('finished'), isHere && t('youAreHere')].filter(Boolean).join(', ');
    const picture = s.ready ? data.full[s.id].icon : 'i_lampoff';
    const node = button(`spot ${done ? 'done' : ''} ${isHere ? 'here' : ''} ${s.ready ? '' : 'soon'}`, label, () => (s.ready ? go('story', { id: s.id }) : guideSays(`${pick(s.title)}${t('comma')}${t('comingSoon')}`)),
      el('span', { class: 'disc' }, art(picture, face(picture)), done > 0 && el('span', { class: 'tick' }, badge('check').firstChild),
        s.ready ? el('span', { class: 'dots', role: 'img', 'aria-label': t('seasonsDone', { n: done }) }, [1, 2, 3].map((n) => el('i', { class: n <= done ? 'on' : '' })))
          : el('span', { class: 'dots words' }, t('comingSoon'))),
      el('span', { class: 'label' }, name));
    node.style.setProperty('--x', spots[i][0]);
    node.style.setProperty('--y', spots[i][1]);
    stage.append(node);
  });

  const n = store.countFinished(p, season);
  const chapters = data.chapters.map((c) => {
    const b = button('chapter ' + (c.id === now ? 'gold' : ''), t('chapterN', { n: c.id, t: pick(c) }), () => go('map', { chapter: c.id }),
      art(chapterPicture[c.id], face(chapterPicture[c.id])), el('span', {}, isWide() ? pick(c) : String(c.id)));
    b.setAttribute('aria-pressed', c.id === now);
    return b;
  });
  const crowd = button('round peoplebutton', t('people'), () => go('people'), art('b_shepherd', 'round-art skyback'));
  const node = page({ background: `s_map_${d}`, cls: 'map' + (pick(data.chapters[now - 1]).length > 20 ? ' longname' : '') }, el('header', { class: 'top' },
    roundButton('back', t('backPlayers'), () => go('login')),
    el('div', { class: 'title' }, el('h1', {}, pick(data.chapters[now - 1])), el('div', { class: 'sub' }, t(isWide() ? 'mapCount' : 'mapCountShort', { s: season, n }))),
    isWide() && crowd,
    isWide() ? button('btn gold', null, () => go('lamps'), t('myVerses')) : button('round', t('myVerses'), () => go('lamps'), art('i_lamp'))),
  el('nav', { class: 'chapters' }, chapters, !isWide() && crowd));
  node.insertBefore(stage, node.querySelector('.column'));
  return { node };
}
export { redraw };
