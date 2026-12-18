# Strata fauna: a proposal

Animals for Vista, designed as a system before any is built. For review: the questions for the
owner are at the end. Part of the [roadmap](strata-roadmap.md).

_Proposed 2026-12-18._

## What was agreed

From the backlog (2026-11): creatures real and fantastic; lives simulated (eating, drinking,
sleeping, migrating and more); predators hunt their prey and the hunt plays out; the party hunts
for food and runs from (or deals with) predators.

## What the owner should see

- **At a glance:** something alive in most views. Birds crossing the sky, a herd on a far plain,
  rings on a river, a hawk turning over a ridge.
- **Watching a few minutes:** animals doing things. A herd drifts to water; deer lift their heads
  as the party passes, then bolt; geese come down on a lake.
- **Over an hour:** rarer moments. A pack stalks a herd and the chase plays out; a migration crosses
  the route; the party brings back a deer; something no one has seen before (a fantastic creature).

## What Vista allows

**Size on the wall.** How tall things stand, in the wall's pixels (art pixels, 980 across):

| | 20 m | 50 m | 100 m | 200 m | 500 m | 1 km |
| --- | --- | --- | --- | --- | --- | --- |
| Small bird, wings spread (0.3 m) | 13 | 5 | 3 | | | |
| Fox (0.4 m) | 17 | 7 | 3 | | | |
| Deer, to the head (1.5 m) | 64 | 25 | 13 | 6 | 3 | |
| Bison (1.9 m) | 81 | 32 | 16 | 8 | 3 | |
| Elephant (3.2 m) | | 54 | 27 | 14 | 5 | 3 |
| Eagle, wings spread (2 m) | | 34 | 17 | 8 | 3 | |

The party itself is usually 10 to 45 px (34 m off in Trail, 120 m or more in Follow). So:

- small animals (hares, foxes, songbirds) only matter right by the camera or the party;
- big grazers carry the middle and far ground: a herd at 500 m is a scatter of moving specks, and
  motion is what makes specks read as animals;
- birds carry the sky, near and far.

**Time.** The journey is about 40 km, eight hours at 1x, at speeds up to 250x, and the watcher can
seek anywhere. So no animal can depend on a simulation run from the start of the day: what is at a
place at a time must be worked out directly from the seed, the place and the time. A seek back to
km 12 must find the same herd in the same meadow.

**A new world every day.** The cast is picked from the day's biomes and placed with the land.

**Speed.** 60 fps on the mini PC (Radeon 780M). Animals are sprites like trees, a few hundred at
most on screen, so drawing them costs little. Thinking for them must stay small and run on the CPU.

**Sprite memory.** Today's sprites are 202 slots, about 64 MB. The party's 48 slots (four walkers,
three facings, four steps) are 4.3 MB and take 0.2 s to make. An animal species at that scale, with
walk, run, graze and rest in three facings, is about 30 slots: about 3 MB, and well under a
second to make. Ten species add about half again to sprite memory, so species are made only for the
biomes on the day's route, and perhaps only as the party nears them.

## How it works: three layers

**1. Populations, made with the land.** Each species has the places it likes: zone, habitat (ridge,
slope, cliff, flat, valley, riverside, wetland, shore), cover, distance to water. When the world is
made, each species is laid out as groups (herds, packs, flocks, pairs) with a home range and a size,
like trees are placed today. Saved with the land.

**2. Each group's day, worked out in advance.** A group's day is a plan through its range: graze
here in the morning, drink at the river at midday, rest under trees in the heat, move to safer ground
for the night. The plan comes from a few needs (food, water, rest, safety), solved once for the day.
Migrants have a long route instead of a range. Where a group is at any moment is read off its plan,
so seeks and every speed agree. This layer is what the far views and high speeds show.

**3. Individuals, near the camera.** Within a few hundred metres of the camera a group becomes its
animals. Each steers by simple rules around the group's planned path: keep with the herd, keep some
space, walk a few steps and graze, look up, follow the mother. They react: to the party (each species
has its distance to flee at), to predators, to one another. Each animal is seeded from its group, so
seeking back finds the same deer. Leaving the camera's reach, the animals fold back into the group.
At high speed the individuals keep calm poses and drift with the group, like a timelapse, instead of
legs blurring.

Flocking for birds can start from the Murmuration artwork's flock (`engine/murmuration.ts`).

## Predators and hunts

A hunt is planned, like everything at layer 2: a predator group's day includes hunting (at dawn and
dusk for most), and where its path meets a prey group's, a hunt happens there, its outcome decided
by the seed (most hunts fail, as in life). Because hunts are known ahead, the director can be there
in time ("meanwhile" in the vision). When the camera is near, the hunt plays out with individuals:
stalk, rush, chase, catch or escape, ending as planned. What is left draws scavengers: vultures
circling a kill are a sign that reads from a long way off.

## The party among them

Today the party walks a fixed route at a fixed pace. Animals give them reasons to change it, in
three steps:

1. **They notice:** stop to watch a herd, point, go around one.
2. **They hunt:** one leaves the path, stalks, shoots, and the party carries meat on.
3. **They are in danger:** a bear or a pack shadows them; they bunch up, back away, or drive it off.

Every stop and detour becomes part of the journey's timeline, worked out in advance like the
animals' plans, so seeks still land in the same place.

## Time of day and seasons

Animals live by the clock: most move at dawn and dusk, predators hunt in low light, herds rest
in the heat. Vista has no time of day: the sun never moves. Fauna can run on a hidden clock, but
it would be far richer with a visible one, and the journey already fits a day: about eight hours at
1x. Seasons matter for migration and young; one option is a season for each world. Both are the
owner's call (questions 1 and 2), and the light is work of its own: sky, shadows and sprites at
dawn, dusk and night.

