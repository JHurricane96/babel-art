# The tester's looks

Questions put to the painted page through `walk.mjs ask`, here or on the render desk. Findings are in [`../FINDINGS.md`](../FINDINGS.md).

```sh
node tools/strata-lab/painted/tester/run.mjs sweep '{"at":[14.5],"pace":6}' --w=960 --h=540 "--with=&further=1" --out=PATH            # here, in software: one place, a second or less
node tools/strata-lab/painted/tester/run.mjs sweep '{"at":[1.7,5,10.2]}' --pack=JOB.txt --w=960 --h=540 "--with=&further=1" --out=x   # a job for the render desk
```

| | |
| --- | --- |
| `live.mjs` | **first of all:** the page as the owner has it, in its own loop, only watched: what comes, goes or changes at once, as strips of frames to look at. Real time on the render desk; `--slow` here. With `["high",60,-0.35]` before the walk: from high up, only what lies on the ground |
| `governor.js` | standing still, only the page's steps in how far off trees change their versions: do they show? |
| `sweep.js` | walks on at places, with the camera held still a few frames at a time; what changes at once (`spikes`), what has changed most within one stand of the camera (`slow`), and small pictures of the way (`stills`) |
| `herds.js` | each herd round a place from several distances: how much is seen of its bodies and of its reflections, and a picture (`"wet":true`: only those that stand in water; `"far":[0]`: from the way; `"lie":true`: how the land lies between) |
| `feet.js` | one animal of a herd from near by, its sharp shadow drawn as it is, without bias, and finer: where a gap between feet and shadow comes from |
| `arriving.js` | herds that have just come, at a quarter, a half, three quarters of their coming, large: solid or hollow, and whether they come in view |
| `turn.js` | the view turned quickly: what comes into it late |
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
- The desk's tab is often out of view, and the page's own loop rests then: `live.mjs` twice came back with few pictures or none. It now goes on, and says how many frames were out of view.
- From high up, `live.mjs` first took all it saw for flat ground: a rock wall sliding past counted as 18% of the ground changing, and ground coming out from behind a crown as 9%. Both were reported as pops from small pictures, and withdrawn. It now follows points of the land itself, lays the picture before over the one after, and plants a shadow of its own to show that it would see one. Look at both pictures in full size before a word is said.
