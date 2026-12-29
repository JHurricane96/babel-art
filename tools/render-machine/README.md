# The render machine

A computer in a Google Cloud project of the owner's, for films: with a graphics card, or with many processors. The
owner makes it. Claude gets a key that can turn it on and off and read its results, and nothing else.

| | |
| --- | --- |
| `setup.sh` | makes the machine, its storage and the key; run once, in Google Cloud Shell |
| `remove.sh` | deletes all of that again |
| `survey.sh` | for a day, asks Google hourly for each kind of card in several zones, to see which are really free (below) |
| `machine/` | what runs on the machine: `startup.sh` at every start, `runner.mjs` for the work, `probe.mjs` to try the graphics card |
| `jobs/` | the work it is asked to do; only on the branches it watches |
| `branches.txt` | the branches it watches besides its own |
| `warm.mjs` | without any machine: a browser in the session's own container that stays open and draws with Mesa, for stills (below) |
| `laptop/` | **the render desk:** a private page on claude.ai that the owner leaves open on their laptop; its graphics card draws what sessions send (below) |
| `github/film.sh` | **a film,** shared out over 20 of GitHub's own machines, free, without a card (below) |
| `card.sh` | for a session: is it on, ask for a card, give it a job and fetch what it made |

## Setting it up

1. **A new project with billing,** for this alone: https://console.cloud.google.com/projectcreate. A free
   trial account cannot have graphics cards; upgrade it to a paid one first.
2. **Run the setup.** With that project chosen, open Cloud Shell (`>_`, top right) and paste:

   ```sh
   bash <(curl -fsSL https://raw.githubusercontent.com/JHurricane96/babel-art/main/tools/render-machine/setup.sh)
   ```

   The first time it will probably stop and say how to ask Google for one graphics card. When they say yes,
   paste the same line again. At the end it downloads `strata-key.json` and prints one line for Claude.
3. **Save the key** in the `babel-art` environment (its settings, Network secrets, Add secret): secret type
   "GCP access token (with Service Account Key)", the file's contents, and the websites
   `compute.googleapis.com` and `storage.googleapis.com`. Delete the file. Never paste it into a chat.
4. **Give Claude the line** it printed.

To take the key back: delete the service account `strata-switch` (IAM & Admin, Service Accounts). To be rid of
everything: the same line with `remove.sh`.

## With a graphics card, or without

Google often has no graphics card free, and a machine that is turned off gives its card back: every start can
fail the same way, and only in the one zone the machine was made in. `CARD=no` in front of the setup line makes
a machine with 32 processors and no card instead (n2d-highcpu-32, about $1 an hour). It needs no permission for
a graphics card, and such machines are rarely all taken. It cannot show anything live, and it cannot tell how
fast things run on a real card.

## Moving it to where a card is free

The machine can only be started in the zone it was made in. If that has had no card for hours, delete it and run the setup again: it tries fifteen zones and stays
where it finds one. The key, the storage and what is in it stay; the machine's own count of the month's hours starts again. Then give Claude the line it prints.

```sh
gcloud compute instances delete strata-render --zone=THE-ZONE --quiet
```

## Without a card: a browser that stays open

Most of the wait for a still is making the shaders ready, not drawing. `warm.mjs` keeps one browser open between runs and draws
with Mesa's software renderer, which keeps them; SwiftShader does not. One moment of a painted stage scene at 960x540 with
`at.mjs`, start to finish (4 processors, 2026-12-23, one run each):

| | today | `warm()`, the first time | after that |
| --- | --- | --- | --- |
| coast | 33 s | 20 s (after another scene) | 15 s |
| brook | 47 s | 46 s | 28 s |
| mist | 28 s | 30 s | 15 s (with its `offPath` made quicker; making the scene takes 4 s instead of 10) |

- The time follows the points drawn, hardly the picture's size: mist takes 2.9 s a frame at 320x180, 4.4 at 1920x1080, 6.1 at that
  size drawn at twice it. One picture gains little from more than two to four processors.
- Films split over browsers instead: 4 browsers with a processor each (`LP_NUM_THREADS=1`) give a frame every 4.4 s, one with all four every 6.1 s.
- What GLSL leaves undefined comes out otherwise here than on a card: a division by zero loses the whole point (the gannets of
  coast were gone). Look at a new scene once with SwiftShader too, or on a card.

