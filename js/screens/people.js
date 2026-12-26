// People in the stories. A tap on a person says the name.
import { el, art, button, page, dayBackground, isWide } from '../ui.js';
import { t, pick } from '../i18n.js';
import { go } from '../router.js';
import { data } from '../content.js';
import { speak, stop } from '../voice.js';

export default function people() {
  return { node: page({ background: dayBackground(), cls: 'people', bar: { title: t(isWide() ? 'people' : 'peopleShort'), onBack: () => go('map') } },
    el('div', { class: 'card crowdcard' }, data.people.map((x) => button('someone', null, () => speak(pick(x)), el('span', {}, art(x.art)), el('strong', {}, pick(x)))))), onLeave: stop };
}
