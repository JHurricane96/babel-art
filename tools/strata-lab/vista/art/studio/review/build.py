# Builds the owner's review page (index.html) from the round's data. Run: python3 build.py
import json, os
from PIL import Image

# The pictures (img/close-KIND.png, img/small-KIND.png) are rendered into OUT by the studio tools
# (bough.ts and lineup.ts); this script and template.html live in the repo, the output does not.
R = os.environ.get("REVIEW_OUT", os.path.dirname(os.path.abspath(__file__))) + "/"
HERE = os.path.dirname(os.path.abspath(__file__)) + "/"
ROUND = {"n": 7, "date": "17 Dec 2026", "note": "Round 7: fifteen new cards, at the top. Ten bush species to take the place of the one generic bush, each on the grass colour of the country it grows in, and rocks in five kinds of stone. None of them is in the world yet. Each went past two blind reviewers; their scores and faults are on the cards with my recommendation, and I stopped redrawing after three rounds so that you see them before I go further. A \u201cGood, make it live\u201d from you starts the world checks for that kind (the walk, the lookbook and the defect tester), and it goes live after those. The round 6 cards you have not ruled on are still open below, unchanged."}

# kind: (display name, family, [score, score], took it for, [defects], works)
K = {
 "oak": ("Oak", "Broadleaves", [7.5, 7.5], "an oak-like broadleaf (80%, 82%)",
  ["Limbs are straight sticks of one width leaving the trunk like umbrella spokes; they stop dead at the crown's edge.",
   "The crown is built of level bands, so it reads as stacked strips more than rounded clumps.",
   "On the third, a lower-right lobe hangs off like a separate shelf; single pixels drip under every crown."],
  "Real volume: a consistent light and deep shade, with the limbs showing."),
 "beech": ("Beech", "Broadleaves", [7.0, 6.0], "a big layered broadleaf, beech or oak (45%, 70%)",
  ["Side limbs are flat, dark, dead-straight level bars, like rods pushed through the trunk.",
   "The trunk is smooth grey with a pale stripe and no bark: a concrete post. It is thin for what it carries.",
   "The crown breaks into level shelves; the lowest left one on the first looks detached."],
  "A full, generous crown with lit tops and dark undersides."),
 "maple": ("Maple", "Broadleaves", [5.0, 4.5], "a generic dense broadleaf, elm or hornbeam (70%, 60%). Nobody said maple.",
  ["Crown outlines are boxy and stair-stepped; the fourth is nearly a rectangle, the third a slab.",
   "Inside, the crown is blotches of four greens with no clumps and no gaps for branches.",
   "The trunk is short and thin and vanishes into the crown: top-heavy."],
  "A consistent light from the upper left; tidy root flare."),
 "birch": ("Birch", "Broadleaves", [4.5, 3.5], "a birch (85%, 75%)",
  ["Large flat one-colour slabs with hard square edges hang in the crown, as if unfinished (third and fourth).",
   "The trunk is a ruler-straight thin white line ending in an abrupt black wedge.",
   "The crown sits on it like a separate lump."],
  "White bark with dark marks says birch at once.",
  "Redrawn after the reviewers saw it: the flat slabs were hanging leaves all in one tone, and that is fixed in the pictures above. Not scored again yet."),
 "poplar": ("Poplar", "Broadleaves", [6.0, 6.5], "a Lombardy poplar (60%, 75%)",
  ["The root flare is a wide, hard wedge, too broad and too red for so slim a tree: a cone stand.",
   "Large flat blotches of three or four greens with little leaf texture; the dark mass low on the right of the third looks like a stain.",
   "A stray spur on the fourth's right edge."],
  "A tall flame of a silhouette with a believable lean and a clear light from the upper left."),
 "willow": ("Willow", "Broadleaves", [6.5, 6.0], "a weeping willow (75%, 85%); also a mop",
  ["The top of the crown is lumpy level shelves, like an ordinary broadleaf, and fights the hanging strands below it.",
   "The hem is evenly toothed single-pixel streaks that can read as drips.",
   "The third has a sky hole in the middle with a bare branch across it."],
  "The streaked curtain and the yellow-to-green run sell the weeping habit.",
  "Open in the world, with your approved drawing untouched: about 70 px tall against a hazed meadow, this willow reads as a pale veil with no edge (the defect tester and the engine session both flagged it). I tried deepening every third strand. The engine session measured that in the world and it barely moved: mean brightness 128 to 126, beside a meadow at 135, with the same spread. I withdrew it then. You asked to see the two side by side, so it is below as a proposal, switched off in the world. A real fix would darken the crown as a whole, which would change it close up as well. Say in your note here if you want me to try; it would come back to this card as a proposal, not go live."),
 "olive": ("Olive", "Broadleaves", [7.5, 7.5], "an old olive or gnarled juniper (50%, 70%)",
  ["Upper branches are straight bare rods of even width that do not match the twisting trunk.",
   "The trunk is shaded in smooth lengthwise bands with no bark: plasticine.",
   "Leaves are a pale speckle with ragged single-pixel stragglers under the clumps."],
  "Twisting trunks with volume and wide root bases; real variety. Top of its batch for both reviewers, both rounds."),
 "acacia": ("Acacia", "Broadleaves", [8.0, 8.0], "an umbrella acacia (90%, 92%)",
  ["Main limbs are ruler-straight diagonals of one width, with no taper or kink: struts holding up a roof.",
   "The roof is long level slabs with blunt ends and an even fine speckle; its underside is a nearly straight dark line."],
  "The most readable and elegant silhouette of its batch, for both reviewers."),
 "pine": ("Pine", "Conifers", [6.5, 6.5], "a Scots or Japanese pine (75%, 75%)",
  ["The pads of needles are very dark and muddy inside, with only a thin lighter top edge.",
   "Trunks are one smooth taper with speckle for bark; the side limbs curve up like identical coat hooks.",
   "The same small bell-shaped foot on every trunk."],
  "The leaning trunk and stepped pads make a strong, believable pine."),
 "stone-pine": ("Stone pine", "Conifers", [5.5, 5.5], "an umbrella pine or acacia (45%, 65%)",
  ["The four are one tree drawn four times: same straight trunk, same three-way fork, same crown.",
   "The crown is one dark, flat mass of level streaks with weak highlights and no depth between clumps."],
  "Warm red-brown trunk against the green; a clear silhouette."),
 "spruce": ("Spruce", "Conifers", [5.5, 5.0], "a dark spruce or fir (85%, 90%)",
  ["Almost no light direction: thin pale dashes scattered evenly over a flat dark mass.",
   "The bottom edge is a row of square hanging teeth; the third sweeps out into a wide skirt.",
   "The trunk is a narrow flat-cut reddish stub, too thin for the mass above."],
  "The classic cone, each one a different width."),
 "fir": ("Fir", "Conifers", [5.0, 6.0], "a dark fir or spruce (80%, 78%); also clipped topiary",
  ["Tiers are rounded lumps with deep waists between them: stacked cushions (the second most).",
   "Grey-green on darker grey-green; the lower half is muddy.",
   "A sky-coloured notch bitten out of the third's right side. Trunks are flat-cut stubs."],
  "A soft light on each tier gives more volume than the other dark conifers."),
 "larch": ("Larch", "Conifers", [7.0, 7.0], "a light conifer with drooping tiers: spruce, hemlock or larch (85%, 88%)",
  ["On the fourth the trunk shows through the crown as disconnected near-black dashes; a dark notch on the first and third reads as a hole.",
   "The top third is a thin ragged scribble with no mass.",
   "The trunk is a short flat-cut peg with no flare."],
  "Drooping tiers with shaded undersides and feathered tips: real layered depth."),
 "cypress": ("Cypress", "Conifers", [6.0, 5.5], "an Italian cypress (85%, 90%)",
  ["The surface is even salt-and-pepper noise with no sprays or clumps; the edge is evenly fuzzy: a bottle brush.",
   "The trunk is a pale pinkish stub with a hard join to the leaves, cut off flat.",
   "The four are almost interchangeable."],
  "The slim silhouette reads at once, with a darker right side."),
 "juniper": ("Juniper", "Conifers", [4.0, 4.0], "a forked cypress or juniper clump (50%, 50%); also a saguaro cactus",
  ["Side plumes look pasted on: one hangs off a thin twig as if floating (first), one is a paler green than its column (third).",
   "A murky near-black speckle with no light side and no clumps; the fourth is one dark blob.",
   "The pale V of stems is too thin and too pale for what it carries. The silhouette is unlike any definite tree."],
  "The asymmetry gives the most variety between individuals of any set."),
 "palm": ("Palm", "Odd kinds", [7.0, 7.0], "a coconut palm (90%, 92%)",
  ["Fronds are one flat fan with a parting dead centre; none hang or come toward the viewer, and there is no crown heart.",
   "The trunk is one width top to bottom, in a regular checker of light and dark, cut flat at the ground.",
   "The first and second, and the first and fourth, are near copies."],
  "Curved slim trunk and serrated fronds read at once."),
 "fan-palm": ("Fan palm", "Odd kinds", [4.0, 4.0], "a fan palm (45%, 45%); also papaya, ginkgo leaves, scallop shells",
  ["Every leaf is the same flat fan stamp with a saw-tooth edge, few in number, floating on stick stalks: no crown mass.",
   "The stalks are thin straight twigs poking out of the trunk top like a bird's nest.",
   "The trunk is a straight column cut flat at the ground: a telephone pole. Trunk and leaves look like different plants."],
  "Bark texture on the trunk; a clear light-to-dark on the leaves."),
 "tree-fern": ("Tree fern", "Odd kinds", [6.0, 6.5], "a date or Canary palm (75%, 88%). Nobody said tree fern.",
  ["The dead fronds under the head are a few hard near-black spikes: spider legs, claws.",
   "The head is nearly the same stiff flat rosette on all four, with nothing hanging or coming forward.",
   "The trunk is cut off flat at the ground."],
  "Clean bold fronds with crisp pale ribs and a chunky textured trunk."),
 "banana": ("Banana", "Odd kinds", [6.0, 6.5], "a banana plant (85%, 80%)",
  ["The stem is a plain green tapered post with no sheathing and no base: a cucumber, a painted pole.",
   "All the leaves spring from one point with almost no overlap, so the head is flat, like a hand of feathers.",
   "The second and fourth are near copies."],
  "Pale midribs and the light and dark sides of each leaf read at a glance."),
 "baobab": ("Baobab", "Odd kinds", [5.0, 4.5], "a baobab (80%, 80%); also a hand holding broccoli",
  ["The trunk is a smooth cone in two flat planes with hairline cracks: moulded clay or carved stone. It is cut straight across at the ground.",
   "Limbs are fat sausage stubs in a pinkish flesh tone sprouting abruptly from the shoulder: fingers.",
   "Leaf clumps are squarish blocks perched on them, in a bright green that does not sit with the dusty trunk."],
  "A bold, unusual silhouette, recognisable at a glance."),
 "joshua-tree": ("Joshua tree", "Odd kinds", [6.0, 5.5], "a Joshua tree or dragon tree (55%, 50%)",
  ["Tufts are small fuzzy balls with no leaf structure, too small for the heavy limbs: pom-poms.",
   "The first, second and fourth share one symmetric Y skeleton: a slingshot."],
  "Blocky plated bark on the trunk is well shaded."),
 "snag": ("Snag", "Odd kinds", [5.5, 5.0], "a dead tree (85%, 80%); also antlers, a tusk",
  ["Limbs are short pegs stuck on at right angles with no swelling or shade where they join, ending in scratchy one-pixel twigs.",
   "All four are the same leaning tapered pole with the same snapped tip.",
   "The grey-tan is close in value to the sky, so the silhouette is weak."],
  "Vertical grain and a broken tip sell weathered dead wood; a decent root flare."),
 "shrub": ("Shrub", "Shrubs", [6.5, 5.0], "a wide dome-shaped multi-stemmed shrub (50%, 55%)",
  ["Stems are dead-straight one-pixel dark lines fanning from one point like spokes or a whisk.",
   "Leaves are long arcing bands stacked in a dome: caterpillars. The four domes are nearly the same.",
   "The outer arcs reach the ground far from the base with nothing holding them up."],
  "The light rolls from upper left to lower right and gives the dome real volume."),
 "shrub2": ("Shrub, taller", "Shrubs", [6.0, 5.5], "a tiered multi-stemmed shrub or small tree (50%, 55%); also a potted bonsai",
  ["The short dark wedge of a stump looks like a flowerpot.",
   "Stems are straight one-pixel lines, many of them parallel like bars, with no taper or forking.",
   "The lowest tiers sweep to the ground well outside the base."],
  "Separate tiers with sky between them: airy and readable."),
}
# Round 3: the 11 trees redrawn after round 2, and the kinds that are new this round.
ROCKNOTE = "Repainted after the reviewers saw it, on a new rock painter: worn edges that the light turns over, rough faces in two or three tones, no ruled seams, cracks each their own. The score and faults here are for the older faceted drawing; the pictures above are the new one, not scored yet."
MOUND = "Redrawn after the reviewers saw it: sprays follow the dome instead of lying level, and the lower edge ends raggedly at the ground."
K.update({
 "acacia": ("Acacia", "Broadleaves", [8.5, 8.5], "an umbrella acacia (95%, 95%)",
  ["The leaf texture is one fine even speckle in level bands, a finer grain than the trunk: moss, a hedge top.",
   "The same S-kink in the trunk and the same split root base on all four.",
   "A few thin dead-straight twigs stand under the roof like props (first, third)."],
  "The flat layered roof on a fan of forking limbs. Top of its set for both reviewers, as in both rounds before."),
 "maple": ("Maple", "Broadleaves", [7.5, 7.0], "a broadleaf of the oak or maple kind (85%, 85%)",
  ["On the first, the dark lower-right mass hangs clear of the trunk on two thin sticks: a separate bush.",
   "Limbs are straight sticks of one width; the second has a long bare one ending in a small clump.",
   "Leaf clusters at the rim are big squarish chunks (second, third)."],
  "Real volume: a light side, dark undersides, sky gaps; trunks with a flare and a lit edge; four different trees."),
 "spruce": ("Spruce", "Conifers", [8.0, 7.0], "a spruce or fir (95%, 90%)",
  ["On the third, a hole in mid-crown shows a red-brown dot of trunk: a wound.",
   "The top tuft sits detached on a bare neck (first, second).",
   "The foot is a saturated red-brown wedge, warmer than the muted crown."],
  "Drooping tiers with lit tops and shaded undersides: the most painterly foliage of its set."),
 "birch": ("Birch", "Broadleaves", [6.0, 6.0], "a birch (85%, 85%)",
  ["The foot turns into a black and grey cone: a rock, a boot.",
   "Leaves are a near-uniform lime in two close tones; the hanging strands are one-pixel strips in rows, like a comb.",
   "White branch stubs show as bright dashes floating in the leaves (second, third)."],
  "White bark with dark marks reads as birch at once; the airy tiers let the sky through."),
 "cypress": ("Cypress", "Conifers", [7.0, 5.0], "an Italian cypress (90%, 85%)",
  ["The trunk is a plain straight brown peg that meets the leaves at a hard level cut.",
   "One reviewer: the inside is salt-and-pepper noise with near-black pits. The other: the light runs top to bottom only, so the column is flat.",
   "The four are nearly the same spindle."],
  "The ragged spindle with a leaning tip reads as cypress at once."),
 "tree-fern": ("Tree fern", "Odd kinds", [6.5, 6.5], "a date palm or cycad (85%, 90%). Nobody said tree fern, in any round.",
  ["Fronds are clean flat shapes with a pale rib and a saw edge: vector art beside the dabbed trees.",
   "The four are near copies of one symmetric fan.",
   "The trunk's slanting bands are hard stripes, like rope; the dead fronds are a few brown fingers."],
  "Overlapping arcs, light above and dark below, give the head depth. The roots ground it."),
 "baobab": ("Baobab", "Odd kinds", [5.5, 5.0], "a baobab (85%, 85%); also a bottle or a thumb with broccoli on top",
  ["The bark is large rectangles in three tans: patchwork, masonry.",
   "The trunk top is a smooth dome with the limbs stuck on behind it like handles (third, fourth).",
   "Cut off square at the ground, with no flare."],
  "The proportions, a huge trunk under a small flat crown, are unmistakable."),
 "juniper": ("Juniper", "Conifers", [6.5, 3.5], "a cypress, juniper or poplar (80%, 45%); also a mitten",
  ["The first splits into a tall lobe and a short one: two trees, a mitten.",
   "Shade is blue-grey patches scattered without following any form: camouflage.",
   "The trunk is a thick chopped stump, at an angle on the first and second."],
  "Uneven, many-spired tops give more variety than the other columns. The reviewers were three points apart."),
 "poplar": ("Poplar", "Broadleaves", [6.0, 4.0], "a Lombardy poplar (75%, 75%); also a green flame",
  ["The crown is large flat patches of three or four greens with hard edges and no leaf texture.",
   "The trunk is a short, saturated red-brown stump, too wide: a separate thing underneath.",
   "On the third the leaves end on a hard slanting cut above the trunk."],
  "The upswept flame with a bent tip reads as a poplar."),
 "joshua-tree": ("Joshua tree", "Odd kinds", [4.5, 5.5], "a Joshua tree or dragon tree (60%, 55%); also a slingshot with pom-poms",
  ["Every tuft is the same round starburst with a dark centre: pom-poms.",
   "The second is a bare Y with a ball on each tip: a slingshot.",
   "The bark is offset blocks, like brickwork, at one scale on trunk and limbs."],
  "Thick forking limbs with weight and a lit side."),
 "fan-palm": ("Fan palm", "Odd kinds", [5.0, 4.5], "a fan palm (80%, 80%); also paper fans or scallop shells on a pole",
  ["Each fan is a flat wedge with a mechanical scalloped rim and no fold or droop: a paper cut-out.",
   "On the third, three fans stand out on thin straight sticks like lollipops.",
   "The trunk's lattice is drawn like quilting; it meets the ground as a straight cut."],
  "The dead leaf stalks under the head are a correct, specific detail."),

 "sage": ("Sagebrush", "Low plants", [8.0, 7.5], "a flat-crowned, many-stemmed shrub or small tree: acacia, sagebrush (85%, 75%)",
  ["A tiny fan of stems under a crown that hangs nearly to the ground: a mushroom, a parasol.",
   "Every tier has the same thickness, the same pale top and teal underside: mechanical.",
   "The three are near copies; low at the sides the crown's edge breaks into loose pixels."],
  "Layered light and shade in two restrained hues. Top of its set for both reviewers."),
 "rosette": ("Rosette (agave, yucca)", "Low plants", [7.5, 7.5], "an agave or yucca, the third in flower (92%, 90%)",
  ["The flower head is a lumpy cream blob with dark specks, not bells; its stalk has no taper.",
   "A dark cleft at the centre of the first two: two mirrored halves.",
   "The lowest leaves lie dead flat along the ground."],
  "Each blade has a light face and a dark face: real volume and an unmistakable outline."),
 "fern": ("Fern (two kinds)", "Low plants", [7.0, 7.0], "ferns (95%, 95%)",
  ["Where fronds overlap at the centre, the one-pixel teeth turn to a dithered mush.",
   "Leaflets are even ticks of one length: mechanical, a centipede.",
   "The lowest dark fronds lie flat along the ground like combs."],
  "Arching fronds, lit above and dark below: clearly a fern and not a tuft."),
 "heather": ("Heather", "Low plants", [5.0, 5.5], "a purple mound: heather, purple sage (55%, 60%); also rock ledges, a pile of wool",
  ["Stacked level scalloped bands with dark undercuts: strata, thatch.",
   "Cut flat along the ground with a dark band.",
   "One purple and one texture over the whole form, with no stems: nothing to look at first."],
  "Lit tops and shaded undersides give the mound real volume.", MOUND),
 "moss": ("Moss", "Low plants", [4.5, 6.0], "a green shrub mound (70%, 90%); also a mossy boulder. Nobody said moss.",
  ["Two stepped lobes with a notch between: two bushes overlapped.",
   "A ruled-flat bottom, and a near-vertical clipped right edge on the second.",
   "One leaf texture in level bands, with no stems or gaps."],
  "A harmonious green and a soft rounded mass.", MOUND),
 "cushion": ("Cushion plant", "Low plants", [5.0, 5.5], "a flowering shrub: azalea, wild rose (75%, 75%); also a mossy boulder",
  ["Flowers were one- and two-pixel specks scattered at random: confetti.",
   "A flat bottom on the ground line and a near-vertical right edge.",
   "Level banded layers with no stems or gaps: a hedge loaf."],
  "A top-lit green that makes the dome round.",
  "Redrawn after the reviewers saw it: flowers in drifts on the lit side, sprays that follow the dome, a ragged lower edge."),
 "grass": ("Grass (three kinds)", "Grasses and flowers", [5.5, 6.0], "grass tufts, two green and one dry (95%, 95%)",
  ["The right half of each tuft was a flat dark silhouette behind a pale left half.",
   "The dry tuft's dark half was a grey-olive that belonged to neither.",
   "Long outer blades are one-pixel wires that all hook the same way."],
  "Loose, uneven clumps that do not look stamped.",
  "Redrawn after the reviewers saw it: a blade leaning from the light darkens only toward its root, so the flat dark half is gone. That fault was named on every tuft in the set."),
 "tallgrass": ("Tall grass", "Grasses and flowers", [6.5, 5.5], "pampas or plume grass (85%, 85%)",
  ["Plume stalks were pale bars from plume to ground in front of the clump: pasted on.",
   "The right half of each clump was a solid dark block.",
   "Blade tips hung below the ground line."],
  "Arching, hooked blades and a feathered, one-sided plume.",
  "Redrawn after the reviewers saw it: stalks rise from inside the clump, the dark half is gone, nothing hangs below the ground."),
 "sedge": ("Sedge", "Grasses and flowers", [5.5, 5.5], "a rush or sedge with seed heads (70%, 70%); also grass with chocolate chips",
  ["Seed heads were flat brown squares, all one size.",
   "Several floated off the blade tips.",
   "A solid near-black wedge at the centre of the foot."],
  "A fan of fine arching blades of varied length: the best blade work of the small tufts.",
  "Redrawn after the reviewers saw it: seed heads are ovals that sit on their stems."),
 "reed": ("Reed", "Grasses and flowers", [5.5, 5.0], "a cattail and a plumed reed (88%, 90%); also corn dogs",
  ["The two drawings looked like two species: cattails, and a cream plume like a wad of cotton.",
   "Cattail heads are flat brown bars bunched at one height.",
   "Blades are a dense wedge of parallel lines with no depth."],
  "The cattail outline is known at once; the upright habit differs from the arching grasses.",
  "Changed after the reviewers saw it: both drawings carry cattails."),
 "spike": ("Flower spike", "Grasses and flowers", [6.0, 4.5], "lavender, salvia or lupin (80%, 80%); also a threaded screw",
  ["Spikes were stacked level bars of alternating width: ribbed, a screw thread.",
   "Stems were thick, dead-straight, near-black posts.",
   "The foot is a generic grass tuft, not this plant's own leaves."],
  "The purple spike identifies the plant at a glance.",
  "Redrawn after the reviewers saw it: florets with slanting gaps instead of bars, and slimmer, lighter stems."),
 "umbel": ("Umbel", "Grasses and flowers", [6.0, 5.0], "an umbel: cow parsley, yarrow (85%, 80%); also parasols",
  ["On the second, three heads stack into one column: a cake stand.",
   "Every head is the same flat lens with a checkerboard underside.",
   "The foot is a generic grass tuft; stems kink on the way up."],
  "The ribs under each head show how it attaches."),
 "daisy": ("Daisy", "Grasses and flowers", [4.5, 3.5], "daisies (75%, 70%); also fried eggs on sticks",
  ["Heads were squarish white blobs with a square centre and no petals, all one stamp.",
   "Stems are long thin lines that cross in a tangle.",
   "The foot was half pale and half flat dark."],
  "White and yellow on green will be seen when small.",
  "Redrawn after the reviewers saw it: eight rays a head with notches between, some heads tipped back, and no dark half."),
 "cup": ("Cup flower", "Grasses and flowers", [4.0, 3.0], "poppies or tulips (70%, 60%); also buckets or flowerpots on wires",
  ["Heads were boxy with a dark bar near the top: a bucket's rim, a slot.",
   "Stems are long, thin and kinked, with no leaves.",
   "The foot was the same split tuft."],
  "The orange-red is the strongest accent of the set.",
  "Redrawn after the reviewers saw it: a round bowl with two lobes at the top and a small dark heart, and no bar. Lowest of the round as the reviewers saw it."),
 "saguaro": ("Saguaro", "Cacti", [5.5, 5.5], "a saguaro (90%, 95%); also bent pipes, a balloon animal",
  ["Ribs ran as rings round the arm tips, which ended in a spiral knob: a snail.",
   "Arms left the trunk at one height through a thin pale neck, as if tied on.",
   "Trunks wobbled in width, rubbery; the cork foot is abrupt."],
  "Known at once; the flower crown is the right size.",
  "Redrawn after the reviewers saw it: ribs run over each tip and meet there, arms leave at different heights through fuller necks, and the column is steadier. This is the third saguaro: you called the first green tubes."),
 "barrel": ("Barrel cactus", "Cacti", [7.5, 7.0], "a barrel cactus (92%, 92%); also a pincushion, a melon",
  ["Spine marks are evenly spaced dashes in rows: stitching, beads.",
   "A pale smear floated over the crown of the first; the two are one egg in two colours.",
   "It tapered to a point at the ground, like an egg balancing."],
  "The ribs wrap the globe and the light turns round it: the best form of its set.",
  "Changed after the reviewers saw it: it sits sunk in the ground at nearly its full width, and the pale smear is gone."),
 "pricklypear": ("Prickly pear", "Cacti", [4.5, 6.5], "a prickly pear (80%, 95%); also green balloons",
  ["Pads merged into one lump, with no shade line where they overlap.",
   "Spines were single white pixels scattered like snow, some outside the outline.",
   "A chain of pads hung out level with nothing under it; one flat red fruit alone."],
  "The second, upright with flowers on its rims, reads cleanly.",
  "Redrawn after the reviewers saw it: each pad shades the one behind and has a dark far rim; fewer, quieter spine dots; no level chains; fruit in twos and threes."),
 "outcrop": ("Outcrop", "Rocks", [6.5, 7.0], "leaning rock spires, an outcrop (90%, 92%)",
  ["Near-black wedges between the blocks read as slits cut out of the sprite.",
   "A thin pale line along every edge: a sticker outline.",
   "The pebbles at the foot are afterthoughts."],
  "Overlapping blocks of stepped height, all leaning one way: real depth.", ROCKNOTE),
 "rubble": ("Rubble", "Rocks", [7.0, 6.5], "a pile of boulders (92%, 90%)",
  ["All four are one arrangement reshuffled: a tall block right of centre, low ones to its left.",
   "The same squiggle of a crack on every one.",
   "Sliced flat at the ground; the small stones in front are smudges."],
  "Overlap and dark gaps between the stones give depth.", ROCKNOTE),
 "stone": ("Stone", "Rocks", [5.0, 5.0], "single boulders (88%, 88%); also a loaf, a molar",
  ["A near-black block with a hard edge on the second of the lower row: a doorway.",
   "Straight pale seams and flat faces: a low-poly mesh.",
   "The same pock and the same crack repeated."],
  "Mottled weathering softens the faces on two of them.", ROCKNOTE),
 "boulder": ("Boulder", "Rocks", [5.0, 4.5], "domed boulders (85%, 88%); also tents, an armchair",
  ["Near-black shade faces are flat cut-outs: a hole, a door.",
   "The small stones beside them are one outlined trapezoid, stuck on.",
   "Crisp flat faces under soft mottling: two styles that do not merge."],
  "Varied outlines with believable weight.", ROCKNOTE),
 "slab": ("Slab", "Rocks", [4.0, 4.0], "flat-topped rock slabs (80%, 80%); also a tarp, a slab of fudge",
  ["Ruler-straight seams and sloped sides: trapezoids, a folded box.",
   "The big face of the second is one flat fill with three dots.",
   "The small attached blocks look pasted on."],
  "A wide low mass under one clear light.", ROCKNOTE),
 "erratic": ("Erratic", "Rocks", [4.5, 3.5], "tall pointed boulders (80%, 80%); also tents, a wedge of cheese",
  ["The middle one is two flat halves under one dead-straight edge: a tent.",
   "A tangle of dark stripes and an outlined panel low on the third.",
   "Detail crowds one face and leaves the next empty."],
  "A strong, simple light on the broad faces.", ROCKNOTE),
})
# The round before: each kind's mean score then, and which kinds were redrawn since.
PREV = {"oak": 7.5, "beech": 6.5, "maple": 4.75, "birch": 4.0, "poplar": 6.25, "willow": 6.25, "olive": 7.5, "acacia": 8.0, "pine": 6.5, "stone-pine": 5.5, "spruce": 5.25, "fir": 5.5, "larch": 7.0, "cypress": 5.75, "juniper": 4.0,
        "palm": 7.0, "fan-palm": 4.0, "tree-fern": 6.25, "banana": 6.25, "baobab": 4.75, "joshua-tree": 5.75, "snag": 5.25, "shrub": 5.75, "shrub2": 5.75}