## The cast

A first cast, by zone; real animals the world's biomes would hold:

| Zone | Grazers | Hunters | Others |
| --- | --- | --- | --- |
| Tundra, ice | Caribou, musk oxen | Wolves, polar bear on the shore | Arctic fox, snowy owl, geese |
| Boreal | Moose, red deer | Wolves, brown bear, lynx | Beaver, ravens, cranes |
| Alpine | Ibex, wild goats | Eagle, snow leopard | Marmots, choughs |
| Temperate | Red and roe deer, wild boar | Wolves, bears | Foxes, hares, crows, herons, swans |
| Mediterranean | Wild goats, deer, boar | Lynx | Vultures, bee-eaters |
| Steppe | Wild horses, saiga, bison | Wolves, hawks | Marmots, cranes |
| Desert | Camels, oryx, gazelles | Jackals | Vultures, ravens |
| Savanna | Zebra, wildebeest, antelope, giraffe, elephant | Lions, hyenas | Vultures, storks |
| Monsoon, rainforest | Elephants, deer, tapir | Tigers | Monkeys, hornbills, parrots |
| Water | | Crocodiles (tropics) | Fish rising, ducks, herons, flamingos on salt lakes, whales off the coast |

Everywhere: small birds in flocks, crows, raptors turning on thermals, geese in a V.

**Fantastic creatures**, grounded (no wizards) and rare, each fed into the same system as if
natural. Some ideas to pick from:

- **Colossi:** grazers tens of metres tall, slow as weather, seen across a plain. One 40 m tall is
  11 px at 3 km, so they could live in the far distance, which is empty now.
- **Great birds:** a raptor with a 15 m span over the high mountains, readable a kilometre off.
- **Drifters:** creatures riding thermals or lighter-than-air on bladders (a link to skystone).
- **Serpents:** a long back breaking the surface of a great lake.
- **Lights:** swarms that glow at dusk (needs a time of day).

## Drawing them

Animals suit the artist's kit: a body blob, leg and neck tubes, a head, posed in 3D and baked to
frames for each facing, as the party's walk is baked to slots today. The art contract would grow a
pose and a facing: `draw(H, seed, variant, pose)`. The same kit could redraw the party, now drawn
plainly by the engine (`sprites.ts`).

Frames: walk and run in four steps, graze (head down, head up), stand, lie; birds in three wing
beats. Tiny far birds and specks might be dots in a shader, as in Murmuration.

## Checks

Animals bring new ways to fail. The checks come before the animals they test:

- **Node tests** for populations and plans: no animals in water or on cliffs they can't climb; no
  group moves faster than it can run; the same place and time always give the same group; hunts
  agree from both sides.
- **A `fauna` check** in the harness: walk the route at 1x, 6x and 30x and report animals that pop
  in or out of view, stand still mid-stride, float or sink, stand inside trees or rocks, or differ
  after a seek from what walking there shows.
- **`walk` and `blinks`** for every animal sprite, as for plants.
- **A fauna lab** (`?lab=fauna`): flat ground, one herd, one predator, the party, with time and
  speed controls. Where behaviour is shown to the owner first, before it goes into the world.

## Milestones

Each ends with the owner's review, in the lab and then in the world.

- **F1 Sky and water.** Flocks, raptors, birds on lakes, fish rising. Everywhere, cheap, and nothing
  to collide with. Proves populations, plans, frames and the fauna check.
- **F2 One herd.** One grazer (deer) with its frames from the kit; grazing, walking, fleeing the
  party. The fauna lab.
- **F3 The cast.** Grazers and small animals for every zone; days with water, rest and safety.
  The time of day, if chosen.
- **F4 Predators.** Hunts, scavengers, and the director going to film them.
- **F5 The party among them.** Watching, going around, hunting, danger.
- **F6 Fantastic creatures.**

## Risks

- **Specks that read as noise.** At 3 to 15 px an animal is a few pixels; the silhouette and the
  motion have to carry it. F1 and F2 test this at real sizes in the lab before anything else.
- **A new source of pops and blinks.** The fauna check exists from F1.
- **The director chasing animals and losing the party.** Animals add to a view's score only up to a
  point; animal shots are cutaways of 10 to 20 s.
- **Planned versus alive.** Plans keep seeks consistent; the near animals add the life. Individuals
  may differ slightly after a seek (no one can tell which deer was where); groups and hunts may not.
- **Scope.** "Lives simulated" can grow forever. Four needs (food, water, rest, safety) to start.
- **Load time and memory.** Species made only for the day's biomes, and only as the party nears.

## Questions for the owner

1. **Time of day:** (a) the journey is one day, dawn to dusk, with a camp at night; (b) the wall
   follows the room's clock; (c) none for now, animals on a hidden clock. I suggest (a): it suits
   the journey's length, gives animals dawn and dusk, and night scenes later.
2. **Seasons:** (a) each world has a season (from the real date, or by chance); (b) none for now;
   migrations are just herds on the move. I suggest (b) for now.
3. **Which animals:** (a) Earth's, by zone (the cast above); (b) invented ones in the world's
   style; (c) mostly Earth's, with a few invented ones in each world. I suggest (c).
4. **Hunts on screen:** (a) the chase and the catch, then feeding, as in a documentary; (b) the
   chase, with the catch out of sight; (c) no kills.
5. **The party:** watchers only, hunters too, or also in danger (hurt, chased, losing things).
6. **Fantastic creatures:** which of the ideas above, or others, and how rare.
7. **Where to start:** F1, the sky and water (I suggest this), or straight to a herd (F2).
