// Reads the app's own words aloud with the device voice.
// Bible verses must never be passed to speak(): they only play from a recording.
import { getRecording, pageKey } from './record.js';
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
export function stop() { waiting = null; turn++; synth?.cancel(); audio.pause(); }

// Recordings play through one audio element. iOS lets it make sound after the first tap.
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';
const audio = new Audio();
let turn = 0;
let address = null;
/** Plays a recording. Gives false if there is none. */
export async function playRecording(key) {
  stop();
  const mine = turn;
  const blob = await getRecording(key).catch(() => null);
  if (!blob) return false;
  if (mine !== turn) return true; // the child has moved on
  if (address) URL.revokeObjectURL(address);
  address = URL.createObjectURL(blob);
  audio.src = address;
  await audio.play().catch((e) => { if (e.name !== 'AbortError') console.warn('Could not play the recording', e.name); });
  return true;
}
let useParent = true;
export const setVoice = (v) => { useParent = v === 'parent'; };
/** Reads a story page: the parent's recording if there is one, or else the device voice. */
export async function readPage(story, page, words, auto) {
  if (auto && !enabled) { stop(); return; }
  if (useParent && unlocked) {
    const before = turn + 1;
    if (await playRecording(pageKey(story, page, getLang()))) return;
    if (turn !== before) return;
  }
  speak(words);
}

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
  if (unlocked) return;
  unlocked = true;
  audio.src = SILENCE;
  audio.play().catch(() => {});
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  synth.speak(u);
  if (waiting) speak(waiting);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