CHANGED = {"acacia", "poplar", "cypress", "baobab", "fan-palm", "joshua-tree", "tree-fern", "birch", "maple", "spruce", "juniper"}
# Kinds not shown to this round's reviewers: their scores are the round before's.
KEPT = set(PREV) - CHANGED
ORDER = ["oak", "beech", "maple", "birch", "poplar", "willow", "olive", "acacia", "pine", "stone-pine", "spruce", "fir", "larch", "cypress", "juniper", "palm", "fan-palm", "tree-fern", "banana", "baobab", "joshua-tree", "snag", "shrub", "shrub2",
         "sage", "rosette", "fern", "heather", "moss", "cushion", "grass", "tallgrass", "sedge", "reed", "spike", "umbel", "daisy", "cup", "saguaro", "barrel", "pricklypear", "stone", "boulder", "slab", "rubble", "erratic", "outcrop"]

# Round 7: bush species and rocks by kind of stone. Not in the world; they go live when the owner
# approves. NEW: kind -> (what it is, recommendation, why, caption close, caption far).
BUSH, STONE = "Bush species (new)", "Rocks by kind of stone (new)"
K.update({
 "gorse": ("Gorse", BUSH, [6, 6], "gorse, by both (also forsythia, broom)",
  ["The flowers are evenly scattered yellow specks, like confetti; real gorse flowers in dense masses along the stems.",
   "The leaves are dark clumpy noise with near-black holes: nothing says spines or upright stems.",
   "The second is lopsided with a bald lower left; the three differ only in outline.",
   "At small sizes it is nearly the rabbitbrush."],
  "The bright yellow carries it at every size, down to the smallest."),
 "mastic": ("Mastic", BUSH, [5, 5], "a shrub with red flowers: oleander, pomegranate, grevillea. Nobody said mastic.",
  ["The leaves are one drooping arc repeated everywhere: fleece, fish scales or draped cloth, not leaves.",
   "The red is meant as berries. It reads as flowers when large and as specks or noise when small, with no clusters.",
   "The second has its red only low on the left; the third has so little that it is the mountain pine in another green.",
   "The base is nearly black."],
  "The red dots survive at the smallest size, so it reads as a bush with something red on it."),
 "lavender": ("Lavender", BUSH, [7, 7], "lavender, by both",
  ["Close up the spikes are long, straight and evenly splayed, like a hairbrush; the outer ones stand out sideways like antennae.",
   "The flower heads are one flat lilac with no shading, on thin dark stems that vanish against the ground.",
   "Dark teal pockets under the cushion read as holes.",
   "The third is sparse: about a dozen spikes on a big mound."],
  "A purple haze over a grey mound reads at every size. Top or second of the plants for both."),
 "rabbitbrush": ("Rabbitbrush", BUSH, [6, 5], "a grey shrub with yellow flowers: Jerusalem sage, santolina. Nobody said rabbitbrush.",
  ["The leaves are pale sage noise with little form: dusty fuzz.",
   "The flowers are random yellow squares, not gathered into heads.",
   "The third has nearly upright sides: a clipped hedge.",
   "The dark teal base is out of key with the warm colours."],
  "Reads as a pale bush with yellow specks at the small sizes."),
 "thornbush": ("Thornbush", BUSH, [7, 7], "an umbrella acacia, by both: a tree, not a bush",
  ["Both said it reads as a tree: tall bare stems with the canopy held well off the ground.",
   "The stems pinch together to a point at the ground, like a whisk, and run parallel with little forking.",
   "On the first, one shelf of the canopy reaches out on a thin branch and looks unsupported.",
   "At small sizes it is a flat cap on a stalk: a mushroom."],
  "The strongest outline of the ten; the three differ well. Best of the bushes for one reviewer, second for the other.",
  "Nothing. This is the drawing they saw, in the second of the three bush rounds."),
 "dwarf-birch": ("Dwarf birch", BUSH, [4, 4], "a lime-green shrub neither could name",
  ["Tufts standing up along the top read as pasted-on little trees or florets, not growth from the bush.",
   "The third is two lumps, a tall one and a low one: two plants.",
   "The lime green is loud beside the other plants; the texture is busy and light on light.",
   "Nothing identifies it: no flower, leaf shape or stem."],
  "Reads as a light green bush at small sizes, and nothing more.",
  "I took off one stray dark pixel they both found on a shoot's tip. Nothing else."),
 "mountain-pine": ("Mountain pine", BUSH, [5, 4], "a plain evergreen shrub: yew, box, juniper",
  ["It is a green bush and nothing more: no needles, branch or outline says pine. One reviewer called it a placeholder.",
   "The same shelves of leaf as the other mounds, with near-black pockets beneath.",
   "On the first the top bump looks like a second bush stacked on; the third is a flat hump with a step.",
   "At the smallest size it could be any bush, or a mossy rock."],
  "It reads as a bush, in one piece, at every size."),
 "bramble": ("Bramble", BUSH, [5, 4], "a dark dome with white flowers: myrtle, hawthorn, rock rose",
  ["Close up the flowers are flat pure-white squares, the brightest thing on the sheet: paper scraps, snow, bird droppings.",
   "On the first they bunch at the top left; on the second they line up in a band.",
   "The three are the same dome three times. No arching canes show.",
   "Dark streaks hang from the lower edge like drips."],
  "The white dots work at small sizes, better than close up.",
  "I darkened its leaf a step, so that it stands off the woodland's grass (they saw it on a neutral ground). The pictures here are the darker one."),
 "lantana": ("Lantana", BUSH, [6, 6], "an azalea or lantana, by both",
  ["The outline is an almost perfect half-dome, and the shelves of leaf across it repeat too evenly.",
   "The flowers are single salmon blobs spread evenly, with no clusters.",
   "On the first, a dark bulge on the right flank reads as a dent, or an eye.",
   "The three are nearly the same shape."],
  "A green dome with orange dots: reads as a flowering shrub at every size.",
  "Nothing. This is the drawing they saw, in the second of the three bush rounds."),
 "aroid": ("Aroid (elephant ear)", BUSH, [7, 7], "taro or elephant ear, by both",
  ["The stalks are bundles of straight parallel lines from one point: bars, or bamboo poles.",
   "On the first, the top leaf floats with no stalk to be seen.",
   "Every leaf is the same pointed oval at the same angle, with no notch where the stalk joins.",
   "The leaves stack in flat tiers like shingles."],
  "The broad-leaf outline survives to the smallest size. Top or second of the plants for both.",
  "Nothing in the drawing. I only made the painter draw the same leaves faster."),
 "rock-granite": ("Granite", STONE, [6, 5], "granite, by both: rounded boulders and a stacked tor",
  ["The speckle is even salt and pepper everywhere, with no grain or joints.",
   "The erratic is one smooth cone: a haystack.",
   "The tor's slabs are too regular, like loaves, with dark gaps all one thickness.",
   "Boulder and erratic are nearly the same idea; the slab is a plain lozenge.",
   "Small pebbles lie loose along the foot, one well off to the side."],
  "The tor reads well far away, as a tidy stack."),
 "rock-sandstone": ("Sandstone", STONE, [7, 7], "desert sandstone, by both, with a hoodoo",
  ["The rock's colour is close to the ground's here, so edges get lost.",
   "On the first outcrop a rectangular block in the middle looks pasted on.",
   "The top stone of the rubble has a dark level slit like a mouth.",
   "On the small stones the bedding is faint scribble."],
  "The hoodoo is clear even far away: one reviewer's best single formation in any rock picture. First and second of the rocks."),
 "rock-limestone": ("Limestone", STONE, [5, 6], "pale limestone in blocks, by both",
  ["On the second outcrop the tall block has ruled lines round its top and side: a doorframe, man-made.",
   "The first outcrop's columns are upright rectangles of one width: tombstones in a row.",
   "Low contrast: cream rock and grey-blue shade wash out against the ground.",
   "Cracks are straight single-pixel uprights; the slabs are flat-topped loaves."],
  "The boulder, erratic and outcrop read when far."),
 "rock-basalt": ("Basalt", STONE, [7, 7], "columnar basalt, by both",
  ["The boulder and the stone are smooth pale domes that belong with the granite, not here.",
   "The columns are flat-topped rectangles, all upright and one width: posts or planks, with no polygon tops.",
   "The slab's row of stumps reads as a fence, or as writing when far.",
   "A lone pebble sits apart from the first erratic."],
  "The stand of columns and the ranked outcrop are strong and read well far away. First and second of the rocks."),
 "rock-shale": ("Shale", STONE, [7, 6], "steeply tilted slate or schist, by both",
  ["On the outcrop the dipping stripes are long, straight and evenly spaced, some running across separate fins: wallpaper.",
   "The boulder's level beds contradict the steep dip of the erratic and outcrop.",
   "The rubble's dark pockets make a muddle in its middle.",
   "The light faces are a flat fill."],
  "The upended slab and the fins read as jagged peaks far away."),
})
BIOME = {"gorse": "heath and moor", "mastic": "dense scrub", "lavender": "dense scrub", "rabbitbrush": "steppe in flower", "thornbush": "tree savanna", "dwarf-birch": "shrub tundra",
         "mountain-pine": "the treeline", "bramble": "oak and beech woods", "lantana": "dry deciduous forest", "aroid": "lowland rainforest"}
