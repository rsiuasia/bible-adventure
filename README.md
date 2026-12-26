# Bible Adventure 1.0.0-phase6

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

## Changing the words on a screen

1. Find the line in `content/app-text.json`. Each line has `en` and `zh`. Change only the words between the quotes. Keep parts such as `{n}` and `{name}`: the app puts a number or a name there.
2. The words of a story are in its own file, for example `content/stories/34.json`, and its questions are in `content/questions.json`.
3. Release it as a new version (see below). New Chinese characters need step 1 of "Before each push", or they show in the wrong font.

## Adding a verse

1. Use only the approved text, letter for letter. Add it to `content/verses.json` under the number of the story, in the same form as verse 34: for each language the `text`, the reference and version, the `parts` (one lights up after each game), and the two `gaps` for Season 2.
2. The words shown one by one must give the whole verse when they are put together. `node tools/validate.mjs` checks this.
3. `notice` in the same file is the copyright text on the "Bible text" page in Settings. **It still holds a placeholder. Replace it before the app is shared with anyone outside the family.**

## Adding a story

No code has to change. For story 25, for example:

1. Put its pictures in `art/`, its verse in `content/verses.json`, and its one-line `message` in `content/stories.json`.
2. Write `content/stories/25.json` in the format below. The easiest way is to copy `34.json` and change it.
3. Run `node tools/validate.mjs`. While the story says `"ready": false` in `content/stories.json`, it lists what is still missing, and children see "Coming soon".
4. After the church review, set `"ready": true` and follow "Before each push".

A story needs only the eight games that `content/stories.json` names for it. `{ en, zh }` means the same line in both languages. `1`, `2` and `3` are the seasons. A picture is written without `.webp`.

| Part | What is in it |
| --- | --- |
| `pages` | 4 to 6 pages: `page`, `en` and `zh` (each with `text` and `highlight`, the key word), `picture` (`ipad`, `iphone`), `alt` (what the picture shows), and `background` if the page has its own |
| `icon` | The picture on the map |
| `home` | Only if the picture on the story page is not the main scene: `picture` (`ipad`, `iphone`) and `alt` |
| `quizYes` | For each season and language: five short explanations, in the order of the questions |
| `talk` | For each season and language: `ask`, three things to `do`, `feelings` |
| `verseTiles` | For each language: the choices for the two missing words of the verse, in Season 2 |
| `bible` | For each language: `book`, `chapter`, `verses`, to read in a real Bible |
| `lines` | Only if needed: lines of `app-text.json` that this story says in its own words |

| Game | What is in it |
| --- | --- |
| `maze` | `ask`, `done`, and the pictures `start` and `goal` |
| `path` (Pattern path) | `ask`, `done`, three `items` (`art`, `en`, `zh`) and the `goal` (`art`, `en`, `zh`) |
| `match` (Find the match) | `set`: `sheep`, and the lines for 1 to 4 matches. For other pictures add `pictures`: `prefix` and `kinds`. Each kind is four numbers, 0 or 1, one for each thing that can differ, for example `i_boat0110`. `hints` has one line for each of the four |
| `odd` (Odd one out) | For each season: `ask`, `hint` and `yes`, the `choices` (`name`, `zh`, `art`, and `why`, `whyZh` for the wrong ones) and the `answer` |
| `next` (What comes next) | Three `items` (`art`, `en`, `zh`) |
| `differences` (Spot the difference) | For each season: `ask` (with `{n}` for the number), `done`, two `pictures` (`art`, `alt`, `label`) and the `changes`. A change has `name`, `found` (what the guide says) and its place: `x` and `y` of the middle and `r`, half its width, on a picture of 1180 by 590. At least 4, 5 and 6 changes; "Harder" shows up to 5, 6 and 8 |
| `sounds` (Beginning sounds) | For each language and season: `sound`, `start`, `done` and the `pictures` (`art`, `note`, and `right` for the right ones) |
| `missing` (Missing letters) | For each language and season: the `words` (`word`, `art`, `gap` = which letter is missing, counted from 0) and the letter `tiles` |
| `wordsearch` (Word search) | For each language and season: a list of words. The app makes the grid. English words in small letters. The checker says how many are needed, and how long they may be |
| `crossword`, `crosswordBlanks` | For each language and season: the words (`word`, `clue`, `row`, `col`, `down`), and the empty squares (`row`, `col`) |
| `wordpicture` (Word and picture) | For each season: at least 3, 4 and 5 words with a picture (`art`, `en`, `zh`) |
| `sums`, `balance` | For each season: three questions, as in `34.json`. The numbers are also in `content/sums.json` |
| `count` | The picture that is counted in both math games. If it is not the sheep `i_ewe`, `lines` needs `sumsAsk`, `sumsStart`, `sumsWrong`, `countHint`, `balanceAsk`, `balanceStart`, `balanceTake` and `scaleAlt`. `one` gives the word for one thing: `{ "boats": "boat" }` |

