# Bible Adventure 1.0.0-phase4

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

## Seasons

- The next season opens when all 41 stories of the season before it are finished. Stories that still say "Coming soon" count too, so Season 2 stays closed until every story is in the app.
- In Settings, "Next season" decides if it opens by itself, or if a grown-up opens it with the teacher PIN. The PIN is 2027 on a new install. It only keeps children away. It is not real security.
- For testing only: open the page with `?preview=1` at the end of the address. This adds a player called "Preview" with all three seasons open. It never changes the other players, and it is gone again without `?preview=1`.
- In Season 2, the choices on a story page are the key words (`highlight`) of the pages. `verseTiles` in the story file holds the choices for the two missing words of the verse.
- A question with `pageStory` sends the child to a page of another story. Until that story is ready, the question shows its own `read` text.

## Teacher mode

- "Teacher" on the login page asks for a 4-digit PIN: 2027 on a new install. Change it in Settings, under "Teacher PIN". It only keeps children away from the answers. It is not real security: it is saved on the device, and anyone can read this repository.
- A forgotten PIN cannot be shown. Deleting the app from the Home Screen brings back 2027, but it also deletes every player and recording on that device.
- `content/lessons.json`: `steps` is the plan of 45 minutes. Each story has its outline in both languages. When a story has its own `steps` (six of them, each with `todo`, `say`, `younger` and `need`), the full lesson shows instead of the outline.
- `content/sums.json`: the sums of the stories that are not ready yet, for the answer page.
- "Open the story" plays with a separate player called "class", so no child's progress changes. It uses fixed boards: every iPad in class shows the same ones, and the answer page shows their answers. Mazes have other sizes on iPhone than on iPad, so open the answers on the same kind of device. It starts afresh each day.
- Going back from the story to the lesson asks for the PIN again.

## Recordings

In the app, open Settings and tap Record. A parent can record each verse and each story page, in both languages. Recordings stay on that iPad or iPhone. They are never in this repository, and they are gone if the app is deleted from the device.

A verse is only heard from a recording. A story page without a recording uses the voice of the device.

The Bible text and the artwork are not free to copy. The fonts have their own open licenses in `fonts/`.
