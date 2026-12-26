// Makes fonts/huninn-app.woff2: Huninn with only the characters the app uses.
// Needs the package "subset-font" (npm install --no-save subset-font). Run before each push.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { root, characters } from './files.mjs';
const chars = characters();
const small = await subsetFont(readFileSync(join(root, 'fonts/huninn-full.woff2')), chars, { targetFormat: 'woff2' });
writeFileSync(join(root, 'fonts/huninn-app.woff2'), small);
console.log(`huninn-app.woff2: ${[...chars].length} characters, ${Math.round(small.length / 1024)} KB`);