TALL = {"gorse": "0.6 to 1.8 m", "mastic": "1 to 2.5 m", "lavender": "0.3 to 0.7 m", "rabbitbrush": "0.5 to 1.3 m", "thornbush": "1.5 to 3.5 m", "dwarf-birch": "0.3 to 1 m",
        "mountain-pine": "1 to 2.5 m", "bramble": "0.5 to 1.3 m", "lantana": "0.8 to 1.8 m", "aroid": "0.8 to 1.8 m"}
BUILT = {"gorse": "A dark spiny mound in yellow flower.", "mastic": "A dense evergreen mound with red berries.", "lavender": "A grey cushion with flower spikes standing over it.",
         "rabbitbrush": "A pale grey-green bush with yellow heads on top.", "thornbush": "A flat-topped thorn scrub on several bare stems.", "dwarf-birch": "A low mat with short wiry shoots.",
         "mountain-pine": "Two or three dark mounds with upright tufts in their tops.", "bramble": "A heap of arching canes in white flower.", "lantana": "A bright green dome with orange flower heads.",
         "aroid": "A clump of great heart-shaped leaves on stalks."}
REC = {  # kind: (recommendation, why)
 "gorse": ("live", "6 from both, and both named it. The confetti flowers are a fault it shares with every flowering bush here; I would mend that across all of them in one go."),
 "mastic": ("again", "5 and 5, and neither took it for mastic. The berries need to sit in clusters, and the leaf needs to be a leaf of its own."),
 "lavender": ("live", "7 from both, and both named it. The hairbrush spikes are the thing to mend, and only show close up."),
 "rabbitbrush": ("again", "6 and 5: just under my line. The boxy third drawing and the square flowers are what I would mend."),
 "thornbush": ("live", "7 from both. But both took it for a tree, which may be right for a thorn scrub up to 3.5 m among savanna trees, or may not be what you want from a bush. That is yours to say."),
 "dwarf-birch": ("again", "4 and 4, the lowest here, after two rebuilds. It needs an idea, not another adjustment: I would try catkins or autumn colour to give it something of its own."),
 "mountain-pine": ("again", "5 and 4. It is a green mound; it needs needles and candles that say pine."),
 "bramble": ("again", "5 and 4. The white flowers are too big and too white close up, and the canes do not show."),
 "lantana": ("live", "6 from both, and both said lantana or azalea. Plain, but it does its job."),
 "aroid": ("live", "7 from both, and both named it. The stalks like bars are the thing to mend."),
 "rock-granite": ("again", "6 and 5. The haystack erratic and the even speckle pull it down; the tor is liked."),
 "rock-sandstone": ("live", "7 from both, with the hoodoo their favourite formation."),
 "rock-limestone": ("again", "5 and 6. The ruled doorframe on one outcrop is a plain fault, and the whole is washed out."),
 "rock-basalt": ("live", "7 from both. Its boulder and stone are domes that belong to granite; I would redraw those two as broken column pieces whichever way you rule."),
 "rock-shale": ("live", "7 and 6. The too-even stripes on the outcrop are the first thing for its next pass."),
}
NEW = {}
for k in BIOME:
    NEW[k] = (f"{BUILT[k]} {TALL[k]} tall; it grows in {BIOME[k]}, and the ground in these pictures is that country's grass colour. Three drawings.",
              f"Close up: its three drawings at 96 px, the largest the world keeps, enlarged three times, on the grass colour of {BIOME[k]}. Scroll sideways if it runs off. Nearer the camera than that, it would be shown in coarser pixels for now.",
              "Far away, as the wall would show it: the three drawings at 48, 24 and 14 px on the same ground.")
ROLES_TEXT = "Rows, from the top: stone, slab, rubble, boulder, erratic, outcrop."
for k, what in {"rock-granite": "Rounded and speckled: cobbles, a core stone, a whaleback, a heap of round boulders, an egg-shaped erratic, a tor of stacked pillows.",
                "rock-sandstone": "Bedded and warm: blocks, a ledge, fallen blocks, an erratic that is a pillar or a mushroom rock, an outcrop of stepped ledges.",
                "rock-limestone": "Pale, jointed and fluted: blocks, a pavement of flat clints, a fluted standing block, a scar of jointed blocks.",
                "rock-basalt": "Dark and columnar: angular blocks, a causeway of column stumps, a stand of columns, ranks of columns.",
                "rock-shale": "Thin-bedded and tilted: plates, a slab like slipped cards, a heap of flakes, an upended slab, dipping fins."}.items():
    NEW[k] = (what + " One card for the six kinds of rock in this stone. The colour is the stone's own; in the world a rock takes the colour of the bedrock where it lies.",
              "Close up (40 px to the metre): two drawings of each. " + ROLES_TEXT + " Scroll sideways if it runs off.",
              "Far away (13 px to the metre): the same rows.")
ORDER = list(NEW) + ORDER
assert set(ORDER) == set(K)
# Round 4: two blind reviewers on the eleven cards whose current drawing had never been scored.
MOUND4 = "Changed after the reviewers saw it: it sits on the ground along its whole length, and its sprays lie at mixed angles, so they no longer comb into arches."
K4 = {
 "slab": ([5.0, 5.5], "low bedded sandstone slabs (85%, 85%); also slabs of cake or bread",
  ["One blotchy mottle covers every face at one scale and ignores the planes: a camouflage print.",
   "The pebbly top face ends in a hard line against the side: gravel laid on a table.",
   "Bases are cut dead flat, with no rubble or shade at the ground; the small blocks beside it look pasted on and cast nothing."],
  "Long bedding lines and the low wedge say layered slab at once."),
 "pricklypear": ([8.0, 7.5], "a prickly pear (97%, 92%)",
  ["Spines are single white pixels on a near-regular grid: polka dots.",
   "One or two joints are long thin sausages, a finger or a bean pod, not pads; one pad on the first is striped like a gherkin.",
   "Fruits are flat blobs, and the shading is smoother and more cartoon than the rest of its set."],
  "Pad on pad with a dark shade line under each overlap: real volume and an unmistakable outline. Top of its set for both reviewers."),
 "stone": ([5.5, 6.0], "sandstone boulders (95%, 90%); also bread loaves",
  ["The shade face is a flat cold-grey strip with a hard, nearly straight edge: a pasted panel, and a jump in hue from the warm tan.",
   "The same mottle on every face, at one scale.",
   "Cracks are hairline pen scribbles (an X on the first); bases are cut flat."],
  "Three clear planes, lit top, front and dark side, give each a heavy mass; the outlines vary."),
 "moss": ([6.0, 5.5], "a low mounded green shrub (85%, 85%); also a heap of moss, a haystack",
  ["Drawn as arching combed strands: thatch, hair, with no leaf shapes.",
   "It hovered: the ragged base stopped a few pixels above the ground.",
   "On the second, the dark gaps are evenly spaced bands."],
  "A lobed outline with light crowns and a darker base gives dome volume."),
 "cushion": ([5.5, 4.5], "a flowering mound shrub (85%, 80%); also a haystack with confetti",
  ["Flowers were scattered one- and two-pixel specks in one flat pink, on the upper left only: confetti, a paint spill.",
   "It hovered above the ground.",
   "A plain single dome in the same combed texture as the moss."],
  "Pink on olive green is a clear accent."),
 "boulder": ([4.5, 5.0], "large rounded sandstone boulders (93%, 88%); also bread loaves, potatoes",
  ["The darkest shade is a flat cold-grey wedge with a hard edge: a cave mouth (second of the lower row; the right edge of the top right one).",
   "Small stones are pasted on and cast no shade; one leans like a plank (third of the lower row).",
   "One mottle everywhere; the big round faces have no smaller forms: inflated blobs with a texture fill."],
  "Big, heavy, readable outlines under one consistent light."),
 "outcrop": ([6.0, 6.0], "tilted bedded crags (85%, 88%); also sliced loaves, knuckles",
  ["Bedding lines are even dark strokes laid on the surface, the same weight in light and in shade; they do not step the outline, so the beds have no thickness.",
   "Two of the groups end in straight vertical edges, as if cut by the frame; a hard dark bar stands near one of them.",
   "On the first, the shade between the peaks is a blotchy grey patch: a stain."],
  "The best outlines of the rocks: leaning fins of different heights with one consistent dip."),
 "heather": ([4.5, 4.0], "a purple mounded shrub, heather or sage (60%, 60%); also tangled yarn, a wig, worms",
  ["Ropey arching strands with a fuzzy edge: cord or hair, with no leaf, flower or twig to say plant.",
   "One purple with near-black gaps scattered evenly: no focus, no second hue.",
   "It hovered above the ground; the three are one mass reshaped."],
  "A lumpy, many-domed outline that differs between the three."),
 "tree-fern": ([7.0, 6.5], "a tree fern (80%, 85%). The first round in which anybody said tree fern.",
  ["Where fronds cross in the middle of the head, the one-pixel teeth turn to buzz and the fronds merge into a mop.",
   "The trunk ends in a bulbous foot, like a boot or a plinth.",
   "The four are near clones, with little shade on the trunk under the head."],
  "Frond tips with feathered, drooping leaflets, light above and dark below."),
 "fan-palm": ([5.5, 5.0], "a fan palm (65%, 70%); also a papaya, ginkgo leaves, paper fans on a pole",
  ["Each leaf is the same flat wedge with a fringed edge and no ribs or folds: paper fans on sticks, and too few for the head.",
   "On the third, one fan hangs far out on a hair-thin stalk and the top one stands on a stick like a flag.",
   "The trunk is a thick straight post, cut flat at the ground."],
  "Pale fans in front of darker ones give the head some depth."),
 "cup": ([6.5, 4.0], "red poppies in a grass tuft (90%, 80%); also lollipops, map pins",
  ["Heads are identical flat discs with a dark centre, all facing the viewer: buttons. No petals, no side view.",
   "Stems are one-pixel hairlines, kinked and stair-stepped, too thin for the heads; two cross and tangle on the first.",
   "The tuft's centre is near-black, and outlying blades sit apart on the first."],
  "Read at a glance: red on green, on tall thin stems. The reviewers were two and a half points apart."),
}
PREV4 = {k: round(sum(K[k][2]) / 2, 2) for k in K4}
for k, (sc, took, defects, works) in K4.items():
    K[k] = (K[k][0], K[k][1], sc, took, defects, works)