Pattern path, What comes next, Word search, Maze and Find the match make a new board each time. In `content/stories.json`, `dark` lists the backgrounds that need white titles.

`content/samples.json` holds five games from the approved sample screens, for stories that are not ready. They are only there with `?preview=1`: choose the player called "Preview".

## Seasons

- The next season opens when all 41 stories of the season before it are finished. Stories that still say "Coming soon" count too, so Season 2 stays closed until every story is in the app.
- In Settings, "Next season" decides if it opens by itself, or if a grown-up opens it with the teacher PIN. The PIN is 2027 on a new install. It only keeps children away. It is not real security.
- For testing only: open the page with `?preview=1` at the end of the address. This adds a player called "Preview" with all three seasons open. It starts on "Games to try"; the yellow button there opens the journey map. It never changes the other players, and it is gone again without `?preview=1`.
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

To add one: choose the language at the top, tap Record next to the verse or page, read it aloud, and tap Stop. Listen, Record again and Delete are beside it. The first time, the iPad asks to use the microphone.

A verse is only heard from a recording. A story page without a recording uses the voice of the device.

## Players and backup

- Settings, "For grown-ups", "Players and backup". It asks for the teacher PIN.
- A grown-up can rename or delete a player there. Delete asks twice.
- "Save a backup" makes one file with all players, their progress and their unfinished games, and opens the share sheet. "Restore" first shows what is in the file. Nothing changes until the grown-up chooses players and taps Restore. A player who is already on the device is replaced, after a question.
- Recordings and the PIN are not in the backup.
- The Home Screen app and a Safari tab keep separate saves. A backup is the way to move players from one to the other, or from iPad to iPhone.
- Each player is saved in `localStorage` as one object with a `format` number and the `appVersion`, and a safe copy of the save before it. When the form of the data changes, raise `FORMAT` in `js/store.js` and add a step to `migrate`, so older saves and older backups still work.

## Releasing a new version

1. Make the changes. Write the new number in `version.json`, in the first line of this file and in `CHANGELOG.md`. Fixes and new stories are 1.0.1, 1.0.2 and so on.
2. Follow "Before each push".
3. Commit and push to `main`. GitHub Pages shows it after a minute or two.
4. Tag it: `git tag v1.0.1`, then `git push origin v1.0.1`. Never move or delete a tag.
5. On the iPad, open the app once with the internet on and leave it open for a minute. The new version is stored in the background, and it is used the next time the app opens. It never changes in the middle of a game, and players keep their progress.

**Going back to version 1.0:** `git checkout v1.0.0 -- .`, give it a new number such as 1.0.3 (a device only takes a version it does not have yet), and release it as above.

**Starting version 2:** `git checkout -b version-2 v1.0.0`. Work in that branch. `main` keeps running version 1 on the live page until version 2 is ready to be merged.

## Sound and movement

`js/sound.js` makes every sound itself. There are no sound files. The movements are at the end of `style.css`. They only use `transform` and `opacity`, so they stay smooth on an older iPad, and they stop when "Reduce Motion" is on.

The Bible text and the artwork are not free to copy. The fonts have their own open licenses in `fonts/`.
