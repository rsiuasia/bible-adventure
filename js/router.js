// Shows one screen at a time. Nothing moves on by itself.
const screens = {};
let current = null;
let leave = null;
export const register = (map) => Object.assign(screens, map);
export const where = () => current;
export function go(name, params = {}) {
  leave?.();
  const app = document.getElementById('app');
  document.getElementById('overlay').replaceChildren();
  current = { name, params };
  const { node, onLeave } = screens[name](params);
  leave = onLeave || null;
  app.replaceChildren(node);
  app.dataset.screen = name;
}
/** Draws the same screen again, after a change of language or size. */
export const redraw = () => { if (current) go(current.name, { ...current.params, again: true }); };