# Round 5: two blind reviewers on the six cards whose latest drawing had not been reviewed.
K5 = {
 "heather": ([4.5, 4.0], "a low mauve shrub mound, heather or a bramble thicket (50%, 55%); also a heap of worms, yarn, noodles",
  ["Fat intertwined tubes, with no leaf or twig-tip shape anywhere: a pile of cords.",
   "The base is a flat, ruler-straight dark band with comb-like ticks and boxy corners: cropped, not rooted.",
   "One mauve at one stroke size from crown to base; no large masses of light and shade; the three are interchangeable."],
  "A coherent purple ramp and a lumpy outline with real mass."),
 "umbel": ([6.0, 4.5], "an umbel in a grass tuft: cow parsley, yarrow (85%, 80%); also flat-capped mushrooms, cocktail parasols",
  ["On the second, three near-identical heads stack on one axis like plates, and their stems are lost behind them.",
   "Each head is a solid cream lens with a checkerboard underside: a cap or lampshade, not a cluster of florets.",
   "Stems are one-pixel lines in the grass's own green that vanish into the tuft, with no stem leaves."],
  "Read at once; the tuft has a dark core and light tips."),
 "moss": ([5.5, 5.0], "a dense low green shrub or hedge clump (80%, 85%); also a moss cushion, broccoli",
  ["A flat dark band with regular notches along the ground, like a skirting board.",
   "On the second, the upper-left outline climbs in long straight stair-steps: machine-clipped.",
   "Evenly speckled inside, with dark holes sprinkled uniformly and no clear light side, so the lobes are mushy."],
  "Natural greens, and the first one's two-hump outline reads as a bush from a distance."),
 "shrub2": ([6.5, 6.5], "a broad tree or shrub with tiered foliage pads (65%, 80%); also a bonsai in a flowerpot",
  ["The only wood is a short dark wedge wider at the top than at the bottom: a pot, a basket.",
   "On the fourth, the top pad stands on a few thin straight sticks, like a roof on stilts.",
   "The lowest foliage sags to the ground at both sides, so it seems to rest on its leaves."],
  "Layered pads with lit tops and dark undersides, with depth between them; four clearly different individuals."),
 "shrub": ([7.0, 7.0], "a wide domed tree or giant shrub with drooping layered boughs (65%, 80%); also a potted bush",
  ["The same tiny pot-shaped wedge of a trunk under a canopy eight times its width.",
   "Pale pixels and strokes on the dark stems of the first and third read as glitches.",
   "Dark twig stubs of a few pixels float in the gaps at the rim, joined to nothing (first, second, third)."],
  "Sweeping bough arcs with dark undercuts: the best form and light of its set, for both reviewers."),
 "cushion": ([5.0, 6.0], "a flowering shrub with pink blossom: azalea, rhododendron (80%, 90%); also a cake with sprinkles",
  ["The pink clusters are flat two-tone blobs laid on top like stickers, with no leaves over them and no petal shape.",
   "The same flat dark band along the ground as the moss, with stray pale pixels in it.",
   "Edges that drop in near-vertical cuts; an evenly lit, almost symmetric dome on the first."],
  "Pink on green is a clear, appealing accent that makes the kind readable at once."),
 # (Reviewed again on 16 Dec after the cut sides were mended: see R4 and JUDGED.)
 "outcrop": ([6.0, 5.0], "tilted, bedded rock crags (85%, 85%)",
  ["Bedding lines are even dark pen strokes, not ledges with a lit lip and a shadow under it; some run straight across a join between faces and stop in mid-face.",
   "Shade is in blotches like camouflage (the cleft in the middle of the first, the right of the third) and does not model the form.",
   "Every base is cut dead flat along the ground: nothing buried, no fallen stone, no shade at the foot.",
   "Some sides are long ruler-straight slopes (the right of the second, the left of the third).",
   "At 24 px the lines turn to dark specks, and at 12 px it is a mottled tan lump."],
  "Varied, peaked outlines with slabs standing in front of one another; the curved bedding of the second describes its form."),
}
PREV5 = {k: round(sum(K[k][2]) / 2, 2) for k in K5}
for k, (sc, took, defects, works) in K5.items():
    K[k] = (K[k][0], K[k][1], sc, took, defects, works)

# Round 6 (16 Dec, late): the next pass. Two blind reviewers a set, three sets (rocks, small plants,
# trees), each with approved kinds among them as a yardstick.
K6 = {
 "boulder": ([6.0, 6.5], "rounded boulders (90%, 90%)",
  ["On the lower row a stone standing in front looks pasted on; on the first of them the dark arch round it reads as a cave mouth.",
   "A dark squarish shade patch with a straight edge on the right of the first.",
   "The pebbles at the foot are beads of one size in a row, on a base cut flat."],
  "Soft, convincing mass and varied outlines; thin cracks that follow the form."),
 "stone": ([6.0, 5.5], "large and split boulders (90%, 90%)",
  ["The third is a trapezoid with a straight right edge and a flat top: a cut block, a haystack.",
   "A small stone inside a dark arch reads as a doorway (the two at the right of the lower row).",
   "The shade panel on the right of the second is one flat tone with a hard edge."],
  "The split pairs are the best single drawings of the set, and survive at 12 px."),
 "slab": ([5.5, 5.0], "low flat-bedded slabs or ledges (80%, 80%); also a loaf, a van",
  ["Shade is a hard-edged shape laid across the face: a dark rectangle on the fourth, a diagonal wedge on the third.",
   "The first is a loaf with a wheel: the round stone at its end is a disc with a rim of light.",
   "A long flat base and nearly straight tops; the bedding lines are ruler-level."],
  "The level bedding gives it an identity of its own."),
 "outcrop": ([7.0, 6.0], "a tilted, layered outcrop (85%, 85%)",
  ["Bedding lines are still even dark strokes over the shading; on the first group some cross, and they run over a change of face without bending.",
   "The black gaps between slabs are too heavy, most of all right of the tall slab in the middle group.",
   "A flat base with token rubble; at 12 px the layering turns to speckle."],
  "The strongest outlines and the most character of the rocks: the only one with real structure."),
 "heather": ([5.0, 5.5], "heather or a low shrub in pink-mauve bloom (70%, 75%)",
  ["An even speckle all over, with no sprays or light side, so the mounds have no volume.",
   "The green patches read as holes punched in the blossom; a hard dark diagonal streak high on the right of the third looks like a glitch.",
   "The base is a dark strip cut dead straight along the ground."],
  "Lumpy outlines with a feathery edge, and a believable pair of colours. Reads as a pink-green mound at every size."),
 "umbel": ([6.0, 6.5], "an umbellifer: cow parsley, yarrow (85%, 80%)",
  ["Every head is the same side-on fan (a shuttlecock, a cupcake), all tilted one way.",
   "The fan of green rays under each head is heavy and outweighs the flowers.",
   "Stems kink in steps, with stub leaves; at 12 px the heads are white squares on sticks."],
  "The green ribs under the cream cap are a specific, convincing detail."),
 "cup": ([5.0, 5.0], "poppies, possibly tulips (60%, 65%)",
  ["Heads are blocky notched hearts; the one open face-on with a dark centre looks like another species.",
   "Stems are over-long, pale and wiry; the small leaves on them look like stray pixels.",
   "At 12 px it is orange dots on twigs."],
  "The red stands out and the heights vary."),
 "poplar": ([5.0, 4.5], "a Lombardy poplar (75%, 70%); else a cypress",
  ["Leaf texture is blotchy noise and angular shards, with no sense of upswept branches or of a light side.",
   "Lumps on the side break the column on the first and second, like growths.",
   "Trunks are short flat plugs. (Both saw black blocks beside the crown at 12 and 24 px: a real defect, since mended; the small pictures here are the mended ones.)"],
  "The tall flame of an outline and the fresh green are right."),
 "juniper": ([4.5, 4.0], "a juniper or thuja (45%, 45%); else a dark poplar or cypress",
  ["Weak identity: it differs from the poplar and the cypress mostly in colour.",
   "Lumpy, lopsided outlines: the fourth pinches to a neck above its trunk and has a bump on the left.",
   "The texture is speckle; a collar of leaf sits across the top of the trunk on the first and third."],
  "The muted blue-green sets it apart from the other greens."),
 "fan-palm": ([5.5, 5.0], "a fan palm (75%, 55%); also a papaya, ginkgo leaves",
  ["The fans float: there are gaps between the brown stalks and the blades (the top fan of the first, the right fan of the fourth).",
   "The bare hub of stalks under the head reads as an umbrella's ribs.",
   "The four heads are nearly one layout; at 12 and 24 px it is a round broadleaf tree."],
  "The trunk's texture, lean and swollen foot are the best trunk of the set."),
 "baobab": ([6.5, 6.0], "a baobab (95%, 95%)",
  ["The trunk is cut off flat at the ground on all four, with no flare or root.",
   "The trunk's shading is two flat tones with a hard upright divide and a few scratches: no roundness.",
   "The crown is a dense slab that hides the limbs; on the fourth it splits into two clumps."],
  "The bottle of a trunk with stubby raised limbs is unmistakable."),
 "joshua-tree": ([6.0, 5.5], "a Joshua tree (70%, 60%); else a dragon tree",
  ["The heads are fuzzy cushions, not spiky rosettes, and on the third and fourth they run together like an acacia's roof.",
   "Dark square stubs poke through the heads and look like noise, not dead leaves.",
   "The trunk is tall, dark and smooth for the kind; the foot is the same mound on all four."],
  "A strong forking frame, and the four differ."),
 "birch": ([6.0, 6.0], "a silver or weeping birch (85%, 90%)",
  ["All four stand on a near-black cone at the foot that reads as a boulder or a boot, not as roots.",
   "A tuft of leaves sits detached on the trunk under the crown, like a collar (second, third, fourth).",
   "White branches show as lone straight slashes inside the crown."],
  "The white bark with dark marks and the drooping fringes say birch at once."),
 # (Shown again as a yardstick among the trees; not redrawn.)
 "cypress": ([5.0, 5.0], "an Italian cypress (90%, 90%)",
  ["Near-black pixels pepper the leaves and read as holes.",
   "A ragged edge with stray tufts by the trunk (first, third) and a notch high on the third.",
   "Trunks are plain plugs of uneven width."],
  "The tall dark spire is right in proportion."),
 # (Your two approved rocks, shown again unlabelled beside their proposals.)
 "rubble": ([5.0, 5.0], "clusters of standing stones (85%, 85%)",
  ["A diagonal streak of mottle runs over every face of every stone and ignores the form; light patches inside the shade flatten it.",
   "Shade is weak in places, so the stones of the second and fifth run together into one lump.",
   "The crack on the fourth is a scribbled X."],
  "Softer joins between the stones; gentler contrast."),
 "erratic": ([4.5, 4.5], "tall single boulders (90%, 90%)",
  ["Blotches like camouflage all over break up the planes, worst on the third.",
   "Near-black streaks and smears: down the right edge of the first, low on the right of the second.",
   "Bits of dark outline along the tops of the second and third; the dimples sit on a regular grid."],
  "A rougher, more weathered surface, and a softer turn from light to shade."),
}
PREV6 = {k: round(sum(K[k][2]) / 2, 2) for k in K6}
for k, (sc, took, defects, works) in K6.items():
    K[k] = (K[k][0], K[k][1], sc, took, defects, works)
