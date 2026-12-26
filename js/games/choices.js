// Cards to tap, used by the picture games.
import { el, button, icon } from '../ui.js';
export function choiceCard(label, onTap, picture) {
  const b = button('pick', label, onTap, picture, el('span', { class: 'mark yes' }, icon('check')), el('span', { class: 'mark no' }, '?'));
  return b;
}
/** Tilts a card gently. The mark stays until the next tap. */
export function tilt(cards, b) {
  cards.forEach((x) => x.classList.remove('wrong'));
  void b.offsetWidth; // starts the movement again
  b.classList.add('wrong');
}
