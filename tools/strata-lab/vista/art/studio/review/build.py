# Builds the owner's review page (index.html) from the round's data. Run: python3 build.py
import json, os
from PIL import Image

# The pictures (img/close-KIND.png, img/small-KIND.png) are rendered into OUT by the studio tools
# (bough.ts and lineup.ts); this script and template.html live in the repo, the output does not.
R = os.environ.get("REVIEW_OUT", os.path.dirname(os.path.abspath(__file__))) + "/"
HERE = os.path.dirname(os.path.abspath(__file__)) + "/"
ROUND = {"n": 2, "date": "16 Dec 2026", "note": "Two blind reviewers per kind. They saw only the close-up and were not told what it was."}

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
  "The streaked curtain and the yellow-to-green run sell the weeping habit."),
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
# The round before: each kind's mean score then, and which kinds were redrawn since.
PREV = {"oak": 7.5, "beech": 6.75, "maple": 5.75, "birch": 5.25, "poplar": 4.25, "willow": 4.0, "olive": 7.5, "acacia": 7.5, "pine": 6.75, "stone-pine": 5.75, "spruce": 5.75, "fir": 6.5, "larch": 5.0, "cypress": 6.0, "juniper": 5.5,
        "palm": 7.25, "fan-palm": 2.5, "tree-fern": 6.5, "banana": 4.75, "baobab": 5.75, "joshua-tree": 5.75, "snag": 5.25, "shrub": 3.5, "shrub2": 4.0}
CHANGED = {"fan-palm", "shrub", "shrub2", "willow", "poplar", "banana", "larch", "birch", "spruce", "stone-pine", "pine", "cypress"}
ORDER = ["oak", "beech", "maple", "birch", "poplar", "willow", "olive", "acacia", "pine", "stone-pine", "spruce", "fir", "larch", "cypress", "juniper", "palm", "fan-palm", "tree-fern", "banana", "baobab", "joshua-tree", "snag", "shrub", "shrub2"]
assert set(ORDER) == set(K)

kinds = []
for i, k in enumerate(ORDER):
    name, fam, sc, took, defects, works = K[k][:6]
    after = K[k][6] if len(K[k]) > 6 else ""
    cw, ch = Image.open(R + f"img/close-{k}.png").size
    sw, sh = Image.open(R + f"img/small-{k}.png").size
    kinds.append({"id": k, "name": name, "family": fam, "order": i, "scores": sc, "mean": round(sum(sc) / len(sc), 2), "took": took, "defects": defects, "works": works,
                  "prev": PREV.get(k), "changed": k in CHANGED, "after": after,
                  "close": [f"img/close-{k}.png", cw, ch], "small": [f"img/small-{k}.png", sw, sh]})
data = {"round": ROUND, "kinds": kinds, "threshold": 6}
html = open(HERE + "template.html").read().replace("/*DATA*/", json.dumps(data, ensure_ascii=False).replace("<", "\\u003c"))
open(R + "index.html", "w").write(html)
print("kinds", len(kinds), "bytes", len(html))
