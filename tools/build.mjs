// Writes sw-files.js: the version and the list of files to keep offline. Run before each push.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, json, appFiles } from './files.mjs';
export function swFiles() {
  const files = appFiles();
  const hash = createHash('sha256');
  for (const f of [...files, 'sw.js']) hash.update(f).update(readFileSync(join(root, f)));
  return `// Made by tools/build.mjs. Do not change by hand.\nself.APP_VERSION = '${json('version.json').version}';\nself.APP_HASH = '${hash.digest('hex').slice(0, 10)}';\nself.APP_FILES = ${JSON.stringify(files.map((f) => './' + f), null, 1)};\n`;
}
if (process.argv[1]?.endsWith('build.mjs')) { writeFileSync(join(root, 'sw-files.js'), swFiles()); console.log('sw-files.js is ready.'); }