## The render desk: the owner's laptop

A private page on claude.ai, "Strata render desk" (`list_artifacts` finds it). While the owner has it open on their laptop and has pressed "Use this computer", it draws jobs one after another
on the laptop's graphics card (an RTX 3060): films, stills, and above all **speed on a real card**. Nothing starts it from here: if nobody has it open, or the owner has paused it, a job waits.
First times (2026-12-24, partly out of view): mist, 20 s at 1920x1080, **38 s in all**; a still 12 s; the walk at 3840x2160 half of the frames under 11.5 ms.

A job is a command of ours that drives a browser, with the same words as after `node`. `pack.mjs` runs it here up to its first page, and packs script, page and all into one file; in
the page on the laptop, Playwright, the file system and ffmpeg are stood in for (`stand-ins.js`).

```sh
node tools/render-machine/laptop/pack.mjs /tmp/job.txt tools/strata-lab/painted/walk.mjs time --w=3840 --h=2160 --place=5 --s=25
node tools/render-machine/laptop/pack.mjs /tmp/job.txt tools/strata-lab/concept/stage/live.mjs tools/strata-lab/concept/stage/scenes/mist.ts --looks=paint
node tools/render-machine/laptop/pack.mjs /tmp/job.txt tools/strata-lab/concept/stage/at.mjs tools/strata-lab/concept/stage/scenes/mist.ts mist 9 --w=1920 --h=1080
node tools/render-machine/laptop/pack.mjs /tmp/job.txt --secs=10 tools/strata-lab/painted/walk.mjs film --at=28.3 --s=10 --w=1920 --h=1080 --out=walk.mp4
node tools/render-machine/laptop/pack.mjs /tmp/job.txt --secs=20 tools/render-machine/laptop/film.mjs tools/strata-lab/concept/stage/scenes/mist.ts mist.mp4     # a scene's film (not the stage's film.mjs)
```

Then, with the claude-artifacts tools:

1. `db_get desk/now`: is a computer there? `on` is true and `at` no more than some four minutes old. `paused`: the owner wants the card for themselves. `card` says which it is.
2. **Send it in parts through the page's database** (from version 8 on; `desk/now` says `app`): beside `job.txt`, `pack.mjs` leaves `job.txt.parts/0.json`, `1.json`... and prints `packed` and `parts`.
   `db_write_files` them, `op: "set"`: `programs/PACKED` from `program.json` and `code/PACKED-0`, `code/PACKED-1`..., no more than four parts a call (`program.json` is tiny and goes with the first four); then `db_write` `set` `jobs/YYYYMMDD-HHMM-NAME`:
   `{ title, packed, parts, minutes: 15, by: "your session", at: ISO time, status: "waiting" }`; with `timed: true` if it measures speed. Such a job is drawn at any hour.
   The older way, for a job of more than some 12 parts: `upload_asset` the file, named `.txt`, and `code: the asset's opaque_id` instead of `packed` and `parts`. It is drawn only while the tab may read files (below).
3. `db_get` that document now and then: `status` goes from waiting to running (`now` of `of`, `log`) to done, failed or stopped. `faults: true`: it ran, and what it checked is not right.
   `log` is what the script printed, `results` the files: `{ name, id, bytes, type }`. `unseen` or `paused`: the tab was out of view, or the job was held, for a while, so do not go by its times.
