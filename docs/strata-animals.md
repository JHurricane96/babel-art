# Animals that live, and scenes that are caught

The owner, 2026-12-29: "Let's make animal interactions more common for now, we can tone it down later"; "a combination of simulation so they're not
predictable and staging, which can use knowledge of simulation and the path to plan so that interesting things get captured"; "a bunch of unique things
[...] not just 1 per animal"; "peacocks dancing in the rain". Decided before: the catch is shown, the three only watch, no fantastic creatures yet.
What was thought in December about populations and needs stands in [the fauna proposal](strata-fauna.md); this says how it is built in Vista.

## What helps us

**The hour goes by the place.** At 17.6 km it is always 10:50, whatever the pace. So for every metre of the road it is known beforehand at what hour one is there,
and only that hour is ever seen there. A whole day of the animals can be reckoned with the world, before the day, and the page reads from it. It costs the phone nothing,
and a jump along the bar finds the same herds.

Two clocks, therefore: **the day's hour** (by the place: where a herd is, whether it is hungry, hot, tired) and **the seconds** (what is played while one goes by).

## Four steps

| | What it does | When | Where |
| --- | --- | --- | --- |
| **1. The day's life** | Groups live through the whole day on the land within some 3 km of the road. Needs drive them: hunger, thirst, heat, tiredness, fear; for some hours rivals. They go to water, shade, grass, look-outs; hunters go where prey is. Who meets whom, and how it ends, follows from that and from chance | beforehand | `painted/wild/day.ts` |
| **2. The scout** | Goes the road through that day, each metre at its hour. Notes what happens within sight, and how well it would be seen: how far, how open, which side, how much light. Then it plans: which meeting becomes a scene, where exactly, from which side we come | beforehand | `painted/wild/scout.ts` |
| **3. The scene** | Plays it, near us: parts for each animal, a beginning, a turn, an end, and what comes after. Every animal is steered, not a film played off, so the same scene is never the same twice | while one walks | `painted/wild/scenes/*.ts` |
| **4. The stage** | Begins a scene so that its best moment falls when we have it in view, at 1x sooner or later than at 6x. Brings everybody on from cover or from far off, and lets them go. Tells the camera and the three | while one walks | `painted/wild/stage.ts` |

**Simulation says what and where, staging says when and how it is seen.** The scout never invents a meeting: it chooses among those that came about. So a waterhole is busy because it is hot
and the only water about, and wolves are near it for that reason.

**One day is lived, once.** (The owner, 2026-12-29, on the first plan, which lived several and kept the best: "Don't like the idea of multiple scouting days, there's going to be lots of simulation so this seems like a cheap shortcut that could get expensive.")
So the one day has to be rich by how it is begun, not by luck: the road and its hours are known before the first herd is set down.
- *Who lives where:* ranges are laid so that their water, their pass, their shade and their crossing lie where the road goes by, at the hour at which the need for it is greatest. The day itself then runs freely.
- *Weather is laid the same way:* the first shower of a day goes over a land where peacocks live, if we come through one, at the hour we are there; some of them stand near the road, and dance in it. Built (`wild/day.ts`, `weatherOf`), and drawn (`shower.ts`): soft grey light and thin rain, coming and going over 220 m.
- *Close by it is reckoned finely, far off coarsely:* who can be seen from the road in the next hour by groups and single animals, the others by groups in long steps.
- *A stretch where nothing came about* gets small scenes of those who do live there. Nothing is reckoned again for it.

### How often

Common, for now: **something every 300 to 500 m** where animals live (at 1x every four to six minutes, at 6x every minute or less), of three sizes:

- *small* (one or two animals, 5 to 15 s, near the way): a fox leaps on a mouse, hares box, a heron strikes. Two of three.
- *middle* (a group, 20 to 60 s): stags lock antlers, elephants bathe, cranes dance. One of four.
- *great* (many, a minute or more, seen from far): a hunt, a river crossed, a ring against wolves. One or two in each land that has them, never two in a row. Many together are one too: a herd that gallops, bathes, drinks or files by, two males with both their herds looking on. None is of the kind of the last two.

