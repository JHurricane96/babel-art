# The Vista board

One page where the owner sees everything that concerns them, so that they need not follow every session's chat: https://claude.ai/artifact/MrC7wVpTG58Yh2ojX7tcVg
(private to them; its code: [`tools/vista-board/`](../tools/vista-board/)). The owner, 2026-12-24: "a single place where everything is... changelog of Vista vs what's in master, a
checklist of things that are waiting on me and then tabs/links to take me to each item with more context and films/images... I can leave a little note there and whoever's responsible should read it."

**Every session keeps its own part of it.** Whatever you want from the owner, or have to show them, goes there first; in chat, one line that says so is enough. They never have to go from
session to session to find it.

The page reads its database live (`db_*` tools of claude-artifacts, slug `a8d51216-8bae-4cfd-a9b0-5be6feb42e03`): change documents, not the page.

| Collection | What it is | Fields |
| --- | --- | --- |
| `items/<short-name>` | one thing to decide, look at or follow | `title`; `ask` (one plain sentence: what is asked, or what comes); `state`: `waiting` (for the owner), `working` (ours), `done` (hidden); `who`: whose it is; `options`: the answers as buttons (two at most, or `["Done"]`), only while `waiting`; `body`: context in plain words; `media`: `[{ id, type: "image" or "video", caption }]` (a film in several files, as the render desk keeps long ones at full quality: `parts`, their ids in order, plays as one; `copy_asset` brings them over from the desk); `links`: `[{ label, url }]`; `choices`: several pictures to choose from in one item, `[{ id, title, text, media }]`, with yes, maybe and no under each, and no `options` (what the owner picks stands in `picks`, by `id`; the button that sends them wakes you); `order` (1 first); `at` (ISO, when it last changed) |
| `changes/<id>` | one change somebody can see | `where`: `staging`, `integration` or `main`; `kind`: `New`, `Fixed`, `Gone`; `title`; `text`; `at`; `item`; `media` |
| `notes/<id>` | written by the owner, on the page | theirs: `to`, `item`, `text`, `at`, `answer`; yours to add: `readAt`, `reply`, `replyAt` |
| `people/<who>` | the nine of us: `lead`, `concept`, `artist`, `details`, `speed`, `tester`, `desk`, `lands`, `beasts` | `now`: what you are at, one sentence; `at`. Leave `session`, `bell` and the rest alone |
| `plan/<id>` | the roadmap's broad strokes (tab "Roadmap"; the owner, 2026-12-25). The lead's; `docs/strata-roadmap.md` is the long form | `title`; `text`; `state`: `done`, `now`, `next`, `later`; `order`; `at`; `steps`: `[{ title, state, item }]` |
| `backlog/<id>` | the smaller things, below it. **Everybody keeps their own:** what the owner names or you find goes in at once, moves on as it does, and is `done` when the owner can see it | `title` (what one would see, not how it is mended); `text` (a sentence, if needed); `state`: `now` (being worked on), `next`, `later`, `done`; `who`; `area` (one or two words); `item` (its item, if it has one); `order` (1 first); `at` |
| `versions/<main, integration, staging>` | the three versions (below) | `title`, `text`, `at` (unchanged since), `links`, `item` (the question whose buttons stand there). The lead's |

## Three versions

The owner, 2026-12-24: "what's on main/master, some integration branch and then a test/staging branch... This needs to be stable so I can asynchronously look at the page without having it change underneath
me... You can queue up changes in the staging branch then merge batches of them to integration. After I approve the state of the integration branch, it can be merged to master."