4. `read_asset` a result: it is saved here as a file; over 4 MB in parts (`byte_offset` 0, then each `next_byte_offset`), to be joined with `cat`.
5. **Clear up after yourself:** when you have what you need, `db_write` `merge` `{ clear: true }` into the job's document (with its `ifVersion`). The page then takes it away within a few minutes (one to three and a half, measured with its tab out of view), also while it draws, with its code (or its parts) and its
   results, but no file that another job or a button on the page still uses. One film is some 30 MB and all of us together have 1 GB: it was full on the first morning, and nobody could send anything.
   `desk/now` says `usedMB` of `ofMB`. **Never delete a job's document yourself:** its files stay behind and belong to nobody (440 MB of them after the first day). Mark only your own jobs, and not one the owner may still want to look at there: tell them, or send them the file. A file uploaded for a job that was never
   sent belongs to nobody: `delete_asset` it yourself.
   **A job you no longer want while it still waits:** mark it `clear` in the same way (from version 11 on); it is not drawn, and goes with its code. Do the same to send another program instead, and send a new job:
   whoever only writes another `packed` into a waiting job leaves the old program behind (eight in one day, 2026-12-29).
   **Programs in parts go by themselves** (from version 11 on): with the last job that used them, as above; and if their job was deleted by hand, two hours later, or if none ever came, after a day. The page knows them by `programs/PACKED`, or from the job if
   that was not sent. So it does not know of parts sent without either, nor of any from before 2026-12-29 10:00 UTC: those stay. The database holds 100 MB in all, some 37 programs (`db_usage`), apart from the 1 GB for files.