One number (`BUSY`) turns all of it up or down. Quiet stretches stay: after a great one some 400 m with small ones only.

### By pace

- **1x:** all of it. A great scene is worth a stop: the three stand and watch, the camera pans over and holds, as at a viewpoint (not every time).
- **6x:** 100 m go by in 12 s. Great and middle scenes only where they are seen from 200 m off or more, begun earlier; small ones short and near.
- **30x:** none begins. One sees the day's life itself: herds that move over the land.

### Rules

- **Nothing pops.** Who takes part was there before, grazing or lying, or comes out of cover or from beyond 250 m. Nobody is taken away in view; what is left (a carcass, dust, trodden snow) stays while we can see it.
- **It holds when we do not do as planned.** We stop, turn, change pace, jump: a scene waits in its first part (they graze, they eye each other), or plays on and ends by itself.
- **It is readable in two seconds** at the size it has on the wall: outlines first. No gore: a catch is seen from some way off or half hidden in dust and grass; then feeding, then vultures.
- **Most hunts fail,** as in life (three of four).
- **The three and the road are clear** of it: nobody runs through them or through us (`lane.ts` knows how).
- **Weather takes part.** Rain, wind, mist and heat are causes like hunger.

## What they do

*Now:* bodies we have. *New:* a body to make. The movements were all new on 29 December; what plays is in `painted/wild/scenes/`.

| Animal | Alone or among themselves | With others |
| --- | --- | --- |
| Caribou | long files over the snow; bulls lock antlers; calves race; dig for lichen | swim a river; flee wolves, split in two |
| Wolves | trot in file; howl, one after another; play; | hunt caribou, deer, bison calves; driven off by musk oxen; ravens at their kill |
| Musk oxen | two bulls run at each other, heads clash; shake snow off | a ring around the young against wolves |
| White bear | cubs wrestle; stands up to smell; swims | waits at a seal's hole |
| Seals | slide into the water; look out of a hole; pups | all go at once when the bear comes |
| Brown bear | rubs its back on a tree; cubs climb; digs | fishes where the salmon leap |
| Fox | the high leap onto a mouse in snow or grass; carries its catch home | steals from an eagle |
| Hares | box, standing up; freeze, then dash in zigzag | taken, or missed, by an eagle |
| Deer | stags roar, walk side by side, lock antlers; fawn learns to stand; bound over a brook | white tails up, all gone |
| Boar | root; wallow in mud; piglets in a row | sow charges a wolf |
| Ibex | rams rear up and clash; go along a ledge in file; leap a gap | a kid called over by its mother |
| Bison | roll in dust; bulls push head to head | close up against wolves; cross a river |
| Horses | stallions rear and fight; roll; foals chase | gallop along beside the three for a while |
| Elephants | bathe and spray; throw dust; pull down a branch; greet with trunks; calf slides down a bank | drive lions from the water |
| Giraffes | fight with their necks; drink with legs spread | look over the trees at a hunt, all one way |
| Zebra, wildebeest | groom each other; kick; roll | cross a river; run as one from a lion |
| Gazelles | leap on the spot with stiff legs; bucks lock horns | race a hunter, turn at the last moment |
| Camels, oryx | kneel and rise; wrestle with necks; duel with horns on a crest | a long drink, all in a row |
| Flamingos | march in step, heads turning together (they really do); run over the water to fly | go up in a wave before an eagle |
| Herons, egrets | stand, strike, swallow; quarrel over a fish | ride on a buffalo |
| Cranes | dance: bow, leap, throw grass | answer each other over the moor |
| Eagles | two lock claws and tumble; feed young on a ledge | take a fish off the water; take a hare |
| Geese | come down on a lake, feet first | one keeps watch |
| Starlings | the great cloud | a falcon cuts through it |
| Gulls | drop like stones into the sea | chase one that has a fish |
| **Peacocks** (new) | **dance in the rain: the train goes up, shivers, they turn; hens walk by as if it were nothing**; call from a tree; walk over a wall | flee up into the trees before a boar |
| **Lions** (new) | lie in the shade; cubs hunt a tail; roar at dusk | hunt at dusk; quarrel with vultures |
| **Vultures** (new) | circle, come down in a spiral, hop and quarrel | show from far where something died |
| **Salmon** (new) | leap up a fall | bears, eagles |
| **Monkeys** (new) | from tree to tree, one after another | cry out at a hunter; steal fruit in a village |
| **Crocodile** (new) | a log that is none; slides in | a river crossed |
| **A whale** (new) | blows, shows its tail, leaps once a day off the sea cliffs | gulls over it |

