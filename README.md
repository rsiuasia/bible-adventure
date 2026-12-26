# Bible Adventure 1.0.0-phase2

A Bible story game for iPad and iPhone, in English and Traditional Chinese.

It is plain HTML, CSS and JavaScript. There is nothing to install and no server. After it has loaded once, it works offline, and nothing leaves the device.

## Before each push

1. `npm install --no-save subset-font`, then `node tools/subset-font.mjs`: puts every Chinese character that is used into the small font.
2. `node tools/build.mjs`: lists the files to keep offline.
3. `node tools/validate.mjs`: checks everything, and says in plain words what is wrong.

## Where things are

- `content/app-text.json`: every line on the screens, in both languages. `"new": true` marks a line that still needs approval.
- `content/stories.json`: the 41 stories. `content/stories/34.json`: everything for one story.
- `content/questions.json`: the story questions. `page` is the page the child reads again after a wrong answer.
- `content/verses.json`: the verses. Never change a verse here without the approved text.
- `version.json`: the only place where the version is written by hand. The first line of this file must match it.

## Recordings

In the app, open Settings and tap Record. A parent can record each verse and each story page, in both languages. Recordings stay on that iPad or iPhone. They are never in this repository, and they are gone if the app is deleted from the device.

A verse is only heard from a recording. A story page without a recording uses the voice of the device.

The Bible text and the artwork are not free to copy. The fonts have their own open licenses in `fonts/`.
