// Teacher mode is open only after the PIN, until the teacher leaves it.
import { player } from '../session.js';
import pin from '../screens/pin.js';

let open = false;
export const unlock = () => { open = true; };
export const lock = () => { open = false; };
/** The answers are never shown without the PIN, whatever asks for them. */
export const guarded = (to, screen) => (params) => (open && !player() ? screen(params) : pin({ to, params }));