# The owner, 16 Dec: "For the others I'll leave to your judgment for now". My calls on the cards
# with no verdict of his on the current drawing: a mean of 6 or more from the two blind reviewers
# goes live; under 6 gets another pass. kind: (call, why).
JUDGED = {
 "pricklypear": ("live", "Both reviewers put it top of its set (8 and 7.5), and both knew it at once."),
 "tree-fern": ("live", "7 and 6.5, and for the first time both reviewers called it a tree fern. The frond comb you asked for is what did it."),
 "outcrop": ("live", "7 and 6 on the new rock painter, up from 6 and 5: one reviewer ranked it first of the eight rocks, the other third. The beds now step the outline. Its lines are still strokes and not ledges, which is the next thing to mend. In the world the defect tester again saw big outcrops end on straight edges. I looked: the sides slope now and are not cut, but a long side is still too straight (mine), and on steep ground the level base stands out over the slope (the engine's, on its list)."),
 "boulder": ("live", "6 and 6.5, up from 4.5 and 5: one reviewer's best rock. Rounded faces and shoulders on the big stone did it. The stones standing in front of it still look pasted on."),
 "baobab": ("live", "6.5 and 6, up from 5.5 and 5; both knew it at 95%. It is a bottle that divides into its limbs now. Both say it is cut flat at the ground: I took too much off its roots, and that is the first thing for its next pass."),
 "umbel": ("live", "6 and 6.5, up from 6 and 4.5. Heads made of clusters on rays, none over another. Every head is still the same side-on fan."),
 "birch": ("live", "6 from both again. Changed for a defect seen in the world, not for score: every birch leaned the same way. They lean left or right by turns now, and less. The near-black foot and the tuft on the trunk are still there."),
 "cypress": ("again", "Taken out of the world on my own rule. It went live on 7 and 5. Shown again this round as a yardstick, the same drawing got 5 and 5, which puts its four reviews at 5.5, under my bar of 6. Both name near-black holes in the leaves. It goes with the poplar and juniper, which share its build."),
 "stone": ("again", "6 and 5.5, as before (5.5 and 6). The split stones are liked; one of the six is a cut block and two have a doorway. Just under the line again."),
 "slab": ("again", "5.5 and 5, no better than before. The beds step now, but the shade lies across the face as a hard shape and one drawing is a loaf with a wheel."),
 "heather": ("again", "5 and 5.5, up from 4.5 and 4, on a painter of its own: tufts of shoots, leaf under flower. It no longer reads as cords. It reads as speckle, with no light side, on a straight dark base."),
 "moss": ("again", "5.5 and 5, on the earlier drawing. I tried a new one this round (pillows of velvet); both reviewers gave it 4 and took it for hills. It is undone, and the drawing here is the one from round 4."),
 "cushion": ("again", "5 and 6, on the earlier drawing. I tried a new one this round (a dome of packed rosettes); it got 4 and 4.5, read as cobblestones with confetti. It is undone, and the drawing here is the one from round 4."),
 "cup": ("again", "5 and 5 (was 6.5 and 4). Side-on cups in place of discs, and the reviewers agree with each other now, but not that it is good: notched hearts on wiry stems."),
 "fan-palm": ("again", "5.5 and 5, the same as before. Pleated fans with fingered rims on stouter stalks, but both see fans floating clear of their stalks. Your note on reading the fans is still not answered."),
 "joshua-tree": ("again", "6 and 5.5, up from 4.5 and 5.5. More arms and heads that point the way their arm goes. Just under the line: the heads read as fuzzy cushions, not spikes."),
 "poplar": ("again", "5 and 4.5 (was 6 and 4). Finer leaf and a slim grey trunk, but the texture is still called noise. With the cypress and juniper it needs a different way of drawing a column of leaves, not another adjustment."),
 "juniper": ("again", "4.5 and 4 (was 6.5 and 3.5). It is one tree now, not two, and the reviewers agree with each other; they agree it is the weakest tree, a lumpy column told from the poplar only by colour."),
}
SHRUB_NOTE = "Changed on your word, 16 Dec (\u201cYou can fix the shrubs\u201d): a body of deep boughs behind the sprays in its middle, so the ground no longer shows through under the arch; the rim keeps its air and the stems show at the foot. The picture above the close-up is the one you approved before. The reviewers then saw the fixed drawing; after them I took the pale pixels off the stems, which both had read as glitches."
# The round each kind's current drawing first appeared in, and the round its reviewers saw.
ASKED = {"acacia", "poplar", "cypress", "baobab", "fan-palm", "joshua-tree", "tree-fern"}  # round 2: "another pass"
MINE = {"birch", "maple", "spruce", "juniper"}  # round 2: skipped; sent back on the artist's call
assert ASKED | MINE == CHANGED
R4 = {"tree-fern": "Redrawn on your note. The fronds are combs of leaflets with air between, as the ground fern has them, where they were flat blades. The two brown things were old fronds standing out sideways under the head; they are now a short skirt hanging close down the trunk.",
      "fan-palm": "Redrawn on your note that the fans were harder to read once bigger and overlapping. There are fewer of them, a little smaller and set further apart, so each shows its own fingered rim. A first try went too far (small fans on long sticks) and was pulled back to this.",
      "outcrop": "Redrawn on your note that the lines were too evenly spaced. Beds are now of unequal thickness: each groove sits off its even place, about a third are missing, and they differ in depth. Since then its sides are mended too: each bed was painted only as far as a guessed width, which cut a tall one off in a straight upright wall with a square corner at the ground. The beds now run out to their true sloping sides.",
      "slab": "Changed with the outcrop, whose bedding it shares: its grooves are unevenly spaced now. You had not given a verdict on it.",
      "heather": MOUND4 + " It is still one colour and one texture, and was the lowest of its set.",
      "moss": MOUND4,
      "cushion": MOUND4 + " Its flowers are in drifts that run together into blossom, all over the dome."}
R6 = {"boulder": "Redrawn on a second rock painter. Each face keeps a tone of its own (the roughness no longer puts lit spots on a face in shade), faces are bowed so a big one is not a flat panel, shade lightens toward the ground, and the boulder has a shoulder or two swelling out of it. Breaks run through the stone and wander. Pebbles lie along the base.",
      "stone": "Redrawn on the second rock painter, in three builds where it had one: a block with a sloping top, a stone split in two, a low wedge. Faces keep their own tone, breaks run through the stone, pebbles lie along the base.",
      "slab": "Redrawn on the second rock painter. Beds stand in and out from one another, so the ends step where they were one sloped cut; a lower bed runs on past the upper ones; the top face is quieter.",
      "outcrop": "Redrawn on the second rock painter, after its cut sides were mended earlier today. Beds stand in and out, so the outline steps at each parting; partings are steps with a lit or shaded riser, some with a groove; breaks cross the beds.",
      "heather": "Redrawn on a painter of its own, not the trees'. Tufts of upright shoots, each green below and in flower above, so there are two colours. In the world the flower takes the colour Vista gives each heather plant (in bloom, rusty or dark) and the leaf stays green.",
      "umbel": "Redrawn. Each head is a dome of small clusters, each on its own ray from the top of the stem; no head stands over another; the stems have leaves.",
      "cup": "Redrawn. A cup of petals seen from the side: a rim, the shaded inside over it, near petals parting down the middle. One or two are open toward you with a dark heart; buds nod. Sizes and tilts differ and the stems do not cross.",
      "poplar": "Redrawn: many small sprays where there were fewer broad ones, finer leaf, a slim grey trunk in place of the red stump.",
      "juniper": "Redrawn as one ragged cone with two or three lesser points standing off its shoulders. It was two or three flames from one foot, which read as two trees or a mitten.",
      "fan-palm": "Redrawn. Each fan is pleated (a lit blade, a shorter one, a short one down in the fold) with a fingered rim; stalks are stouter and shorter; the trunk bends and swells at the foot. I tried more and bigger fans first and they ran together into a mop, which is what you had faulted, so these are kept apart.",
      "baobab": "Redrawn. The trunk is a bottle: nearly its full width to the shoulder, then drawing in to a narrow top where it divides into its limbs (they were stuck on behind a dome). Smoother bark. I trimmed the mound of roots at its foot, and trimmed too much.",
      "joshua-tree": "Redrawn. One arm always forks twice, so none is a bare Y. Each head points the way its arm goes and spreads back past level, with a short skirt of dead leaves under it, where each was a full ball.",
      "birch": "Changed for a defect in the world. Which way a birch leans now goes by its number among the six drawings, three each way, and it leans about half as far. Before, four of the six leaned hard right, and since every birch in the world is one of those six, a birch wood all leaned one way.",
      "moss": "No change to the drawing. A redraw was tried this round and undone: see my call.",
      "cushion": "No change to the drawing. A redraw was tried this round and undone: see my call.",
      "cypress": "No change to the drawing. It was shown to this round's reviewers again as a yardstick: see my call.",
      "rubble": "No change to the drawing you approved. It was shown to this round's reviewers again, unlabelled, beside the proposal below; the score and faults here are theirs, for the approved drawing.",
      "erratic": "No change to the drawing you approved. It was shown to this round's reviewers again, unlabelled, beside the proposal below; the score and faults here are theirs, for the approved drawing."}
R4 = {**R4, **R6}
DRAWN = {k: 4 if k in R4 and k not in R6 else 2 if k in KEPT else 3 for k in K}
DRAWN.update({"outcrop": 6, "moss": 4, "cushion": 4, "heather": 6, **{k: 6 for k in ("boulder", "stone", "slab", "umbel", "cup", "poplar", "juniper", "fan-palm", "baobab", "joshua-tree", "birch")}})
SCORED = {k: 6 if k in K6 else 5 if k in K5 else 4 if k in K4 else 2 if k in KEPT else 3 for k in K}
DRAWN.update({k: 7 for k in NEW})
SCORED.update({k: 7 for k in NEW})
# Kinds the world draws from these recipes (the cards whose kinds are all in LIVE in ../../index.ts).
import re
_live = set(re.findall(r'"([^"]+)"', open(HERE + "../../index.ts").read().split("export const LIVE = new Set<string>([")[1].split("]);")[0]))
_block = open(HERE + "../../index.ts").read().split("export const LIVE = new Set<string>([")[1].split("]);")[0]
_liths = {l for grp in re.findall(r'\.\.\.\[([^\]]+)\]\.flatMap\(\(lith\)', _block) for l in re.findall(r'"([^"]+)"', grp)}
CARD_KINDS = {"grass": ["grass", "grass2", "dry grass"], "fern": ["fern", "fern2"]}
LIVE_CARDS = {k for k in K if (k[5:] in _liths if k.startswith("rock-") else all(q in _live for q in CARD_KINDS.get(k, [k])))}
# Before pictures: the drawing the owner last saw, for cards redrawn this round or still undecided
# after an earlier redraw. kind: round of the before picture.
BEFORE = {"shrub": 2, "shrub2": 3, "tree-fern": 3, "moss": 3, "cushion": 3, "cypress": 2,
          **{k: 5 for k in ("boulder", "stone", "slab", "outcrop", "heather", "umbel", "cup", "poplar", "juniper", "fan-palm", "baobab", "joshua-tree", "birch")},
          # Round 8: the round 7 drawing of every card whose drawing has changed since.
          **{k: 7 for k in ("baobab", "boulder", "bramble", "cypress", "dwarf-birch", "erratic", "fan-palm", "gorse", "joshua-tree", "juniper", "lantana", "mastic", "mountain-pine", "outcrop", "poplar", "rabbitbrush", "rubble", "slab", "stone", "tree-fern", "umbel", "rock-granite", "rock-limestone", "rock-basalt", "rock-sandstone", "rock-shale")}}