### Many more kinds, hunters first

The owner, 2026-12-29: "Will we not need many more predators?" and "Probably many more animals in general". Today only wolves, bears and foxes hunt; savanna, jungles, deserts and high mountains have nobody to be afraid of.
Bodies are built in families, one maker with measures and coats for each, since all on four legs share one skeleton. In this order, a family at a time:

| | Family | Kinds | Lands that gain |
| --- | --- | --- | --- |
| 1 | Cats | lion (with mane, lioness, cubs), cheetah, leopard, jaguar, tiger, snow leopard, puma, lynx, caracal | plains, jungles, bamboo, peaks, red rocks, dunes, woods |
| 2 | Dogs and hyenas | jackal, coyote, hyena | plains, dunes, prairie |
| 3 | Great birds | vulture, eagle that sits and strikes, owl, ostrich, pelican (peacock: the asset artist, already begun with) | everywhere |
| 4 | Heavy ones | rhino, hippo, moose, yak, tapir, warthog, panda | plains, flooded forest, peaks, woods, bamboo |
| 5 | Of the water | crocodile, otter, beaver, orca, whale, turtle, salmon | rivers, coast, maple lakes |
| 6 | Small ones in groups | meerkat, marmot, prairie dog, monkeys | dunes, peaks, prairie, jungles |

