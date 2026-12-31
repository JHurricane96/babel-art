# The tester's looks

Questions put to the painted page through `walk.mjs ask`, here or on the render desk. Findings are in [`../FINDINGS.md`](../FINDINGS.md).

```sh
node tools/strata-lab/painted/tester/run.mjs sweep '{"at":[14.5],"pace":6}' --w=960 --h=540 "--with=&further=1" --out=PATH            # here, in software: one place, a second or less
node tools/strata-lab/painted/tester/run.mjs sweep '{"at":[1.7,5,10.2]}' --pack=JOB.txt --w=960 --h=540 "--with=&further=1" --out=x   # a job for the render desk
```

**To time the page, step with `P.onward(dt)`, not `P.step(dt)`.** The page has the cloaks of the three worked out by a worker, ahead of the picture; `P.step` works them out at once, so that a check sees them where they are, and that takes 4 to 7 ms a picture that nobody pays on the page. (Until 29 December `whole.js`, `census.js`, `steps.js` and `place-time.js` had it in all they told.)

| | |
| --- | --- |
| `sweep.js` | walks on at places, with the camera held still a few frames at a time; what changes at once (`spikes`), what has changed most within one stand of the camera (`slow`), and small pictures of the way (`stills`) |
| `angles.js` | where the camera looks on the walk with everything on: ahead, a little aside, to the side, back; whether the three are ever behind or the walk crawls; each viewpoint, with a picture as it holds (`"rush":15`: 30x for two seconds after 15) |
| `herds.js` | each herd round a place from several distances: how much is seen of its bodies and of its reflections, and a picture (`"wet":true`: only those that stand in water; `"far":[0]`: from the way; `"lie":true`: how the land lies between) |
| `refused.js` | why a scene of the day is not put there: from each place, whatever is planned on the next metres is looked for as the stage does it, and it says how many places were no good, whether land or trees stood before it, and what its rehearsals were worth: `{"at":[1.42],"far":600}` (`"only":"hunt"`). Nothing is drawn |
| `bathed.js` | Do those who bathe, wade or drink stand in water that is really there? At so many seconds after it began, of each: how far from its place, how deep the scene thinks it is, how deep the bed is |
| `caught.js` | the animals' scenes (`../wild/stage.ts`) on a stretch, walked as it is: did each begin, was its best moment in the picture, how far off, how high, how much of the picture is really they (drawn with and without them), for how much of its length; whoever came or went in view; pictures at its best and at `more` seconds: `{"at":[[35.2,6,100]],"more":[4,20]}`; or a jump before each great one of these names, wherever today's plan has them: `{"before":{"names":["hunt","gallop"],"metres":275,"pace":6,"secs":60}}` |
| `placed.js` | does each great scene of the day (all for which the three stop) find a place, begin, and come to its best in the picture? From `from` m before it (640: as one who walks there, 270: as one who jumps there), without drawing, some 20 s a scene; with the stage's own reasons (`Stage.said`): `{"from":[640,270],"names":["hunt"]}`; `"slow":2.2` gives the stage as little time as the laptop does |
| `throws.js` | does anything throw on the walk, in a step or in a picture? Every different error once, with where. `const O = { from: 0, to: 14 };` before it, three stretches a day side by side, small and `--lite` |
| `through.js` | does anybody of a great scene go through somebody who does not belong to it, or through the three? The nearest two came to each other, who, and when; without drawing, some 25 s a scene |
| `walls.js` | does an animal stand in a wall, or go through one? By each place of the day where something is built, twice a second, what is built against where its middle is; who lives there is told apart (a cock belongs under its roof). `{"from":24,"to":26}` in km of the day; without drawing, some 25 s a place |
| `played.js` | the day's plan (`../wild/scout.ts`) against what is seen of it, over long stretches and quickly (no picture but `shots` of best moments; 6 km at 6x in some 8 minutes): of every planned scene, was a place found, was it put on and did it appear before our eyes, did it begin, and at its best how far, how far aside, how many points of 1080 high and what stands between; the reason if it was not seen: `{"at":[[21.8,6,1500]],"shots":4}`, km of the walk, pace, metres |
| `scenes-cost.js` | what the animals' scenes cost the page's own thread: every step of a stretch timed, with them and without (`off`), the middle and the worst, and what went on in the worst ones: `{"at":[[24,6,1800]]}` |
| `long.js` | where the animals' long steps come from: every part of herds, stage and ground timed by name, and whether the browser cleared up its memory while the step went on. A pause of some 30 ms with nothing named in it is that |
| `rests.js` | herds nowhere near the picture rest (nothing of them is worked out or drawn): looking round at once, eight ways, does a picture differ anywhere from one with every herd told? Not a point may |
| `hills.js` | does the hills' shadow jump when land is laid anew: before, after, and after with the sun where it stood for the shadows before; and how far behind the sun they were. Two pictures of a walk that lie more than half a per cent apart at a laying are a jump. On the desk: here a walk drawn at every step takes too long |
| `whole.js` | what a whole picture costs at ten places along the day, walking: for one version against another, by turns |
| `profile.js` | where the time of a picture goes, laptop only: the card's own clock for every part (each kind of shape, each shadow, each brush step), the same clock once round the whole, and the page's own work by part. `{"at":[0.9,4,6.7]}`, at the wall's size `--w=3840 --h=2160`. The parts add up to a fifth more than the whole, for parts cannot overlap: scale them. `flame.py` draws it (the page's own work split further by `walk.mjs ask --profile`) |
| `apart.js` | one scene taken apart: `{"km":11,"do":"layers"}`, `"stages"` or `"wire"`, `--w=1600 --h=900`, here in software some four minutes each |
| `without.js` | what a picture would cost without this or that, or with it less often: in blocks by turns, by the card's clock. **Ask it before you promise a saving:** on 30 December the parts said 0.4 ms each for the wind map and the choosing of the grass, and leaving out every other one saved nothing |
| `census.js` | when `whole.js` says a version is dearer: what is drawn for one picture, by kind and into which picture, and with `each` what every one of them costs, waited for one by one |
| `after.js` | the seconds after one comes somewhere, 30 pictures at a time: a whole picture, the page's own part, what is drawn on the side, what is still being laid. The same place in the same version goes from 39 to 27 ms on the laptop as its card changes its speed: believe `whole.js` for a single place only when the two versions were asked twice, the other way round the second time |
| `versus.mjs` | (makes a page) the same question asked of two versions by turns, each in a frame of its own, for the owner's phone; with `--then=` a trial of the new one after it. Try it in a closed frame (`sandbox="allow-scripts"`) first: so it is shown on claude.ai |
| `posed.js` | `--lite`: do both ways of working out the poses come to the same, for travelers and animals with bones and without? After any change to what bends a body in `beasts.ts`: one way does it in a fragment shader, where `gl_InstanceID` is not known |
| `feet.js` | one animal of a herd from near by, its sharp shadow drawn as it is, without bias, and finer: where a gap between feet and shadow comes from |
| `arriving.js` | herds that have just come, at a quarter, a half, three quarters of their coming, large: solid or hollow, and whether they come in view |
| `turn.js` | the view turned quickly: what comes into it late |
| `sand.js` | do the streams of sand on the wind go on evenly, or do they jump? (over the dunes: those on the ground and what blows off the crests; the sand alone, looking four ways, one thing moving at a time; `"up":45` from above; about 25 s a way) |
| `pair.js` | is something faster than it was: old and new in turn on one page, so that the card's heat is the same for both (`place-time.js` times whole versions, one after the other) |
| `trim.js` | is anything missing now that only what lies inside the picture is drawn (trees, low things, tufts of grass): the same moment drawn so and whole, value for value |
| `spots.js` | a picture from places of the day toward places of the world, as `shores.ts` names them; from 60 m up too |
| `shores.ts` | by arithmetic, no page: where standing water lies higher than the dry land right beside it, along a day's way (30 s a day) |