ROCKPROP = "A proposal, not a change: your approved drawing above is what the world shows. Below are the same drawings on the second rock painter (each face keeps a tone of its own, faces are bowed a little, shade lightens toward the ground, and no block is cut off at a guessed width). Two blind reviewers were shown both, unlabelled, among the other rocks. Both said without being asked that the pairs were the same rocks, and both preferred this one: "
PROPOSAL = {  # kind: {"close": picture, "far": picture, "farText": caption, "text": why}
 "willow": {"close": "img/prop-willow.png", "far": "img/propfar-willow.png", "farText": "In the world, the same frames both ways, each pair one above the other: first a willow 73 m off and one 118 m off in the birch and alder valley, then the same valley from close behind the party. (The rust patches are the willow turning for autumn, which the engine colours; they are the same in both.)", "text": "A proposal, not a change: your approved drawing above is what the world shows. Below, every third strand of the curtain hangs one step deeper in shade. Close up the curtain gains a little depth. In the world it changes very little: over the five willows I measured, mean brightness drops by about 1 in 255 (for example 127.8 to 126.5 on the one 73 m off). It has not been through the blind reviewers. My view: it does not cure the veil, so there is little reason to take it unless you prefer it close up."},
 "rubble": {"close": "img/prop-rubble.png", "far": "img/propfar-rubble.png", "farText": "Proposed, far away.", "text": ROCKPROP + "6 and 5.5 against 5 and 5 for the approved one, whose diagonal mottle on every face they faulted. They fault both for scribbled cracks, which this proposal does not change."},
 "pricklypear": {"close": "img/prop-pricklypear.png", "far": "img/propfar-pricklypear.png", "farText": "Proposed, far away.", "text": "A proposal, on your note (\u201cPretty good but agree that shading is smoother than others. Bit worried it won't be harmonious with other sprites\u201d). The drawing above is what the world shows. Below are the same pads with a mottled skin and the light stepped across each pad, nearer to how the trees and rocks are shaded. Two blind reviewers saw the proposal among rocks and flowers and gave it 6.5 and 5.5; the smooth one had 8 and 7.5 in an earlier round among other plants, so that is not a like-for-like test. What they faulted was not the skin: spine dots on an even grid, two drawings nearly alike, a pinched neck between two pads. My view: the smooth one is the better drawing on its own, and the mottled one sits better beside the rest. Which matters more on the wall is yours to say."},
 "erratic": {"close": "img/prop-erratic.png", "far": "img/propfar-erratic.png", "farText": "Proposed, far away.", "text": ROCKPROP + "5.5 and 6 against 4.5 and 4.5 for the approved one, where they saw blotches breaking up the planes and dark streaks at the edges. They fault both for squiggled cracks and the stone stuck on at the foot, which this proposal does not change."},
}
# Things seen in the world on approved kinds. Notes only: an approved drawing is not changed
# without the owner's say.
WORLD = {"shrub": SHRUB_NOTE, "shrub2": SHRUB_NOTE, "fern": "Open in the world, with your approved drawing untouched: the defect tester saw ferns on bright meadow as near-black splats. Ferns take the place's leaf colour, which is much darker than its grass, and this fern covers about twice the area of the old one at 24 px, so it is a bigger dark mass. I have put the colour question to the engine session. If you would rather I lightened the drawing itself, say so in your note here and it will come back as a proposal."}
# ---- Round 8 (18 Dec 2026): on the owner's notes of 17-18 Dec. ----
ROUND = {"n": 8, "date": "18 Dec 2026", "note": "Round 8, on your notes of 18 Dec. What you approved is live on the art branch: aroid, thornbush, lavender, every rock of basalt, shale and sandstone, and the fan palm with its fans on stalks. Redrawn on your notes, each with the round 7 drawing above it: baobab, tree fern, juniper, Joshua tree (the first drawing put back), umbel (the earlier drawing put back), gorse, bramble, and the boulder, whose cracks are lighter. That crack change is on every rock, six cards you had approved among them: they have a group of their own, with before and after. The cards you left to me I decided by the same rule as before: mastic, dwarf birch, lantana, granite and limestone go live on 6 or more from the blind reviewers; rabbitbrush, mountain pine, cypress and poplar get another pass. The prickly pear carries a proposal for a rougher skin. Every changed drawing went past two blind reviewers once, and seven went past a second pair after I mended real faults the first pair found; I stopped there, so the scores are on the cards as they stand."}
K8 = {
 "fan-palm": ([6.0, 5.5], "a fan palm, or a ginkgo-leaved tree (55%, 55%)",
  ["The four are near copies: the same lean, the same trunk, the same fans in almost the same places.",
   "The pale fans at the top of each crown look pasted on; the fans' edges are fuzzy with dither, like tissue paper.",
   "The foot flares into the same bell on all four; the pale stalks spread across the middle of the crown like spokes and flatten it."],
  "The trunk: a gentle curve, believable bark, a solid foot. Neither reviewer reported a fan hanging in the air."),
 "joshua-tree": ([6.5, 6.5], "a Joshua tree or a dragon tree (65%, 60%)",
  ["The tufts are round fuzzy pom-poms of one size, with no spiky leaves.",
   "On the third the tufts pile up and cross the branches, and one hangs in front of the fork.",
   "Three of the four fork the same way at the same height, on the same flat foot."],
  "The forking reads clearly, and the limbs have solid form with a clear dark side."),
 "baobab": ([7.5, 7.0], "a baobab (85%, 85%)",
  ["The roots either side of the foot are flat dark wedges that look stuck on.",
   "The marks on the trunk read as scribbled curved strokes or seams, not folds of bark; a dark band runs down one trunk like a seam.",
   "The crown's edge breaks into stray pixels; on the first the crown hides where the middle limb ends."],
  "Unmistakable: a massive bottle trunk, short spreading limbs, a clumped crown with real light and dark."),
 "tree-fern": ([5.5, 6.5], "a tree fern (60%, 70%), or a young palm",
  ["The leaflets are evenly spaced upright strokes whichever way the frond points: combs, a barcode.",
   "No clear place where the fronds join the trunk: the crown sits on it as a flat cap with a dark blot in the middle.",
   "The same stubby flared foot on all four; one trunk is a straight cylinder."],
  "Depth in the crown, dark under and light over; leaning trunks with a readable pattern of leaf scars."),
 "juniper": ([7.0, 7.0], "a windswept pine or juniper, like a bonsai (70%, 60%)",
  ["On the first the pads of leaf run together into one tall column with no sky between.",
   "The twisted lower trunks of the second and third coil like rope.",
   "On the fourth a low pad sits out on a branch so thin that it looks to be floating."],
  "Trunks with character and layered pads with dark undersides; the four differ from one another more than any other tree's."),
 "cypress": ([4.0, 4.0], "an Italian cypress or other column conifer (75%, 60%)",
  ["No trunk or foot on any of the four: they end in a flat cut at the ground.",
   "The second splits into two prongs at the bottom, with the ground showing between.",
   "Near-black and muddy in the lower third, with a ragged outline; none has the dense smooth spire the tree needs."],
  "Tall narrow proportions, and light from the upper left that is the same on all four."),
 "poplar": ([5.5, 6.0], "a Lombardy poplar (80%, 70%)",
  ["The trunk is a stub of two or three pixels, so the tree stands on a pin.",
   "The same upright streaks from top to bottom, with no clumps or tiers inside the column, and a darker seam down the middle.",
   "Ragged single-pixel steps down both sides; the fourth has a notch and a narrow waist."],
  "A clear bright top shading to deep green at the foot; told at once from the cypress."),
 "mastic": ([7.0, 6.0], "a broad spreading tree such as a live oak (70%, 70%)",
  ["Both took it for a tree, not a bush: the leaf hangs to the ground on both sides like a tent, split by a notch where the stems show.",
   "On one the stems stand far to one side, so it looks like two bushes leaning on a trunk; the stems are flat dark maroon.",
   "The red berries are sparse specks that read as noise."],
  "The leaf: sweeping layered strokes with a clear light top and dark underside. One reviewer's best brushwork in the set."),
 "dwarf-birch": ([6.5, 6.0], "an open twiggy shrub such as hazel or dogwood (60%, 70%)",
  ["The branches spread from one place like a fountain; the outermost lie almost flat and end in long bare arcs.",
   "The leaf tufts are one small stamp repeated.",
   "A few dark ring-shaped marks near the top of one drawing read as glitches."],
  "The branches are clean and believable, and the ground shows between the tufts, so it feels airy."),
 "lantana": ([6.0, 7.0], "a flowering mound such as lantana or azalea (55%, 75%)",
  ["The orange flowers sit almost only on the outline, with none inside.",
   "On the third the outline climbs in steps with a low lobe, like two bushes pushed together.",
   "The bottom is a flat near-black line; a dark arch inside the middle one reads as a hole."],
  "Rich greens and rounded layered masses, light at the top to dark at the foot. One reviewer's best leaf shading in the set."),
 "gorse": ([5.5, 5.0], "a shrub with yellow flower spikes: goldenrod, broom (70%, 65%)",
  ["The flower spikes are stiff bars of one width with no taper, like sticks laid on the leaf.",
   "The third has few spikes with empty stretches between, and looks unfinished beside the first.",
   "Under them the leaf is a dark mass on a near-black band, cut flat at the base."],
  "A dark shaded base, a ragged believable outline, and a yellow that carries."),
 "rabbitbrush": ([5.0, 4.5], "a yellow-flowered shrub: rabbitbrush, broom (55%, 55%)",
  ["The stems at the foot are a fan of straight, evenly spaced lines, like a whisk or a broom.",
   "The leaf is one even pale speckle with no light and shade, and its edge melts into the colour of the ground.",
   "The flowers are dabs of one size sprinkled evenly, not in clusters."],
  "Rounded outlines that differ believably from bush to bush."),
 "mountain-pine": ([4.5, 5.0], "a cloud-pruned tree, pine or juniper, like a bonsai (60%, 55%)",
  ["Pads of needles float on short stalks that join nothing.",
   "The branches are saturated red-brown with kinks and no taper, splayed from one point: coral, spider legs.",
   "Dark green pads on mid-green ground with little between them in tone, all of one size and spacing."],
  "The wide low spread of the stems reads clearly and differs between the three."),
 "bramble": ([5.0, 5.5], "a bramble or wild rose thicket (65%, 60%)",
  ["The canes are thin lines like wire, partly bare, with flowers threaded on like beads.",
   "The lower mass is stacked arcs of one width, like shingles, unrelated to the canes above.",
   "The flowers are specks of two or three pixels, only along the top."],
  "A low wide sprawl with canes breaking the top edge, on strong dark mounds."),
 "rock-granite": ([6.5, 6.0], "pale granite or sandstone boulders and tors (90%, 85%)",
  ["The big formations are rounded pillows with a dark band of one width between each: stacked loaves.",
   "The same fine speckle on every face at every size, so scale does not read; the small stones are plain domes.",
   "The perched boulder sits on its stones with no shadow where they meet."],
  "A clear run of sizes from pebble to tor, and the same light on all of them."),
 "rock-limestone": ([6.0, 6.0], "pale limestone boulders and standing pillars (75%, 85%)",
  ["The small slabs have flat tops and square sides: loaves, blocks of cheese.",
   "The flutes on the standing blocks are straight even lines nearly the full height, like ruler marks.",
   "In one outcrop the blocks are lit from different sides and their tops are level: stacked crates."],
  "The pillar groups have readable planes, warm cream against cool grey shade."),
 "boulder": ([7.0, 7.0], "large weathered boulders (90%, 90%)",
  ["The smaller stone in front looks pasted on: hard straight edges, and no shadow where it meets the boulder.",
   "The shading is hard-edged blotches of one size everywhere; a near-black notch on two of them reads as a hole.",
   "The eight share one outline, a dome leaning right; the pebbles at the foot are identical beads."],
  "Wide planes of light and shade give solid mass: the best of its set for both reviewers. Neither named the cracks."),
 "rock-sandstone": ([5.5, 6.5], "layered sandstone: hoodoos and bedded outcrops (80%, 90%)",
  ["The hoodoos are four or five like lenses with an even dark groove between each: a stack of pancakes.",
   "A few dark slanting streaks at the right edge of one outcrop read as stray hairs.",
   "A small block outlined by a dark seam on one outcrop looks pasted on."],
  "The fine level bedding and warm sand colour read as sandstone at every size."),
 "umbel": ([5.5, 5.0], "an umbellifer: Queen Anne's lace, yarrow (80%, 80%)",
  ["Each head is a flat white disc with a hard straight lower edge: a mushroom cap, a plate.",
   "On one plant three heads stand one over another like a cake stand.",
   "The stems are single-pixel lines that fade into the grass."],
  "The tuft of grass under it: a good range of greens, and blades that fan out naturally."),
}
PREV8 = {k: round(sum(K[k][2]) / 2, 2) for k in K8}
for k, (sc, took, defects, works) in K8.items():
    K[k] = (K[k][0], K[k][1], sc, took, defects, works)
COLUMN = " The first try stood with its top cut off flat at the top of the picture, which the first pair of reviewers caught: I had fitted an upright plume by its thickness and not its length. That is mended, and the score here is the second pair's, for the mended drawing."
R8 = {
 "fan-palm": "Changed on your note. The long-stalked fans now stand in front on pale stalks that are drawn from the top of the trunk to the heart of each fan; none hangs in the air. Nothing else was moved.",
 "joshua-tree": "Put back on your note. This is the first drawing, with the smaller heads, pixel for pixel; the picture above it is the redraw you liked less.",
 "baobab": "Redrawn on your note. The trunk is three or four stems grown into one: each shows as a swelling on the trunk and goes on up as a limb, so no limb is joined on. The skin is wrinkled where it was smooth, and there is a root either side of the foot. It was live when you sent it back, so this drawing is what the branch's world shows now; if you would rather Vista's old baobab stood in until you are happy with this one, say so in your note.",
 "tree-fern": "Redrawn on your note. Six or seven fronds on bare stalks with sky between them, two or three dimmer ones behind, and rolled young fronds in the heart. No frond lies over the middle, which is what made the green mass. The reviewers like it no better than the last one (6 against 6.75): they now fault the leaflets as combs. It was live when you sent it back, so this drawing is what the branch's world shows now.",
 "juniper": "Redrawn on your note that trees like this are a green mass on a stick. It is a gnarled tree now: a twisted trunk, limbs that climb, and pads of leaf on them with sky between. Neither reviewer called it a mass or a column; both took it for a windswept pine or juniper.",
 "cypress": "Redrawn on the same note of yours: a few big upright plumes, each with a point of its own, where there were thirty small sprays." + COLUMN,
 "poplar": "Redrawn on your note about the trees of this build: a few big upright plumes, each with a point of its own, where there were many small sprays." + COLUMN,
 "umbel": "Put back on your note (\u201cRedrawn looks worse\u201d). This is the earlier drawing; the picture above it is the redraw. The kind was live in the redraw, so the branch's world now shows this one.",
 "boulder": "Changed on your note about the cracks. A hairline crack is now a tone or two darker than the face it crosses (it was near-black whatever the face), and a break cut into a stone is shallower, so neither stands darker than the stone's other lines. Compare the two pictures: the dark strokes on the lit faces are what changed. The same change is on every rock.",
 "gorse": "Rebuilt after you sent it back. A low dark body with thirteen to sixteen upright shoots in two ranks, each tapering to a point, and flower packed along the upper part of some of them: thickly on the first drawing, thinly on the third. The first pair of reviewers saw the spikes as broken and jagged (4.5 and 4); I redrew the spikes, and the score is the second pair's.",
 "bramble": "Rebuilt after you sent it back. Two low heaps with seven to nine long canes arching over them, leaves either side of each cane, and small flowers toward the cane ends, smaller and less white than before. After the first pair of reviewers I lowered the canes onto the heap; the score is the second pair's.",
 "mastic": "Rebuilt. Short crooked stems that fork, a dense roof of leaf in three shells with shade behind it, a second lower mound beside it, and red berries in tight bunches.",
 "dwarf-birch": "Rebuilt as an open twiggy shrub: seven to nine dark wiry branches that run low and then turn up, with small leaf tufts on side twigs. Its leaf in the world is a little darker and less yellow than before. After the reviewers saw it I filled the smallest shut-in gaps in the leaf, which were the dark ring marks they called glitches (about 80 pixels a drawing at this size); nothing else moved.",
 "lantana": "Rebuilt. A tall mound and a lower one, long leafy shoots reaching out of them, and a pair of orange flower heads at the end of each shoot.",
 "rabbitbrush": "Rebuilt. Two dozen slender stems from a narrow foot, bare below and leafy above, each ending in a domed head of yellow florets. After the first pair of reviewers (5 and 5) I took off the stray outer stems and varied the heads; the second pair liked it no better.",
 "mountain-pine": "Rebuilt twice. The first build, a bowl of leaf on stems along the ground, got 4 and 3. This one is a low pine of five or six stout stems that lean out and curve up, with level pads of needles in tiers.",
 "rock-granite": "Changed. The erratic is a great round boulder resting on two stones (the first pair of reviewers called my first try a mushroom cap; the stones under it are wider now). The speckle is lighter and lies in drifts instead of evenly. Cracks are lighter, as on every rock. The score is the second pair's.",
 "rock-limestone": "Changed. The flutes differ in length and spacing; the outcrop's blocks are of unequal width and height, with tilted tops and leaning sides; the stone is a shade deeper so that it is less washed out. Cracks are lighter, as on every rock.",
}
R4 = {**R4, **R8}
CRACK = "On your note on the boulder (\u201cSome cracks here and in some other rock sprites are too dark unlike the other cracks, they stand out a bit too much\u201d) I made the cracks lighter on every rock: a hairline is a tone or two darker than the face it crosses, where it was near-black whatever the face, and a break cut into a stone is shallower. "
SEEN = "The picture above the close-up is the drawing you approved."
TWEAK = {
 "outcrop": CRACK + SEEN,
 "rubble": CRACK + SEEN + " The proposal below is drawn with the lighter cracks too.",
 "erratic": CRACK + SEEN + " The proposal below is drawn with the lighter cracks too.",
 "rock-basalt": CRACK + "On this card it shows on the boulders only (the fourth row); the other five rows are pixel for pixel what you approved. " + SEEN,
 "rock-shale": CRACK + "On this card it shows on the slab, boulder, erratic and outcrop rows; the stone and rubble rows are pixel for pixel what you approved. " + SEEN,
 "rock-sandstone": CRACK + "On this card it shows on the slab, boulder and outcrop rows; the other three are pixel for pixel what you approved. " + SEEN + " I showed this card to the reviewers again as a yardstick: 5.5 and 6.5, where an earlier pair gave the drawing you approved 7 and 7. The faults they name are on the card and none is about cracks, so I put the difference down to the reviewers and not the change; but look at the pair of pictures yourself.",
 "stone": CRACK + "The reviewers have not seen it since: the score is for the drawing above.",
 "slab": CRACK + "The reviewers have not seen it since: the score is for the drawing above.",
}
YARD = {"lavender": "No change to the drawing you approved. Shown to this round's reviewers again as a yardstick, it got 6 and 5 (7 and 7 in round 7): the same drawing can move a point or two between pairs of reviewers, which is worth keeping in mind when reading every score here.",
        "thornbush": "No change to the drawing you approved. Shown to this round's reviewers again as a yardstick, it got 7 and 6.5 from one pair and 6 and 6 from another (7 and 7 in round 7).",
        "acacia": "No change to the drawing you approved. Shown to this round's reviewers again as a yardstick, it got 8 and 7.5 from one pair and 7.5 from both of another."}