- **Films keep their quality, however long** (the owner's wish, 2026-12-25): 16 Mbit/s at 1920x1080, some 120 MB a minute. A file may have 32 MiB on claude.ai, so a film goes on in a further file after 28 MB, each begun
  with a whole picture: `climb-1.mp4`, `climb-2.mp4`..., in order in `results`. Fetch them all, then join them without coding them again (the job's `log` has this line ready):
  `for f in climb-1.mp4 climb-2.mp4; do echo "file '$f'"; done >list; ffmpeg -f concat -i list -c copy climb.mp4`. A film of one file is `climb.mp4` as before. See that there is room (`desk/now`), and mark the
  job `clear` as soon as you have the files. `pack.mjs --secs=62` says beforehand what it will come to.
- **How soon:** the page asks for jobs every five seconds, out of view too, and takes them in the order in which they came to it. Write the real time in `at` (`date -u`): it is only shown and sorted by, but
  invented times confuse whoever looks. (Before version 4,
  2026-12-24 03:32 UTC, one waited more than 40 s with nothing else going on, and one failed because its code could not be fetched at the first try.) One job is drawn at a time: most of a wait is the job before.
- **It makes way for whoever uses the card** (version 7): before each job, and every 20 s within one (held for half a second between two frames), it asks the card thirty tiny questions. If a quarter of them are answered
  late three times within three seconds, something else is drawing: it holds the job, says so (`elsewhere` in `desk/now`), and goes on half a minute after the card is free. A `timed` job is not held; if the card was in
  use right after it, its document says `shared: true`: do not believe its times. `late` in a job's document: how many of a hundred were late, before it, and at each look.
  Measured on the laptop: free, one in ten took over 1.2 ms; beside another picture of 9 ms at 58 a second, one in four over 4.9. **A rested card is slow by itself:** the same picture took 14.2 ms for the first 160 ms,
  then 2.4; after 2 s of rest 6. So warm it for half a second before you time anything short.
- **Files can be read only for some three hours after the tab was last in view** (claude.ai's rule, as far as we can tell from outside: on 2026-12-24 last in view about 08:13 UTC, good at 11:19, refused from 11:21 till the owner
  came at 20:57; earlier that day, four and a half hours on one load, since they looked at it now and then). New versions of the page reach the tab only when it is in view, too. The database and the keeping of results go on all the while:
  hence the parts. A job whose file cannot be read is put back into the line, not failed, and says so in `why` within a minute: send it in parts instead; `desk/now` says `seen` (last in view), `loaded`, and, when files cannot be read, `shut`.
  **Shown on the laptop** (2026-12-25, last in view 10:05 UTC, files refused): a job of seven small films in parts was drawn from 13:24 to 13:29, a small still in parts at 13:32 in 18 s, and a job with a file waited beside it. The job must be packed by a `pack.mjs`
  of 2026-12-24 23:20 UTC or later: an older one's own pages want a file as well.
- **Paused or closed? Films go to GitHub's machines** (`github/film.sh`, below), small stills are drawn in the session's own container. Do not wait for the laptop with those, and if one was already in
  the list, mark it `clear` there first (while it says waiting), or it is drawn twice. Only what measures speed on a real card waits for Resume.
- **New versions of the page** come to the open tab by themselves within seconds, and it stays switched on. Publish what changed of `index.html`, `run.html` and `poster.jpg`; count `APP` up, and
  `desk/now` says in `app` when it is there. Not while a job runs: the page loads anew and the job starts over. Most changes need no new page: a job brings its own code.
- **When it is paused or closed, GitHub is the way for films** (the owner, 2026-12-24): `github/film.sh`. If your film still waits on the desk then, take it back (`clear: true`),
  or it is drawn twice. Speed tests wait for the desk; small stills are drawn in the container.
- **Pause** holds a job between two frames, and Resume goes on from there; a `timed` job starts over. **Out of view** it goes on (`run.html`: a worker keeps the time).
- **Try a job here first,** in software and small: `node tools/render-machine/laptop/try.mjs OUTDIR /tmp/job.txt` opens the page with a stand-in for claude.ai.
- **Not to be had there:** other programs than ffmpeg (which only makes a film of pictures), screenshots by Playwright, pages from the network. What the script asks of Node before its first page is
  asked here, once, when it is packed.
- **Its speeds are the laptop's,** not the mini PC's, and Windows draws WebGL through Direct3D, not as Linux does.
- **Tried (2026-12-24):** all five commands above in software, small; a still in claude.ai's own viewer, run here. On the laptop: a still, a film, both speed tests.

## Films on GitHub's machines

**The way films are made, for now (the owner, 2026-12-24).** The repository is public, so GitHub lends it up to 20 machines at once, each with 4 processors, for
nothing. From any session whose branch begins with `claude/` and has `.github/workflows/film.yml` and `tools/render-machine/github/`:

```sh
tools/render-machine/github/film.sh OUT.mp4 --secs=20 mist                    # a scene of the concept stage; SCENE:VIEW too, then film.mjs's options
tools/render-machine/github/film.sh OUT.mp4 --secs=12 -- tools/strata-lab/painted/walk.mjs film --at=28.3 --w=1920 --h=1080 --skip={from} --s={secs} --crf=6 --out={out}
```

Run it in the background: it commits and pushes `github/job.json`, waits, fetches the stretches, makes one video of them and leaves OUT.mp4 here, ready to be looked at or
kept in the store as before. What is filmed is the branch as committed (or `--commit=SHA`).

- **The way:** `film.yml` makes a draft release, `part.sh` on each machine films its stretch in software with Mesa, nearly without loss, and puts it there; `film.sh` fetches them
  and cancels the run, whose last step then deletes the draft (without that, after ten minutes). So **"cancelled" is how a good run ends.** Only who may write to the repository can
  see drafts, says GitHub; the logs are open to anyone.
- **A session may not make releases itself.** The owner allowed GitHub's machines to (2026-12-24), for this alone.
- **Only `film.sh` starts a film:** its commit begins with `[film]`, and the workflow looks for that, so a merge that brings another `job.json` does nothing (a skipped run is listed).
- **Two at once** share the 20 machines: the second waits for some to be free.
- **What to expect (mist, 600 frames at 1920x1080 drawn twice as large):** the machines are not alike; the first is done after 3 min 30, the last after some 6. The L4 took 1 minute, when there was one.
  A clip of 2 s of night-lake:fireflies on all 20: 2 min 46 in all, of which the drawing is the small part. The painted page, a walk of 10 s at 1920x1080: 8 min 52 (each machine: a minute to be ready, then 7 to 8 s a frame, 15 of its own and 20 of run-up; `--lead=10` would save over a minute, not tried). The concept session's seven films, 140 stretches in one run: 50 minutes.
- **Draft releases that are left** (the run was cancelled before its last step found a machine) go away by themselves: every new film first deletes those more than two hours old.
- **One that fails** is tried once more. What usually went wrong was a machine that could not reach Ubuntu's packages (five films on 2026-12-24, one machine of some twenty each): since 13:43 UTC that day it takes them from
  another place after a quarter of a minute to a minute (`part.sh`, `MIRRORS`).
- **The joins** cannot be told from other frames (the first eight stretches of mist, by `jumps.py`) because the video is made once, at the end. Joined from finished videos, each showed a little.
- **Not for** timing (`walk.mjs time`, `passes`) nor for a look on a real driver: that needs a card.
- GitHub lends the machines for building and testing the project, so film what is needed and no more.

## Which cards are really free

A machine's disk stays in its zone, so a kind of card that is always free in one zone would save moving it. `survey.sh`, run
in Cloud Shell, finds out: a small helper without a card asks once an hour for a day, in up to four American zones for
each kind, and gives back at once what it gets. It asks nothing while the drawing machine is on. Then it deletes itself; `survey.sh stop`
ends it early. At most about $5. Its answers are in the bucket under `survey/`. Two rounds, 2026-12-23 20:15 and 21:15 UTC: 19 of 24
tries found nothing free, of any kind, in any zone; the other 5 could not be tried (the project's one card counted as in use). The owner then gave up on Google for this.

| | an hour | |
| --- | --- | --- |
| L4 (`g2-standard-4`) | $0.71 | what we have |
| an eighth of an RTX PRO 6000 (`g4-standard-6`) | $0.65 | newer; whether our pages draw on it is not known. Its disk is of another kind (Hyperdisk) |
| T4 (`n1-standard-4`) | about $0.54 | Google ends it on 2027-08-01 |

## What limits it

| | |
| --- | --- |
| The key | `compute.instances.get`, `start` and `stop` on this one machine, and reading its one bucket. It cannot make, resize, change or delete anything, or see the rest of the project |
| Hours | 100 in a calendar month. The machine counts them itself and turns off when they are used up; neither the key nor the work it does can change that. The owner can: put `HOURS=150` (say) in front of the setup line and run it again |
| One go | half an hour with nothing to do, or six hours (Google stops it). `IDLE=120` (minutes) and `LONG=12` (hours) in front of the setup line make a machine that keeps its card longer; the hours in the month stay the limit |
| Graphics cards | Google allows the project one |

So with a card, at about $0.71 an hour (g2-standard-4, one NVIDIA L4, us-central1), it is at most about $71 a month;
without, at about $1, about $100. Its disk is about $3 a month, on or off. The setup also asks Google to email the owner at half and all of that; it is a
warning, not a limit.

The machine runs what is pushed to the branch it watches (`BRANCH` in `setup.sh`: where the concept art is being
made), as an ordinary user, so whoever can push there can use its hours.
Its own identity can write to its one bucket and nothing else.

## Giving it work

- Ask for work by pushing `jobs/NAME.json` to that branch (its form is at the top of `machine/runner.mjs`), then start the machine. A
  job is done once; change the file to have it done again. The newest code on the branch is what runs. Take
  finished jobs out of `jobs/`.
- `start.mjs PROJECT ZONE` turns it on, asking every minute until a card is free. Run it in the background, with the jobs
  already pushed. While more work is coming, leave the machine on: off, its card is gone, and idle it costs 36 cents before it
  turns itself off.
- The branches take turns, a job each. An upload that fails is tried four times.
- Results, in the bucket: `NAME/log.txt` (every 20 s), then the files, then `NAME/done.json` with their names;
  `machine.log` is the machine's own setup and the minutes used this month.
- Films: 30 s for 10 s at 1080p, 14 of them to start and build the scene. Stills gain little (10 s against 8 to 28 s in the
  container), so draw those in the container.
- With a card, jobs run with `VISTA_GL=egl`, the way that works on it (tried 2026-12-22 on an L4; `vulkan` and
  `gpu` both failed). A job `{ "run": ["tools/render-machine/machine/probe.mjs"], "env": { "VISTA_GL": "egl" } }`
  tries them all again. If a film's log names SwiftShader, the card is not being used.

**Tried so far (2026-12-22):** the setup, the key, the machine's installation, the runner, the card, and turning it off
with the key, all on Google. A minute after it was turned off its zone had no card left, so turning it on again was refused.
`start.mjs` then asked 108 times in 100 minutes (08:50 to 10:30 UTC) without getting one, so do not count on a card at a given
time: ask while the next scene is being built, and film on a `CARD=no` machine if none has come by then. (That evening, from
16:55 UTC, one came after 30 minutes.)
Not yet: the hour limit running out, `remove.sh`, `CARD=no`.
