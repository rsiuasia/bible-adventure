// A parent's own recordings of verses and story pages. They stay on this device, in IndexedDB.
export const verseKey = (story, lang) => `verse.${story}.${lang}`;
export const pageKey = (story, page, lang) => `page.${story}.${page}.${lang}`;
let opening = null;
const open = () => (opening ??= new Promise((resolve, reject) => {
  const r = indexedDB.open('bible-adventure', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('recordings');
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => { opening = null; reject(r.error); };
}));
async function run(mode, work) {
  const store = (await open()).transaction('recordings', mode).objectStore('recordings');
  return new Promise((resolve, reject) => {
    const r = work(store);
    r.transaction.oncomplete = () => resolve(r.result);
    r.transaction.onabort = r.transaction.onerror = () => reject(r.error || r.transaction.error);
  });
}
export async function getRecording(key) {
  const r = await run('readonly', (s) => s.get(key));
  return r ? new Blob([r.data], { type: r.type }) : null;
}
export async function saveRecording(key, blob) {
  const data = await blob.arrayBuffer();
  await run('readwrite', (s) => s.put({ data, type: blob.type, date: Date.now() }, key));
}
export const deleteRecording = (key) => run('readwrite', (s) => s.delete(key));
export const listRecordings = async () => new Set(await run('readonly', (s) => s.getAllKeys()).catch(() => []));
export const hasRecording = async (key) => (await listRecordings()).has(key);

/** Starts the microphone. Call finish() for the sound, or cancel(). */
export async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('no microphone');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((x) => MediaRecorder.isTypeSupported(x));
  const recorder = new MediaRecorder(stream, type ? { mimeType: type } : {});
  const parts = [];
  recorder.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  // Waits until sound really comes in, so the first word is not lost.
  await new Promise((resolve) => { recorder.onstart = resolve; setTimeout(resolve, 3000); recorder.start(); });
  const end = () => new Promise((resolve) => {
    // The microphone must close, or the iPad plays everything very softly.
    const close = () => { stream.getTracks().forEach((x) => x.stop()); resolve(); };
    if (recorder.state === 'inactive') close(); else { recorder.onstop = close; recorder.stop(); }
  });
  return { cancel: end, async finish() { await end(); return parts.length ? new Blob(parts, { type: recorder.mimeType || parts[0].type }) : null; } };
}
