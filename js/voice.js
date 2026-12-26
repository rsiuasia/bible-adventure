// Reads the app's own words aloud with the device voice.
// Bible verses must never be passed to speak(): they only play from a recording.
import { getLang } from './i18n.js';
const synth = window.speechSynthesis;
let enabled = true;
let unlocked = false;
let waiting = null;

const code = () => (getLang() === 'zh' ? 'zh-TW' : 'en-US');
function findVoice() {
  const list = synth?.getVoices() || [];
  const norm = (v) => v.lang.replace('_', '-');
  if (getLang() === 'zh') return list.find((v) => norm(v) === 'zh-TW') || list.find((v) => /^zh-(TW|Hant)/.test(norm(v)));
  return list.find((v) => norm(v) === 'en-US' && v.localService) || list.find((v) => norm(v) === 'en-US') || list.find((v) => norm(v).startsWith('en'));
}
export function refreshVoice() { document.documentElement.classList.toggle('novoice', !findVoice()); }
export function initVoice() { synth?.addEventListener?.('voiceschanged', refreshVoice); refreshVoice(); setTimeout(refreshVoice, 1000); }
export const setReadAloud = (v) => { enabled = v; if (!v) stop(); };
export function stop() { waiting = null; synth?.cancel(); }

export function speak(words) {
  if (!synth || !words) return;
  stop();
  if (!unlocked) { waiting = words; return; }
  const voice = findVoice();
  if (!voice) return;
  const u = new SpeechSynthesisUtterance(words);
  u.voice = voice;
  u.lang = code();
  u.rate = 0.9;
  synth.speak(u);
}
/** Only speaks when "Read aloud" is on. The speaker button uses speak(). */
export const autoSpeak = (words) => { if (enabled) speak(words); else stop(); };
/** iOS allows sound only after a tap. */
export function unlockVoice() {
  if (unlocked || !synth) return;
  unlocked = true;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  synth.speak(u);
  if (waiting) speak(waiting);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