WORLD = {**WORLD, **YARD}
BEST = "By the rule you left me (two blind reviewers averaging 6 or more goes live; under 6 gets another pass): "
JUDGED = {k: v for k, v in JUDGED.items() if k not in ("tree-fern", "outcrop", "boulder", "baobab", "umbel", "birch", "joshua-tree", "juniper")}
JUDGED.update({
 "fan-palm": ("live", "You wrote \u201cFix floating fans then I think it's good to go\u201d. The fans are on stalks, two blind reviewers of the fixed drawing reported no floating fan, and it passed its world checks, so it is in the branch's world. They scored it 6 and 5.5, the same as before, for faults you had not named: the four are near copies of each other, and the pale top fans look pasted on. Those are first on its list if you want more from it."),
 "mastic": ("live", BEST + "7 and 6, up from 5 and 5. Both reviewers took it for a spreading tree and not a bush. At 1 to 2.5 m among scrub I think that reads right in the world, but it is the thing to look at. Measured against the generic bush that stood in for it, it covers the same area and is darker (brightness 86 against 102 at 12 px)."),
 "dwarf-birch": ("live", BEST + "6.5 and 6, up from 4 and 4. An open shrub with air in it at last. It is a fifth bigger in area and a little brighter (114 against 106 at 12 px) than the generic bush that stood in for it."),
 "lantana": ("live", BEST + "6 and 7 (6 and 6 before). The flowers sit mostly on the outline, which is the next thing to mend. Against the generic bush that stood in for it, it is a quarter bigger in area far away and nearly half as big again close to, and about as bright."),
 "rock-granite": ("live", BEST + "6.5 and 6, up from 6 and 5, every kind of rock in this stone. The tor still reads as stacked loaves and the speckle is the same at every size: those are next."),
 "rock-limestone": ("live", BEST + "6 and 6, up from 5 and 6, every kind of rock in this stone. Right on the line. The small slabs are too square and the flutes too ruled: those are next."),
 "rabbitbrush": ("again", BEST + "5 and 4.5 after two tries this round. The whisk of stems at the foot and the flat pale leaf are the faults; it needs a body with light and shade under the flowers. The walk check also flags one of its three drawings (it comes out 3% shorter at two changes of size), to mend in the same pass. Not in the world."),
 "mountain-pine": ("again", BEST + "4.5 and 5 after two rebuilds. Pads that float, branches too red, and too little tone between it and its ground. Not in the world."),
 "cypress": ("again", BEST + "4 and 4, the lowest card here. The plumes gave it points but not a spire: it has no foot, one drawing forks at the ground, and the lower third is near-black. It needs a build of its own. Not in the world."),
 "poplar": ("again", BEST + "5.5 and 6, up from 5 and 4.5: just under the line. The column reads and is told from the cypress at once; it stands on a pin of a trunk and has no clumps inside. Not in the world."),
 "pricklypear": ("live", "Unchanged, and still live on my earlier call (8 and 7.5 from its reviewers). Your note on it, that the shading is smoother than the others and may not sit with them, is answered by the proposal under the pictures: take it or keep this one there."),
})
JSTAT = {"fan-palm": "Live on your word"}
JHEAD = {"fan-palm": "On your word: it is live. "}
REC8 = {
 "joshua-tree": ("live", "6.5 from both, over my line, and it is the drawing you said was better. I have not put it in the world because you were not sure of it."),
 "juniper": ("live", "7 from both, up from 4.5 and 4. Not in the world until you say, since the note was yours."),
 "baobab": ("live", "7.5 and 7, up from 6.5 and 6; both knew it at 85%. The roots are the weak part now."),
 "boulder": ("live", "7 from both, and neither named the cracks. It is in the world in this drawing."),
 "umbel": ("again", "5.5 and 5 for the drawing you preferred, under my line. I left it in the world because you preferred it to the one that was there. I would give it another pass that keeps this build and mends the plate-like heads; say drop if you would rather it left the world meanwhile."),
 "gorse": ("again", "5.5 and 5 after two tries. You sent the last one back without a note, so if this is nearer what you want, or further, a word on what you are after would help most. Not in the world."),
 "bramble": ("again", "5 and 5.5 after two tries. As with the gorse, you left no note: a word on what you want from it would help most. Not in the world."),
}
BUILT8 = {"gorse": "A dark spiny bush of upright shoots in yellow flower.", "mastic": "A dense evergreen bush on short forking stems, with red berries.",
          "rabbitbrush": "A pale grey-green bush of slender stems with yellow heads on top.", "dwarf-birch": "A low open shrub of wiry branches with small leaf tufts.",
          "mountain-pine": "A low pine of several leaning stems with pads of needles.", "bramble": "Low heaps of leaf with arching canes in flower.",
          "lantana": "A bright green mound with shoots ending in orange flower heads."}
for k, b in BUILT8.items():
    NEW[k] = (NEW[k][0].replace(BUILT[k], b),) + NEW[k][1:]
    assert b in NEW[k][0]
NEW["rock-granite"] = (NEW["rock-granite"][0].replace("an egg-shaped erratic", "a perched erratic"),) + NEW["rock-granite"][1:]
D8 = ("fan-palm", "joshua-tree", "baobab", "tree-fern", "juniper", "cypress", "poplar", "umbel", "boulder", "gorse", "bramble", "mastic", "dwarf-birch", "lantana", "rabbitbrush", "mountain-pine", "rock-granite", "rock-limestone")
DRAWN.update({k: 8 for k in D8})
SCORED.update({k: 8 for k in K8})
assert set(D8) == set(R8) and set(D8) <= set(K8)
# ---- Round 9 (18 Dec, on the owner's round 8 verdicts and notes) ----
ROUND = {"n": 9, "date": "18 Dec 2026", "note": "Round 9, on your round 8 notes. Done as you said: the fan palm is the original drawing again, the prickly pear keeps its original shading, and the Joshua tree and juniper are live. Six cards are redrawn and open again at the top: tree fern (the fern bush's own fronds, on a trunk), mastic (no longer lopsided), cypress, poplar, gorse and umbel. Bramble, rabbitbrush and mountain pine are not touched this round and are not live. Your other round 8 approvals stand as you left them."}
K9 = {
 "tree-fern": ([6.5, 6.5], "a tree fern (80%, 85%)",
  ["The head sits on the trunk like a hat: no frond bases and no skirt of old fronds where they meet.",
   "The leaflets are evenly spaced teeth, so the frond edges look like combs.",
   "The four are alike, each on the same root mound; the first has a notch where trunk meets head."],
  "Arching fronds, light on top and dark below, give the head real depth; it is clearly a fern's."),
 "gorse": ([6.0, 6.0], "a yellow-flowered shrub: broom or gorse (65%, 55%)",
  ["The flowers are flat squares of one yellow in chains, like confetti laid on top.",
   "The leaf is a muddy olive that sinks into a dark band in its lower half.",
   "The base is a nearly straight cut on every drawing."],
  "The flowers follow the upright shoots, which gives it a clear habit; the three outlines differ."),
 "umbel": ([5.5, 6.0], "an umbellifer: cow parsley, Queen Anne's lace, yarrow (75%, 70%)",
  ["The base is a tuft of grass blades and not the plant's own ferny leaves, so it reads as flowers stuck in grass.",
   "The heads are flat and much of a size; the rays and the small clusters are hard to see.",
   "The stems are single-pixel lines with stiff bends."],
  "Tall stems arching out with flat heads at different heights: light and airy, a meadow plant."),
 "mastic": ([6.5, 6.0], "a spreading evergreen tree with red fruit: strawberry tree, pomegranate, live oak (40%, 40%)",
  ["The leaf comes to the ground at both sides and the stems show only in an arch in the middle: a hedge with a doorway.",
   "The berries are scattered specks of two to five pixels that read as noise, and do not get smaller with the bush.",
   "The three are much alike: the same half dome, the same shelves of leaf."],
  "Shelves of leaf, light on top and nearly black beneath, with dark plum stems forking in the hollow: real depth."),
 "cypress": ([5.5, 5.5], "an Italian cypress (90%, 90%)",
  ["At the two smallest sizes it is a flat-topped bar: a post, not a tree.",
   "The four are nearly copies of each other, and the top is a blunt frayed knob where it wants a long point.",
   "Ragged single-pixel edges, and black specks in lines down the middle that read as holes."],
  "The tall narrow column in dark cool greens is unmistakable; both knew it at 90%."),
 "poplar": ([6.0, 6.0], "a Lombardy poplar or a columnar conifer (50%, 35%)",
  ["At the smallest size it is a stubby flat-topped block.",
   "The tips fray into pale wisps of a pixel or two.",
   "The flared feet differ in weight from tree to tree, and the crown cuts in sharply above them."],
  "Bright layered yellow-greens with dark clefts give it volume, and each of the four has its own lean and bulge."),
}
PREV9 = {k: round(sum(K[k][2]) / 2, 2) for k in K9}
for k, (sc, took, defects, works) in K9.items():
    K[k] = (K[k][0], K[k][1], sc, took, defects, works)
PREV8 = {**PREV8, **PREV9}
TWICE = " Two pairs of reviewers saw it this round: the first pair's faults were mended once, and the score is the second pair's, for the drawing shown."
R9 = {
 "tree-fern": "Redrawn on your note (\u201cFern bush was fine, not sure what the struggle is here\u201d). The head is now the fern bush you approved, set on the trunk: the same fronds, from one point, the outer ones arching over and down, two young ones standing in front. The trunk is a little shorter to give the head room. I should have done this the first time. It was live when you sent it back, so this drawing is what the branch's world shows now.",
 "mastic": "Changed on your note (\u201cIs it supposed to be this lopsided? If not fix.\u201d). It was not meant to be: the dome stood off to one side of its stems, with a low mound on one side only. The dome now sits over its stems with a low mound either side, and the stems show in a narrow hollow between them. It is live, so this drawing is what the branch's world shows now." + TWICE + " The first pair gave it 5.5 and 5.5 with the mounds set wide apart, which they saw as a cave.",
 "cypress": "Redrawn after you sent it back. A new build for the column trees: rows of short upswept tufts that overlap like the scales of a cone, round a dark core, on a short flared stem. The plumes before were each half the tree tall, which made the streaks, the ragged sides and the forked foot. It is lit from the side as a column and is full nearly to the ground." + TWICE + " The first pair gave it 5 and 5.5, for a peg of a trunk and no lit side.",
 "poplar": "Redrawn after you sent it back, on the same new build as the cypress: rows of short upswept tufts swept up and a little out, a spindle widest a third of the way up, on a short flared trunk." + TWICE + " Between the two pairs only the foot changed (it was a plain block); the first pair gave it 6 and 6.5.",
 "gorse": "Redrawn after you sent it back. The flower is now a knot of small blossoms on each spray of a shoot's upper part, with leaf showing between the knots; before, it was packed along each shoot as thick as the shoot, which drew yellow bars laid on the bush. Every shoot carries at least a few blossoms, and the body is a little less dark.",
 "umbel": "Redrawn after you sent it back. I kept the lightness of the drawing you preferred and changed the heads: each is five to seven small clusters, one at the end of each ray, along a shallow dome, so the top and the underside are both scalloped and nothing is a flat plate. Heads stand side by side at stepped heights and tip the way their stems lean; the stems are a tone darker. The kind is live, so this drawing is what the branch's world shows now.",
}
R4 = {**R4, **R9}
TWEAK = {**TWEAK, "fan-palm": "Put back on your note (\u201cIf fans were not floating not sure why you changed anything. The pale stalks look worse, revert to original and then good to go.\u201d). This is the original drawing again, pixel for pixel (checked by hash against the round 7 code); the picture above it is the one with the pale stalks. You were right that nothing was floating: I changed a drawing to mend a fault it did not have."}
WORLD = {**WORLD,
 "dwarf-birch": "Your question (\u201cI assume the gaps between the branches at the base are on purpose. If not fix.\u201d): yes, on purpose. It is several stems, each rising from the ground by itself, and the gaps are the ground seen between them. Nothing was changed.",
 "pricklypear": "As you said (\u201cLet's go with original shading, new shading is worse\u201d): the proposal is withdrawn and this drawing stays. Nothing was changed.",
 "joshua-tree": "Approved by you in round 8 and in the world since then.",
 "juniper": "Approved by you in round 8 and in the world since then."}
for k in ("dwarf-birch", "pricklypear"):  # his question and his decision are answered first on the card
    R4[k] = WORLD[k]
TWEAK_SINCE = {"fan-palm": 8}
PROPOSAL.pop("pricklypear", None)
JUDGED = {k: v for k, v in JUDGED.items() if k not in ("fan-palm", "mastic", "dwarf-birch", "lantana", "rock-granite", "rock-limestone", "pricklypear", "cypress", "poplar")}
JUDGED.update({
 "rabbitbrush": ("again", "Not touched this round. " + JUDGED["rabbitbrush"][1]),
 "mountain-pine": ("again", "Not touched this round. " + JUDGED["mountain-pine"][1]),
})
JSTAT = {}
JHEAD = {}
REC8 = {
 "tree-fern": ("live", "6.5 from both (5.5 and 6.5 for the last one). It is the fern you approved, on a trunk. In the world already."),
 "mastic": ("live", "6.5 and 6 for the drawing shown, over my line, so I have left it in the world. Both reviewers still take it for a tree and not a bush, and both name the hollow where the stems show; say if you would rather it were shut to the ground."),
 "gorse": ("live", "6 from both, on my line, up from 5.5 and 5. Not in the world until you say, since you sent the last two back."),
 "poplar": ("live", "6 from both pairs (5.5 and 6 for the last one). Not in the world until you say."),
 "umbel": ("again", "5.5 and 6: just under my line, a little better than the drawing you preferred (5.5 and 5). It is in the world, as that one was. The reviewers' first fault now is the grass at its foot, which is the same tuft as before. Your call."),
 "cypress": ("again", "5.5 from both, up from 4 and 4 but still under my line. The column is right and both knew it at 90%; the faults left are a blunt top, four trees too alike, and a bar at the smallest sizes. Not in the world."),
 "bramble": ("again", "Not touched this round: 5 and 5.5. You left no verdict on it in round 8. Not in the world."),
}
BUILT9 = {"mastic": "A dense evergreen bush, a dome over short forking stems, with red berries."}
for k, b in BUILT9.items():
    NEW[k] = (NEW[k][0].replace(BUILT8[k], b),) + NEW[k][1:]
    assert b in NEW[k][0]
D9 = ("tree-fern", "mastic", "cypress", "poplar", "gorse", "umbel")
DRAWN.update({k: 9 for k in D9})
SCORED.update({k: 9 for k in K9})
BEFORE.update({k: 8 for k in D9 + ("fan-palm",)})
assert set(D9) == set(R9) == set(K9)

# ---- Round 10 (18 Dec, on the owner's round 9 verdicts and notes) ----
ROUND = {"n": 10, "date": "18 Dec 2026", "note": "Round 10, on your round 9 notes. Seven cards are redrawn and open again: tree fern (its fronds on bare stalks, as you said), poplar and cypress (rebuilt to look nicer: clumps with light and shade, a lit side, a point on top), and the four that were under my line and that you left to me: rabbitbrush, mountain pine, bramble and the umbel. Mastic is live on your word. Gorse is not changed and still waits for your word. Nothing else has changed since round 9. Batch 2 bushes come after these."}
K10 = {
 "tree-fern": ([7.0, 6.5], "a tree fern (80%, 75%)",
  ["The trunk is smooth, curved and swells at the foot like a palm's; a tree fern's is straighter and shaggy.",
   "The head is flat on top: every frond springs from one level, with no young fronds rising in the middle.",
   "The leaflets are short upright ticks whichever way the frond points, so the drooping fronds look like combs."],
  "The fronds: their small leaflets and the light-to-dark layering are the best detail in the set, and each tree has its own lean."),
 "umbel": ([6.5, 6.0], "Queen Anne's lace or wild carrot (75%, 70%)",
  ["The leaves at the foot still read as grass blades, stiff and spiky, more than as cut, lacy leaves.",
   "The heads are flat white patches with only a hint of rays; one in the second drawing is a pom-pom.",
   "The stems are single-pixel lines with stiff bends."],
  "Tall airy stems with flat white heads over a low tuft: a meadow flower at a glance, unlike anything else here."),
 "poplar": ([5.0, 5.5], "a Lombardy poplar (60%, 75%)",
  ["Dark green blotches sit inside the crowns at random (the middle of the third, the right of the first two) and read as stains, not shade; no one lit side.",
   "The fourth tree's top is broken: pale square blocks stand out at its upper right as if pasted on.",
   "At the smallest size it is a small green rectangle, a post; the trunks are short square stubs."],
  "Fresh yellow-green and a leafy, brushy texture set it apart from the dark evergreens; the four outlines differ."),
 "cypress": ([5.5, 6.0], "an Italian cypress (85%, 70%)",
  ["Dark speckle from top to bottom and no clear lit side, so the column reads as a flat strip and not a round form.",
   "The four are nearly the same spindle, each with a ragged one-pixel tip.",
   "The trunks are the same small square block under each; at the smallest size it is a squat dark lump."],
  "The narrow dense flame in dark cool greens reads at once as a column of evergreen."),
 "rabbitbrush": ([6.0, 6.5], "a yellow-flowered shrub: gorse, broom, perhaps rabbitbrush (50%, 45%)",
  ["The top flowers stand on thin bare stalks above the dome and look pinned on.",
   "The dome is built of curved dark bands, strongest low down, that read as combed grass more than as twigs and leaf.",
   "The grey-green leaf is close to its ground in tone, so the outline is soft at the sides."],
  "A round dome with a sunlit top and a dark foot; the yellow gathers toward the top and names it at once."),
 "mountain-pine": ([4.5, 5.0], "a low spreading evergreen: juniper, yew, mugo pine (40%, 45%)",
  ["No readable structure: sprays, clumps and the main masses cannot be told apart, and the dark gaps look like tears.",
   "The leaf is close to its ground in tone, so the top and the sides lose their outline.",
   "The pale shoot ends along the top read as noise, and the dark strip along the foot as a cut band."],
  "The low, wide, heavy outline is its own and sits well on the ground."),
 "bramble": ([6.0, 5.5], "a bramble or wild rose in flower (55%, 45%)",
  ["The dark red canes at the upper left are short sticks that do not run back into the bush.",
   "The flowers are flat pale blobs with no centres, crowded at the top left of two drawings and thin elsewhere.",
   "Under the flowers the leaf is the same level banding as the other mounds, cut off flat at the foot."],
  "White flowers on dark green are a clear focus, and the long low arching outline suits a scrambler."),
}
PREV10 = {k: round(sum(K[k][2]) / 2, 2) for k in K10}
for k, (sc, took, defects, works) in K10.items():
    K[k] = (K[k][0], K[k][1], sc, took, defects, works)