_29 December: first versions made of all four-legged ones in the table and of vulture, eagle, owl, ostrich, pelican, orca, whale, turtle, salmon (names, sizes, lands: [the models' README](../tools/strata-lab/concept/models/README.md), "Painted animals"). Not yet: a monkey that climbs; the finer work._

Rough and a whole family together first, then fine. **More of them about, too:** herds larger and closer together where the land is open; how many can be near us is measured on the phone and the laptop (below), and what lies beyond is drawn simply.

## Who does what

Side by side, not one after the other. Each part can be tried without the others.

| Part | Who | First to see |
| --- | --- | --- |
| Movements and scenes (3): one skeleton for all four-legged animals, sized to each, as the three have theirs; so what one learns all can do | concept session | films: wolves hunt caribou; musk oxen close a ring. *Plays since 29 December: 41 scenes with some 200 casts, from the hunts of 16 kinds of hunter to a hare that lies flat; to look at on the page "Animals in motion" and beside the road. Not made: whatever needs a tree (a leopard on a branch, monkeys), a quarrel at the kill, swimming* |
| The day's life and the scout (1, 2) | speed programmer | a day as a film on a map; how much one meets, by land and km |
| The stage (4): beginnings and ends, cost, shadows, mirrors, nothing pops | second programmer ("Details") | stags that lock antlers beside the road, on the trial page. *Plays since 29 December: the day's own scenes, and where the day has none near the road, others that suit the land; `?wild=0` leaves them out (`painted/README.md`). The great ones are gone through beforehand, unseen, and put where their best moment comes before us; a scene that finds no good place is left out; where small ones play the grass is short and no flowers stand, and about every group of low ones too. Hunters count as much as their prey when a place is chosen. Herds in the way of a stampede run from it; no herd is put into a wall (`tester/walls.js`)* |
| New bodies, a family at a time, hunters first | the animal maker (new) | all the cats side by side |
| The peacock | asset artist, beside the things for the lands | train down and up |
| Camera and the three, what is worth a stop; putting it together | lead | |
| Does it pop, does anybody go through anybody, is it seen, is it too much | tester | |

### What they agree on

- `Company` (`herds.ts`) and `Moment` (`herd.ts`) stay: a scene gives animals that can be asked where they are at any moment of the last half minute.
- `wild/kinds.ts` holds the shared types; whoever needs a change there says so to the others first:
  - `Life`: the day's groups, each `{ kind, n, track: [hour, x, z, doing][] }`, and `meets: [{ hour, s, x, z, who, what, ends }]`.
  - `Planned`: `{ scene, s, x, z, face, side, cast: [kind, n][], ends, seed, size, seen: [from m, to m] }`, sorted by `s`; it goes into the day's file (at most 60 KB a day).
  - `Scene`: `{ name, size, cast, needs(ground), long: [least, most], best, make(planned, ground, now, v) }`, where `best` is the second of its best moment, and `make` gives a `Company` with `leave()`.
- All by the seed: the same day, the same scenes, for everybody who looks.

### What it may cost

- On the phone a picture must not get slower by more than 2 thousandths of a second on average; at most 24 animals near by in full detail (a wall: 48).
  *Measured on 29 December on the owner's laptop, at a phone's size, 900 m at 6x with two scenes at a time:* the page's own work for the herds is 0.4 thousandths of a second a picture in the middle and 2.0 in the worst one of twenty (0.1 and 0.9 without the scenes; in the morning it was 0.9 to 1.2 and 3.3 to 4.5). What the card does for them is not in it. Herds beside or behind the picture rest: nothing of them is worked out (`tester/rests.js`). Two or three steps a minute still take some 25: they fall on anybody's part, so by all signs the browser clears its memory.
- Loading: no more than half a second longer; a scene's movements are fetched as one comes near.
- Beforehand: at most 60 s for a day.

### How it is checked

`npx tsx painted/wild/check.ts DAY` (arithmetic): nobody in deep water or on a wall, nobody faster than it can run, both sides agree how it ends, the road is clear, enough and not too much by land.
In the page: `blinks`, `mingle.js` and `meets.js` with scenes on; and a new one, `caught.js`: is a planned scene's best moment in the picture, how large, at 1x and at 6x?
Then the owner's eye: first single films, then the trial page.

### A day that does not turn over

One row of chances served the whole day, so a stone moved beside the road changed nearly every scene of it. Since 29 December each has its own (proposed by the lands' session, `strata-animals-steady.md`):

- **A group's chances** come from its land and which mark along that land it lives at, and from the minute since that land began (`own` in `wild/day.ts`); a scene's from who meets, what and when (`wild/scout.ts`); a shower's from its land (`weatherOf`).
- **The animals have a clock of their own** (`clock`): it begins anew in each land, on the half hour next to the one at which we come into it, and goes at one of a few paces. So a road that becomes longer somewhere is nothing to the lands after it. All told is given back by our hours (`ours` in `wild/plan.ts`): the page knows nothing of it.
- **A land's border** hangs on the land alone, not on where along the road one asks (`landsOf`), and the squares of the range lie where they lie (each 1,000 m: a multiple of the square).
- **The scout** counts how often one has had a thing within 8 km, not over the day.

How much stays, of the scenes more than 3 km after the change (three days, `sums/upset.ts`; before: 0 to 7%): 200 m of land barred 99%, road 10 m longer 88%, 100 m longer 77%, 400 m longer 49%. A day is no poorer for it (eleven days, before / after): scenes 108 / 109, for which one stops 7.8 / 8.8, great 5.2 / 5.7, middle 21.5 / 22.6, small 81.5 / 81.0, kinds 30.5 / 31.1, hunts seen 4.4 / 4.4, longest stretch without 1.28 / 1.39 km.

Whoever adds chances: call `own(...)` with what they hang on before the first `r()`, and let nothing count over the whole day. Then `sums/upset.ts`, `wild/check.ts`, `sums/planned.ts`.
