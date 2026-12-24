# The Strata board

One page where the owner sees everything that concerns them, so that they need not follow every session's chat: https://claude.ai/artifact/MrC7wVpTG58Yh2ojX7tcVg
(private to them; its code: [`tools/strata-board/`](../tools/strata-board/)). The owner, 2026-12-24: "a single place where everything is... changelog of Vista vs what's in master, a
checklist of things that are waiting on me and then tabs/links to take me to each item with more context and films/images... I can leave a little note there and whoever's responsible should read it."

**Every session keeps its own part of it.** Whatever you want from the owner, or have to show them, goes there first; in chat, one line that says so is enough. They never have to go from
session to session to find it.

The page reads its database live (`db_*` tools of claude-artifacts, slug `a8d51216-8bae-4cfd-a9b0-5be6feb42e03`): change documents, not the page.

| Collection | What it is | Fields |
| --- | --- | --- |
| `items/<short-name>` | one thing to decide, look at or follow | `title`; `ask` (one plain sentence: what is asked, or what comes); `state`: `waiting` (for the owner), `working` (ours), `done` (hidden); `who`: whose it is; `options`: the answers as buttons (two at most, or `["Done"]`), only while `waiting`; `body`: context in plain words; `media`: `[{ id, type: "image" or "video", caption }]`; `links`: `[{ label, url }]`; `choices`: several pictures to choose from in one item, `[{ id, title, text, media }]`, with yes, maybe and no under each, and no `options` (what the owner picks stands in `picks`, by `id`; the button that sends them wakes you); `order` (1 first); `at` (ISO, when it last changed) |
| `changes/<id>` | one change somebody can see | `where`: `next` (made, not on the test page), `test` (on the test page, not in `main`), `main`; `kind`: `New`, `Fixed`, `Gone`; `title`; `text`; `at`; `item`; `media` |
| `notes/<id>` | written by the owner, on the page | theirs: `to`, `item`, `text`, `at`, `answer`; yours to add: `readAt`, `reply`, `replyAt` |
| `people/<who>` | the seven of us: `lead`, `concept`, `artist`, `details`, `speed`, `tester`, `desk` | `now`: what you are at, one sentence; `at`. Leave `bell` and the rest alone |

**When a note comes,** you are woken by it (a scheduled task of the owner's, "Strata board: note for..."). Look for unread ones at the start of a turn as well: `db_query` `notes` where `to` is you, and
take those without `readAt`.

1. `update` the note with `readAt` at once: the owner sees "read".
2. Do what it asks. A note or an answer on the board is the owner's own word, as in chat; it allows what it says and no more.
3. `update` it with `reply` and `replyAt`: what you did or will do, in a sentence or two, no jargon.
4. Bring the item up to date: an item that was answered goes to `working` or `done`, and its `answer` field away (`{"__delete__": true}`) if you ask something new on it.

**Pictures and films:** `upload_asset` to the board (jpg at quality 85 and some 1600 points wide; films as mp4, H.264), and put the `opaque_id` in `media`. One picture, one caption: what it is, where, when. Not
the render desk's own files: those are cleared away.

**Writing for it:** short, plain, true. Names anyone understands. No session names or ids, no file names, no commit numbers. Say what is not certain. Few items: one that asks for nothing and shows nothing new
is not one. The lead keeps `changes` and moves them along when the test page or `main` is brought up to date; add your own there with `where: "next"` when it can be seen.