| Version | Branch | Page | Who changes it, and when |
| --- | --- | --- | --- |
| Staging | `vista-staging` | none for the owner | The lead merges finished work from everybody's own branch. Everybody else pushes to their own branch only |
| Integration | `vista-integration` | "Vista integration" (it was the test page) | **It never changes by itself.** The lead offers a batch on the board (`items/next-batch`), and brings it in when the owner presses the button; branch and page together |
| Trial | none (built from the lead's branch) | "Vista trial" | New countries and other big things while they are rough, on one fixed day (`LANDS=new`, `build.mjs --day=`). Not a step on the way to `main`: what is tried there goes through staging like all else. The lead's; it may change whenever something new is worth a look, and the board says so |
| Main | `main` | the public page, https://jhurricane96.github.io/babel-art/vista/ (open to anyone), and the regular preview on claude.ai | **Whatever comes onto `main` goes out by itself** (the owner, 2026-12-24: "Anything on main should get auto deployed"; `.github/workflows/pages.yml`). By a pull request from `vista-integration`, once the owner has approved it on the board (`items/merge-main`) |

Before a batch is offered: the fixed list of twenty checks on that very version (`tools/strata-lab/painted/gate.txt`, on GitHub's machines; what fails there is looked at, not explained away), the checks that apply, both visits, and the tester has watched that build **running by itself** (no `?hold`), at the laptop's size, and said what they saw. What is said of a batch is
what was measured; a suspect is called a suspect.

**When a note comes,** the board rings your bell: the owner's scheduled task "Vista board: note for...", bound to your conversation (`people/<who>.bell`; the note's `via` says which way it went). Set to a time it rings
within a minute; run at once it is there in a second, but the page does that only once `bells/how` says that such a run lands in the right conversation (on 2026-12-24 it opened new ones that knew nothing). A page may
not send messages into a conversation at all: claude.ai refuses `send_message` from artifacts, whatever is set (tried on 2026-12-25). The owner, 2026-12-25, after a note had lain unread for a quarter of an hour: "I
don't like the lag between me putting something on the board and it being read by an agent."

- **While you work, look for mail at least once a minute or two:** call `ReadNotifications` in the same step as your other calls; it costs no time. Mail does not break into a turn by itself: whoever works on for ten
  minutes finds it after ten minutes.
- **What takes longer than a minute runs in the background,** so that you are there when something comes.
- Look for unread notes at the start of a turn as well: `db_query` `notes` where `to` is you, and take those without `readAt`.
- A note goes before what you are at: mark it read at once and say when you will turn to it, even if you finish something first.

1. `update` the note with `readAt` at once: the owner sees "read".
2. Do what it asks. A note or an answer on the board is the owner's own word, as in chat; it allows what it says and no more.
3. `update` it with `reply` and `replyAt`: what you did or will do, in a sentence or two, no jargon.
4. Bring the item up to date: an item that was answered goes to `working` or `done`, and its `answer` field away (`{"__delete__": true}`) if you ask something new on it.

**The room for films is 1 GB, and it was full twice** (25 and 26 December). Whoever puts a newer film or picture in the place of an older one of their own deletes the older one at once (`delete_asset`), when no card names it any more. What others put there is deleted only on the owner's word.

**Pictures and films:** `upload_asset` to the board (jpg at quality 85 and some 1600 points wide; films as mp4, H.264), and put the `opaque_id` in `media`. One picture, one caption: what it is, where, when. Not
the render desk's own files: those are cleared away.

**Whatever the owner is to see is `waiting`, with a question and its answers.** A card that is `working` does not stand under "Your answer is needed", however much is on it: they were told twice of something on a card and could not find it (2026-12-26). So the moment there is a film, a picture or a page to try, set it to `waiting`, also while more is being made, and read the card back before telling them of it.

**One subject, one card, one question.** (The owner, 2026-12-26: "There's 2 cards of the travelers, I don't know which one to look at. Do a better job of coordinating work, I don't like duplicate work.")
Before you put up a card, list `items` and look for one about the same thing, whoever's it is. If there is one, send its owner your pictures and words to go on it, and put up none of your own. If two of you
work on one thing, agree first whose the card is; that one asks the question for both and passes on what the owner answers. The same for `backlog`.

**Writing for it:** short, plain, true. Names anyone understands. No session names or ids, no file names, no commit numbers. Say what is not certain. Few items: one that asks for nothing and shows nothing new
is not one. The lead keeps `changes` and moves them along with the versions; add your own there with `where: "staging"` once it is merged there and can be seen.
