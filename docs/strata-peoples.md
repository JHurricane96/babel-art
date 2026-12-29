# Peoples: ways to simulate civilizations

For a talk with the owner (2026-12-29). Nothing of it is built or decided. The roadmap's words: "cultures with their own
styles, towns, roads and mines built and lost over centuries, ruins with names and reasons".

## What has to be true of any way

- **Only what is seen counts.** It is a picture on a wall without words. A history shows as houses, fields, roads, bridges,
  clothes, traffic and ruins, or not at all.
- **A walk sees little of the world:** some 45 km of road through a map of 100 by 100 km, a kilometre or two to either side.
- **The world is new every day**, made beforehand from the date. What is reckoned then costs the phone and the mini PC nothing;
  what is reckoned while one walks costs them both.
- **The countries stay who they are**: sparse, distinct, never cluttered. No faces, nothing cutesy, the three only watch.
- **What we have:** the world knows its rivers, rain, warmth, soil and rock, all that settlers ask for. Some 110 to 140 things
  stand by a day's road, chosen by country and set by rule; people stand at work, strangers and caravans pass. They come
  from nowhere and go nowhere.

## Five ways

| | What it is | For | Against | Runs |
|---|---|---|---|---|
| **1. Placed by rule** | Each country gets a people with a style. Villages, fields and roads are set where land and water suit. No time passes. Azgaar's map generator does its economy so: "a snapshot of one typical day, not a running simulation" [1]; Emilien and others grow villages and their roads together from the lie of the land [2] | Quick, safe, always looks as meant | No reasons. Ruins are props, roads lead nowhere, and after some days one has seen it | beforehand |
| **2. History first** | Before the day, some 800 years pass on the map. Who acts is the settlement, not the person: it grows, founds others, trades, tires its soil, is raided, is left. MayaSim did this for the Maya, settlements as agents on a grid, 650 steps of about two years [3]; Dwarf Fortress does it with every person in it [4] | Things have causes and agree with each other: a town where roads cross, a ruin where the mine ran out, a border one can see in the roofs | Most of it happens where nobody walks. It needs taming, or a day is empty, or crammed. Dwarf Fortress slows down steeply with more years and more sites [4], so: settlements only, no persons | beforehand |
| **3. History told backwards** | First choose what the walk shall meet (a broken bridge, a hill city, a field of standing stones), then make up a past that explains it. Caves of Qud does this: events first, reasons "ex post facto" [5] | Every day has its great moments; cheap | Holds only where one looks. It surprises nobody who has seen the list | beforehand |
| **4. Lives, live** | Everybody near has a day: to the field, to market, home at dusk, lamps lit; travellers really go from one place to another. S.T.A.L.K.E.R. keeps those far off in a simpler, "offline" life [6] | It is what one sees most, from minute to minute | Costs pictures a second, on the phone first. Much that can look silly: people walking through each other on a bridge took us two days. No past | while one walks |
| **5. One world that goes on** | The same land for a week or longer, some twenty years further each day | One comes back to see what became of the village. WorldBox and Ian Cheng's "live simulations" live on that [7][8] | No new world every morning, which is what we have now. Needs way 2 first | beforehand |

Left out: people driven by a language model. It costs money for every hour the wall is on, needs the network, and nobody hears them talk.

## A sketch, to see the difference

Ways 1 and 2 on the land of 29 December, thrown together for this talk (not in the repository, not tuned):

- By rule the villages lie evenly over all good land. After 800 years there are four peoples with borders, thick roads
  where the trade is, 308 places that stand and 81 in ruins: 60 by plague, 12 by tired soil, 6 by war, the others by drought
  or because all went to town.
- **But the day's walk passes only 5 of the 308 places and 2 of the 81 ruins** (within 1.5 km), all of one people. By rule it is 2.
  So a history alone does not make a good day. The walk has to go where the history is, or the history has to be picked.
- 800 years took half a minute to a minute and a half, untuned, with three histories at once. That is time beforehand, not on the phone.
- It ran on the world's bare land. In the page the countries along the road reshape it, and a history has to know that.

Others found the same: James Ryan's thesis on simulated worlds is about "story sifting", finding the few good stories in the
heap that a simulation makes [9]. Ian Cheng set a figure with a story to play against the chaos of his simulations [8].

## What I would do

**History first (2), with a guide that picks from it (3), and some lives near the road (4).**

1. **Peoples by rule.** Three or four peoples to a world, each with its own roofs, walls, colours and clothes. Walls are made of what the
   ground gives (stone, timber, clay, reed); roofs, colours and signs are the people's own. Fields around the villages, roads between them. *One sees it at once, and nothing of it is lost later.*
2. **The history, on a map only.** 800 years as a short film for each day, to judge whether it is worth walking through.
3. **The guide.** Leads the road past what is best in the day's history: a town, a border, a ruin and what became of it. One history, not several to choose from
   (the owner, 2026-12-29, on the animals: no "cheap shortcut that could get expensive"): the peoples are set down with the road in mind.
4. **On the walk:** ruins of different ages, old roads, bridges, mines, terraces gone wild; the hill city, and the towns that wait for this.
5. **Lives near the road:** people who go to work and home by the hour, travellers with somewhere to go.
6. **Later, if wanted:** a world that stays for a week and ages (5).

Each step can be looked at on the trial page by itself, and each can be the last.

**Risks.** *Sameness:* four peoples who differ in colour only; the artist has to give them ways of building. *Clutter:* more houses, less land;
so the share of wild land is set first. *The phone:* it is at 10 pictures a second now; step 5 waits until it is better. *Popping:* more things far off that come up.

## To talk about

1. **A new world every morning, or one that stays for a week and ages twenty years a day?**
2. **How peopled?** Mostly wild, with a village now and then and one town a day; or half and half; or settled land with wild places in it.
3. **How dark may it be?** Only traces (burnt walls, empty farms), or also an army on the march, people who flee?
4. **May words appear anywhere?** A name and a line in the page's bar ("Old mill bridge, left 90 years ago when the river moved"), or never.

## Sources

Read through a web search's extracts, not in full: this machine's network does not reach most of these pages. [1] was read itself.

1. Azgaar, Fantasy Map Generator, wiki: [Economy](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Economy), [Culture types](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Culture-types)
2. Emilien, Bernhardt, Peytavie, Cani, Galin, [Procedural Generation of Villages on Arbitrary Terrains](https://hal.science/hal-00694525/), 2012
3. Heckbert, [MayaSim](https://www.jasss.org/16/4/11.html), 2013. A [re-examination in 2025](https://meetingorganizer.copernicus.org/EGU25/EGU25-21249.html) doubts that it explains the real collapse; for us it only has to look likely
4. Dwarf Fortress wiki, [World generation](https://dwarffortresswiki.org/index.php/World_generation)
5. Grinblat, Bucklew, [Subverting Historical Cause & Effect](https://www.pcgworkshop.com/archive/grinblat2017subverting.pdf), 2017
6. [Inside the AI of S.T.A.L.K.E.R.](https://www.gamedeveloper.com/pc/interview-inside-the-ai-of-i-s-t-a-l-k-e-r-i-)
7. PC Gamer on [WorldBox](https://pcgamer.com/super-worldbox-impressions)
8. Ian Cheng on Emissaries, [Garage](https://garage.vice.com/en_us/article/qvjw45/ian-cheng-video-simulations); [Wikipedia](https://en.wikipedia.org/wiki/Ian_Cheng)
9. James Ryan, [Curating Simulated Storyworlds](https://escholarship.org/content/qt1340j5h2/qt1340j5h2.pdf), 2018
