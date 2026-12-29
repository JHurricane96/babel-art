# Working in this repo

## The Strata roadmap

`docs/strata-roadmap.md` is the one place for where Strata is going and where it stands. Keep it
short and current: when work starts, finishes or changes the plan, update it in the same change.
Defects go in `tools/strata-lab/vista/BUGS.md`; bigger proposals get their own doc linked from it.

## The Vista board

What the owner has to decide, look at or know goes on their board, not into a chat they would have to find: [`docs/vista-board.md`](docs/vista-board.md) says where it is, how to write to it, and how to answer
the notes they leave there. **A note is read within a minute or two, not when you are done:** call `ReadNotifications` along with your other calls while you work, and run in the background what takes longer than a
minute. Every session keeps its own part of it up to date.

There are three versions, and work moves through them in this order: `vista-staging` (where finished work gathers), `vista-integration` (the page the owner looks at; it changes only when they ask for the
next batch) and `main` (what they have approved). The same file says who may change which, and what has to be checked first.

## Testing what Vista draws

Cloud sessions have no GPU. Chromium draws in software (SwiftShader), so a whole world frame takes
about 4 s, and a cold page load (making today's land) takes many seconds more. Slow checks have had
to be sped up again and again. Keep them fast from the start:

- **Use the harness** (`tools/strata-lab/vista/harness/README.md`). One browser stays open with the
  land and sprites saved, and checks are small scripts sent to it. Never cold-load the page for each
  check, and don't write one-off Playwright scripts that start their own browser.
- **Test at the smallest level that can show the problem:** Node (drawings, packing: `sheet.ts`),
  then the sprite lab (`?lab=sprites`, no land), then the warm world.
- **Every new or changed sprite** gets `run.mjs walk names=...`, which catches shrinking, jumps, and
  pops in and out from far off to right by the camera. It also gets a contact sheet to look at
  (`sheet.ts`, or `run.mjs sheet`).
- **Don't draw what you don't need.** Step without drawing (`vista.step(dt, false)`) and draw only
  the frames you measure. Answer the question with arithmetic where you can, as the `ground` check
  does.
- **For a new class of problem, write a dedicated check** in `harness/checks/` and add it to the
  README's table, rather than repeating slow whole runs.
- **Aim checks at what changed; sweep rarely.** (The owner, 2026-12-29, to save tokens and the render desk.) While something is being made: only the checks, places and days that the change can
  touch, asked for by whoever made it. The full round (tester, whole list, speed old against new) comes once for a batch, just before it goes to the integration page. Queue on the desk
  whatever gets you on faster ("I only want to help increase your iteration speed and the final quality of Vista"); several questions in one job, cleared when read.
- **Time checks** (`run.mjs` prints timings). If one takes more than a minute or two, make it faster
  before running it again.

### Test what the owner sees

On 2026-12-24 the owner filmed a fault at a glance that five sessions could not reproduce for three hours. The shadows broke whenever an animal was in sight, and every check of ours switched the animals off
to have a quiet picture. So:

- **Whatever a check switches off is a blind spot.** Run with everything on: animals, people, birds, weather, the page's own loop and loading (no `?hold`, or `&sketch&patient`), the laptop's size and detail
  (`&further=2.4`), all paces, from high up too, after a jump, turning. If something disturbs a comparison, mask it in both pictures; do not leave it out.
- **Look for any difference, not for the fault you know.** `tools/strata-lab/painted/tester/` draws each moment twice, as the page draws it and as it should be, on random walks. It is the gate for every
  batch. It counts for what it has been shown to find: faults hidden by somebody else, the key unopened.
- **Look at the whole picture, at full size, before calling anything a fault or a cure.** A cropped strip made parrots into a shadow fault. Say "suspect" until it is shown by eye, and gone by eye with the cure.
- **When a fault cannot be reproduced, ask what differs between how we look and how the owner looks,** before thinking of more causes. "Mark a problem" on the page "Vista diagnostics" records exactly that.

## Where to draw: stills, films, tests

The owner's choice, 2026-12-24; how to is in `tools/render-machine/README.md`.

- **The owner's laptop** (RTX 3060), through the private page "Strata render desk": tests, speed on a real card, stills and
  films in seconds. It is their own computer: look at `desk/now` first, do not count on it being open, and send what is needed.
- **GitHub's machines** (`tools/render-machine/github/film.sh`): films whenever the desk is closed or
  paused, in 6 to 10 minutes. Speed tests wait for the desk.
- **This container**, in software: small stills and checks (`tools/render-machine/warm.mjs` keeps a browser ready).

## Reviewing what Vista shows

The owner judges look and feel; bugs should not reach them. For any change to what Vista shows:

- **Run the checks that apply:** `walk` for sprites, and `ground` or `pops` for the world. Anything
  that changes what is drawn where also gets `blinks` (sprites coming and going as the walk goes
  on, at 6x and 30x): stills never show a pop. Anything that moves the camera gets `underground`
  (the camera inside the land, every frame, every mode and speed), `camera`, `cuts` and `pause`
  (pause and play mid-glide).
- **Check the day the owner will see.** The page shows today's world, a new one every day, so
  before publishing a preview run `underground` and `blinks` on today's (`seed=YYYYMMDD`) as well
  as the pinned day: bugs that the pinned day's land never triggers show up on someone else's.
- **Shoot the lookbook after the change** (`run.mjs lookbook tag=after`), and before it if you will
  compare. It shows the pinned day's world, and a fresh day (`seed=<another day> stops=3`) so that
  nothing gets tuned to the same frames.
- **Have the `vista-tester` agent (`.claude/agents/`) look for defects.** Give it the folders, the
  check output, `tools/strata-lab/vista/BUGS.md` and its previous report. Give it nothing about
  what you changed or why.
- **Fix the defects your change caused or touches; list the rest in `BUGS.md`.** A clean test report
  means no obvious bugs, not that it looks good.
- **Then show the owner the change** in whatever view suits it (a studio sheet, the diorama, the
  sprite lab, the lookbook), for look and feel. They playtest once things look right in isolation.
  The look is the owner's call: never claim something looks good on the tester's word.

## Sprite art

How sprites look belongs to the sprite artist's session and lives in `tools/strata-lab/vista/art/`
(its README is the whole interface). Change it only through that session or with the owner.
