// Only for the test player (?preview=1): games that no ready story has yet.
import { el, art, button, page, dayBackground, wideButton } from '../ui.js';
import { t, pick } from '../i18n.js';
import { go } from '../router.js';
import { data, story as find, fullOf } from '../content.js';
import * as store from '../store.js';
import { player } from '../session.js';

export default function samples({ season = 1 } = {}) {
  const p = player();
  const pill = (on, words, onTap) => { const b = button(`pilltab ${on ? 'gold' : ''}`, null, onTap, words); b.setAttribute('aria-pressed', on); return b; };
  const tiles = data.samples.list.map(({ story, game }) => {
    const items = fullOf(story)[game];
    const picture = game === 'differences' ? 'i_star' : game === 'wordsearch' ? 'i_shell' : (items.items || items[1])[0].art;
    return button('tile', null, () => go('game', { id: story, game, season }), art(picture), el('span', {}, t(game === 'next' ? 'whatNextTitle' : game)), el('small', {}, pick(find(story).title)));
  });
  return { node: page({ background: dayBackground(), cls: 'samples', bar: { title: t('sampleGames'), onBack: () => go('login') } },
    el('div', { class: 'pilltabs' }, [1, 2, 3].map((n) => pill(n === season, t('seasonN', { n }), () => go('samples', { season: n })))),
    el('div', { class: 'pilltabs' }, ['easier', 'justRight', 'harder'].map((k, n) => pill(n === p.difficulty, t(k), () => { p.difficulty = n; store.save(p); go('samples', { season }); }))),
    el('div', { class: 'samplegames' }, tiles), wideButton(t('journeyMap'), () => go('map'), { gold: true, mark: 'next' })) };
}
