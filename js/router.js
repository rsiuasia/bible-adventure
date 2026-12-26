// Shows one screen at a time. Nothing moves on by itself.
const screens = {};
let current = null;
let leave = null;
let before = '';
export const register = (map) => Object.assign(screens, map);
export const where = () => current;
export function go(name, params = {}) {
  leave?.();
  const app = document.getElementById('app');
  document.getElementById('overlay').replaceChildren();
  current = { name, params };
  const { node, onLeave } = screens[name](params);
  leave = onLeave || null;
  // The page comes in softly only when it is another page, not when something on it changes.
  const place = [name, params.id, params.game, params.n].join();
  app.replaceChildren(node);
  app.dataset.screen = name;
  app.classList.toggle('arrive', place !== before);
  before = place;
}
/** Draws the same screen again, after a change of language or size. */
export const redraw = () => { if (current) go(current.name, { ...current.params, again: true }); };