**What has fooled these looks, so far**

- Held only against the frame right before and after, a flicker of one frame is two changes on end and was missed. `"plant":7` hides trees, low things and animals for one frame: it must be found.
- The page's clock goes on only as it draws. Stepping without drawing (`P.quiet` draws without a picture) leaves whoever comes undrawn for ever.
- Someone on dry sand has no reflection, and rightly: look at the picture before calling a 0% a fault.
- As the head turns, land outside the walker's own view is no longer drawn, and a camera held still sees mountains lose pieces. Only what both views have is compared now.
- With the wind stilled just after a jump, a meadow bent by the wind stands up within a second and looks as if it sprouted. Look again with `"calm":false`.
- With no time going on, the page's camera keeps its height when the eye is set down elsewhere. The first reflection pictures (6c14b36, 3872eb1, and one run at 5b954f5) were taken from wrong heights for that; `herds` now says how high the eye is.
- Who comes takes some seconds to fade in: 18 flamingos "not there" after 3.5 s were there after 5.
- `P.watch` itself changes things (which trees are chosen; in the seamless branch also where the sharp shadows lie): the first frame after it differed, and trees seemed to flicker every fifth frame. The first picture of each stand is now drawn after the switch.
- `go` puts the walker where a jump does: at 10.6 km some 175 m from where an unbroken walk passes.