PREV8 = {**PREV8, **PREV10}
FOUR = " Four pairs of reviewers saw it this round, three more than the one review your rule gives a round: I mended the first pair's faults, then a fault the walk check found, then the light. The score is the last pair's, for the drawing shown."
TWICE10 = " Two pairs of reviewers saw it this round: the first pair's faults were mended once, and the score is for the drawing shown."
R10 = {
 "tree-fern": "Redrawn on your note (\u201cNevermind the leaves do need stalks. Keep trying\u201d). The fronds are the fern bush's still, and each now stands on a bare stalk for the first fifth of its length before the leaflets begin; they are a tenth longer and arch over further, so the stalks show under the head. It was live when you sent it back, so this drawing is what the branch's world shows now.",
 "poplar": "Redrawn on your note (\u201cMake it look nicer\u201d). Built again as the fir is built: tiers of leafy clumps up one leader, every clump swept upward, each with a light top and a shaded underside, on a short plain trunk; lit from the left as one column, and coming to a point at every size. The two builds you sent back stood long thin sprays on end, which the painter turns to speckle. I have to tell you the blind reviewers do not find this one nicer: 5 and 5.5, against 6 and 6 for the drawing you sent back. They like its colour and texture and fault its light, as above." + FOUR + " The earlier pairs gave it 6 and 5.5, then 6 and 5, then 5 and 5.",
 "cypress": "Redrawn on your note (\u201cSimilar with poplar make it look nicer\u201d). The same new build as the poplar: tiers of small dense clumps swept steeply up one leader, a narrow flame on a short plain trunk, lit from the left as one column, with a point on top at every size. The reviewers score it as they did the one you sent back: 5.5 and 6, against 5.5 and 5.5." + FOUR + " The earlier pairs gave it 5.5 and 6, then 5.5 and 5.5, then 6 and 5.5.",
 "rabbitbrush": "Redrawn: you left it to me and it was under my line (5 and 4.5). The third build. The two before were stems from one foot with leaf up them, which the reviewers saw as a whisk on a handle. This one is a full round dome of grey-green sprays, shut to the ground, with fine upright shoot ends round its top and flat-topped heads of yellow florets over the top and on its face. Its leaf is a little darker and greener than before (it was the tone of its ground)." + TWICE10 + " The first pair gave it 6 and 5.5, for flowers on the top edge only and stubs of stem under it.",
 "mountain-pine": "Redrawn: you left it to me and it was under my line (4.5 and 5). The third build: a dense low mound of dark needles, a main mound and a lower one at its side, bristling with upturned shoot ends. It is still under my line, and by more than any other card." + TWICE10 + " The first pair gave it 4.5 and 4.5 for being muddy, with black streaks; I made the shade one tone and the leaf lighter, and the second pair then lost its outline against the ground. It needs a different idea, not another adjustment.",
 "bramble": "Changed: you left no verdict on it and it was under my line (5 and 5.5). The blossoms are bigger and in bunches of four to seven, on the heaps as well as the canes; the canes are stouter and the heaps are of smaller, more tilted sprays.",
 "umbel": "Changed: you left no verdict on the round 9 drawing and it was just under my line (5.5 and 6). The reviewers' first fault was the grass at its foot, so it now has its own leaves there: four or five arching ribs with short leaflets either side, and half the grass. The heads are as they were. The kind is live, so this drawing is what the branch's world shows now.",
}
R4 = {**R4, **R10}
WORLD = {**WORLD, "mastic": "Approved by you in round 9 and in the world since then."}
JUDGED = {k: v for k, v in JUDGED.items() if k not in ("rabbitbrush", "mountain-pine")}
REC8 = {
 "tree-fern": ("live", "7 and 6.5, its best yet (6.5 and 6.5 for the last one). In the world already."),
 "umbel": ("live", "6.5 and 6, over my line for the first time (5.5 and 6 before). In the world already, as the last one was."),
 "rabbitbrush": ("live", "6 and 6.5 for the drawing shown, up from 5 and 4.5. Not in the world until you say."),
 "poplar": ("again", "5 and 5.5: under my line, and under the 6 and 6 of the drawing you sent back. I changed it four times this round and the score did not rise, so adjusting it further is not the way. What every reviewer names is the light: the painter shades each clump by itself, and on a narrow column of small clumps that makes blotches. Next I would paint a column tree's light as one form first, with the clumps only as texture on it. Tell me if you see it differently. Not in the world."),
 "cypress": ("again", "5.5 and 6: just under my line, the same as the one you sent back. The same fault as the poplar and the same next step. Not in the world."),
 "bramble": ("again", "6 and 5.5: just under my line, up from 5 and 5.5. The fault to mend next is the canes, which do not join the bush. Not in the world."),
 "mountain-pine": ("again", "4.5 and 5, no better than the last one. I would start it again from a different idea (fewer, larger clumps of needles with clear light on each). Not in the world."),
 "gorse": ("live", "Not changed this round: 6 from both, on my line. You left no verdict on it in round 9. Not in the world until you say, since you sent the two before it back."),
}
BUILT10 = {
 "rabbitbrush": "A round grey-green dome, shut to the ground, with flat heads of yellow florets over its top.",
 "mountain-pine": "A dense low mound of dark needles, bristling with upturned shoot ends.",
}
for k, b in BUILT10.items():
    NEW[k] = (NEW[k][0].replace(BUILT8[k], b),) + NEW[k][1:]
    assert b in NEW[k][0]
D10 = ("tree-fern", "poplar", "cypress", "rabbitbrush", "mountain-pine", "bramble", "umbel")
DRAWN.update({k: 10 for k in D10})
SCORED.update({k: 10 for k in K10})
BEFORE.update({k: 9 for k in ("tree-fern", "poplar", "cypress", "umbel")})
BEFORE.update({k: 8 for k in ("rabbitbrush", "mountain-pine", "bramble")})
assert set(D10) == set(R10) == set(K10)

# ---- Round 11 (19 Dec, on the owner's round 10 verdicts) ----
ROUND = {"n": 11, "date": "19 Dec 2026", "note": "Round 11, on your round 10 verdicts. Done as you said: gorse and rabbitbrush are live, and the tree fern and umbel stay live as redrawn. You left no verdict on poplar, cypress, bramble and mountain pine, the four I had recommended another pass for, so I took that as agreement: those four are redrawn and open again at the top. One pair of reviewers saw them, once, and nothing was changed afterwards. None of the four reaches my line. Nothing else has changed since round 10."}
K11 = {
 "poplar": ([6.0, 5.5], "a Lombardy poplar (70%, 55%)",
  ["The pale yellow-green flecks are scattered over the whole crown and do not follow the form, so it reads as speckled more than as lit from one side.",
   "The tips of the first and fourth are ragged hooks that flag off to the right, like damage.",
   "The trunks are short dark blocks under the leaf with no flare; at the smallest size it is a flat-topped green box."],
  "A fresh bright palette and a tall narrow spindle, each tree with its own outline: clearly not one of the dark evergreens."),
 "cypress": ([5.0, 6.5], "an Italian cypress (75%, 85%)",
  ["The four are nearly the same narrow spindle: the same width, height and taper.",
   "Both sides are sawtoothed with one-pixel jags and stray pixels that read as noise, not tufts.",
   "A low-contrast olive with little difference between its light side and its shade side; at the smallest size the pair read as cacti or posts."],
  "A strong, unmistakable narrow flame that tapers to a convincing point."),
 "bramble": ([5.5, 6.0], "a wild rose or bramble in flower (60%, 60%)",
  ["The flowers are flat pale clumps crowded along the top, like stickers or tufts of cotton, with no petals or shading.",
   "The red canes still show only as thin broken lines near the top and do not run into the body.",
   "The body is the same banded mound with a hard dark band along its foot; its right half fades to dark mush."],
  "The arching mound with canes and blossom on top has a clear character of its own."),
 "mountain-pine": ([4.5, 4.5], "a low dense evergreen shrub: boxwood, yew, a trunkless live oak (55%, 40%)",
  ["The dome is stacked in level pancake bands, like ledges of cloud; it reads as stamped and shows no branches or growth.",
   "Near-black blocks at the ends and on the right flank read as holes, and a flat near-black strip runs along the whole foot.",
   "The greens are close together and close to the ground's, so the forms blur; the smallest are grey-green lumps that could be rocks."],
  "The layered dome and the light from above are believable at a glance, and the palette is calm."),
}
PREV11 = {k: round(sum(K[k][2]) / 2, 2) for k in K11}
for k, (sc, took, defects, works) in K11.items():
    K[k] = (K[k][0], K[k][1], sc, took, defects, works)
PREV8 = {**PREV8, **PREV11}
ONCE = " One pair of reviewers saw this drawing, once; nothing was changed afterwards."
R11 = {
 "poplar": "Redrawn again (you left no verdict in round 10 and I had recommended another pass). The shapes are the round 10 ones; what is new is the light. It is now painted as one form after the clumps are done: brightest a third of the way in from the left, a core of shade past the middle, a little light back at the right edge, with the clumps kept at under half strength as texture. Round 10's dark blotches came from each clump being lit by itself. To my eye this has the lit side the last one lacked; the reviewers moved from 5 and 5.5 to 6 and 5.5, and one still calls the light speckled." + ONCE,
 "cypress": "Redrawn again, with the same change as the poplar: the light painted as one form across the column, the clumps as texture on it. The shapes are the round 10 ones. The reviewers split: 5 and 6.5, against 5.5 and 6 for the last one." + ONCE,
 "mountain-pine": "Redrawn again, a fourth build, from the different idea I said it needed: few large round tufts (the brush of needles on each branch end) in three rows round the dome and a skirt along the ground, each with its own light top and shaded underside, over a dark mass. Nothing stands up out of it and no stems show. The reviewers score it exactly as they did the last one, 4.5 and 4.5, and now fault the tufts as level bands." + ONCE,
 "bramble": "Changed again: three leaves in four now hang under their cane and one stands over, so that the cane runs in one piece along the top of its leaves. By turns over and under, it showed only as short sticks. The reviewers still see broken lines, and score it as before (5.5 and 6, against 6 and 5.5)." + ONCE,
}
R4 = {**R4, **R11}
WORLD = {**WORLD,
 "gorse": "Approved by you in round 10 and in the world since then.",
 "rabbitbrush": "Approved by you in round 10 and in the world since then.",
 "tree-fern": "Approved by you in round 10 as redrawn; in the world.",
 "umbel": "Approved by you in round 10 as redrawn; in the world."}
for _k in ("gorse", "rabbitbrush", "tree-fern", "umbel"):
    R4[_k] = WORLD[_k]
REC8 = {
 "poplar": ("again", "6 and 5.5: just under my line, where the drawing you first sent back was (6 and 6). I think this is the nicest of the three poplars I have shown you, because it has a lit side; the reviewers do not score it higher. I have now changed how the column trees are built and how they are lit, and the score has stayed between 5 and 6 throughout, so I do not expect another pass of the same kind to move it. If you like it, make it live; if not, tell me what you see wrong, which will help me more than their list. Not in the world."),
 "cypress": ("again", "5 and 6.5: on average just under my line, as it has been for three rounds. The same position as the poplar: say what you see, or take it. Not in the world."),
 "bramble": ("again", "5.5 and 6: just under my line and not moving (6 and 5.5 last round). The canes and the flat blossoms are what they name each time. Not in the world."),
 "mountain-pine": ("again", "4.5 and 4.5 after four builds; it has never passed 5. I think this build is the first that looks like a dwarf pine, but I have been wrong about this card before. Your choices: take it, send it back with what you see, or drop the kind, in which case the treeline keeps the generic bush that stands in for it now. Not in the world."),
}
BUILT11 = {"mountain-pine": "A low dome of large round tufts of dark needles, shut to the ground."}
for k, b in BUILT11.items():
    NEW[k] = (NEW[k][0].replace(BUILT10[k], b),) + NEW[k][1:]
    assert b in NEW[k][0]
D11 = ("poplar", "cypress", "mountain-pine", "bramble")
DRAWN.update({k: 11 for k in D11})
SCORED.update({k: 11 for k in K11})
BEFORE.update({k: 10 for k in D11})
assert set(D11) == set(R11) == set(K11)

def pic(path):
    w, h = Image.open(R + path).size
    return [path, w, h]

kinds = []
for i, k in enumerate(ORDER):
    name, fam, sc, took, defects, works = K[k][:6]
    after = R4.get(k) or WORLD.get(k) or (K[k][6] if len(K[k]) > 6 else "")
    cw, ch = Image.open(R + f"img/close-{k}.png").size
    sw, sh = Image.open(R + f"img/small-{k}.png").size
    kinds.append({"id": k, "name": name, "family": fam, "order": i, "scores": sc, "mean": round(sum(sc) / len(sc), 2), "took": took, "defects": defects, "works": works,
                  "prev": PREV8.get(k, PREV6.get(k, PREV5.get(k, PREV4.get(k, PREV.get(k))))),
                  "judged": JUDGED[k][0] if k in JUDGED else None, "judgeWhy": JUDGED[k][1] if k in JUDGED else "", "judgeStat": JSTAT.get(k), "judgeHead": JHEAD.get(k), "tweak": TWEAK.get(k), "tweakSince": TWEAK_SINCE.get(k, 7), "plain": k in NEW, "changed": k in CHANGED, "after": after,
                  "drawn": DRAWN[k], "scored": SCORED[k], "live": k in LIVE_CARDS, "afterKind": "note" if k in KEPT or k in WORLD or k in ("rubble", "erratic", "moss", "cushion", "cypress") else "since",
                  "before": pic(f"img/before-{k}.png") + [BEFORE[k]] if k in BEFORE else None,
                  "proposal": {"close": pic(PROPOSAL[k]["close"]), "far": pic(PROPOSAL[k]["far"]), "text": PROPOSAL[k]["text"], "farText": PROPOSAL[k]["farText"]} if k in PROPOSAL else None,
                  "isNew": False, "what": NEW[k][0] if k in NEW else "", "closeText": NEW[k][1] if k in NEW else "", "smallText": NEW[k][2] if k in NEW else "",
                  "rec": REC8[k][0] if k in REC8 else None, "recWhy": REC8[k][1] if k in REC8 else "",
                  "close": [f"img/close-{k}.png", cw, ch], "small": [f"img/small-{k}.png", sw, sh]})
data = {"round": ROUND, "kinds": kinds, "threshold": 6}
html = open(HERE + "template.html").read().replace("/*DATA*/", json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
open(R + "index.html", "w").write(html)
print("kinds", len(kinds), "bytes", len(html))
