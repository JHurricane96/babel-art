# Which recordings our three travellers move by, packed for the page: python3 make.py cmu_2020_dfe3e9e0.h5 -> people.bin (rig.py says what they are and where they come from).
# people.bin: the length of a header (4 bytes), the header (JSON: `clips`: name, what it is for, how many pictures, which feet touch the ground when and where), then for each picture 57 numbers of 2 bytes: the hips (3), sixteen turns (their x, y, z; w is never negative) and both ankles (6).
import json, struct, sys
from rig import *
HERE = __file__.rsplit("/", 1)[0]
# name: (what for, from, to: seconds; none: all of it, whose way of going it is: r, o, b or any)
CLIPS = {
    # on foot: three people whose walk is nearest to what is measured on adults (scan.py)
    **{f"035_{n:02}": ("go", None, None, "r") for n in (2, 4, 6, 8, 10, 12, 13, 14, 16)},
    "015_03": ("go", None, 2.75, "o"), "015_03b": ("go", 6.7, 9.2, "o"), "015_09": ("go", None, 2.5, "o"), "015_09b": ("go", 5.9, 8.6, "o"), "015_14": ("go", 6.95, 9.5, "o"),
    "016_15": ("go", None, None, "b"), "016_58": ("go", None, None, "b"), "016_47": ("go", None, None, "b"), "016_21": ("go", None, None, "b"), "016_22": ("go", None, None, "b"), "016_25": ("go", None, None, "a"),
    # setting off, and coming to a stand
    "016_32": ("start", .2, None, "a"), "016_31": ("start", None, None, "a"), "010_04": ("start", .5, None, "a"), "016_33": ("stop", None, None, "a"), "016_34": ("stop", None, None, "a"),
    # at a run
    **{f"035_{n}": ("go", None, None, "r") for n in (17, 18, 20, 21, 22, 24, 25, 26)}, "002_03": ("go", None, None, "o"), "016_36": ("go", None, None, "a"), "016_35": ("go", None, None, "b"), "016_40": ("go", None, None, "b"), "016_45": ("go", None, None, "a"), "016_46": ("go", None, None, "a"),
    "016_55": ("go", None, None, "a"), "016_56": ("go", None, None, "a"), "127_04": ("start", 1.35, None, "a"), "104_56": ("stop", None, None, "a"), "104_57": ("stop", None, None, "a"), "016_57": ("stop", None, None, "a"), "127_16": ("stop", None, None, "a"),
    # over a gap: out of a brisk walk and on (person 108, a grown man, hands low); and from standing, small. (Those of a dancer and an acrobat flew with arms and legs all about: "like children or childish cartoons")
    "108_17": ("leap", None, None, "a"), "108_18": ("leap", None, None, "a"), "108_19": ("leap", None, None, "a"), "075_04": ("leap", 1.2, None, "a"), "056_06": ("leap", 35.5, 37.3, "a"),
    "016_05": ("jump", .3, 2.6, "a"), "016_06": ("jump", 1.2, 3.7, "a"),
    # standing and looking about, turning on the spot
    "082_08": ("idle", 0, 8.3, "a"), "075_06": ("idle", 6.6, 12, "a"), "077_02": ("idle", .1, 5.4, "a"), "069_16": ("turn", None, None, "a"),
}
# how much further than recorded the upper arms swing: all three walk with quiet arms (16 degrees; adults some 25)
ARMS = {"035": 1.35, "015": 1.3, "016": 1.3}
def pack(v, most): q = np.round(np.asarray(v) / most * 32767); assert np.abs(q).max() <= 32767, np.abs(v).max(); return q.astype("<i2")
def quats(R):
    m = np.moveaxis(R, (-2, -1), (0, 1)); t = np.stack([1 + m[0, 0] + m[1, 1] + m[2, 2], 1 + m[0, 0] - m[1, 1] - m[2, 2], 1 - m[0, 0] + m[1, 1] - m[2, 2], 1 - m[0, 0] - m[1, 1] + m[2, 2]]); k = t.argmax(0)
    c = [np.stack(v) for v in ([t[0], m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1]], [m[2, 1] - m[1, 2], t[1], m[0, 1] + m[1, 0], m[0, 2] + m[2, 0]], [m[0, 2] - m[2, 0], m[0, 1] + m[1, 0], t[2], m[1, 2] + m[2, 1]], [m[1, 0] - m[0, 1], m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], t[3]])]
    q = np.choose(k, c); q = q / np.linalg.norm(q, axis=0); q = np.where(q[:1] < 0, -q, q); return np.moveaxis(q, 0, -1)
def main(file, out):
    f = h5py.File(file, "r"); head, data = [], []; says = []
    for name, (what, a, b, who) in CLIPS.items():
        c = tidy(clip(f, "CMU_" + name[:6])); walks = what == "go" and np.ptp(c["hips"][:, [0, 2]], 0).max() / (len(c["hips"]) * c["dt"]) < 1.75; swing(c, ARMS.get(name[:3], 1) if walks else 1); c, ev = step(c, walks); dt = c["dt"]; n = len(c["hips"]); i, j = int((a or 0) / dt), min(n, int(b / dt) if b else n)
        far = c["hips"][j - 1] - c["hips"][i]; go = np.hypot(far[0], far[2]) > .6; h = np.arctan2(far[2], far[0]) if go else np.arctan2(c["R"][i, 0, 2, 0], c["R"][i, 0, 0, 0]); Y = np.array([[np.cos(h), 0, np.sin(h)], [0, 1, 0], [-np.sin(h), 0, np.cos(h)]])  # (each goes along x)
        o = c["hips"][i] * [1, 0, 1]; hips = (c["hips"] - o) @ Y.T; feet = (c["feet"] - o) @ Y.T; toes = (c["toes"] - o) @ Y.T; R = Y @ c["R"]; T = []
        for foot, on, off in ev:
            if off < i + 2 or on > j - 3: continue
            on1, off1 = max(on, i), min(off, j - 1); mid = slice(on1 + (off1 - on1) // 4, off1 - (off1 - on1) // 3 + 1); d = R[mid, BONES.index(f"foot{foot}")][:, :, 0]; yaw = np.arctan2(d[:, 2].mean(), d[:, 0].mean()); t = np.median(toes[mid, foot], 0); T.append([foot, on1 - i, off1 - i, round(float(t[0] - .125 * np.cos(yaw)), 3), round(float(t[2] - .125 * np.sin(yaw)), 3), round(float(yaw), 3)])
        T.sort(key=lambda t: t[1]); head.append(dict(name=name, what=what, who=who, n=j - i, touches=T)); data.append(np.concatenate([pack(hips[i:j], 16), pack(quats(R[i:j])[:, :, 1:].reshape(j - i, 48), 1), pack(feet[i:j].reshape(j - i, 6), 16)], 1))
    d = np.concatenate(data); h = json.dumps(dict(dt=.03, clips=head), separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); open(out, "wb").write(struct.pack("<I", len(h)) + h + d.tobytes()); print(len(head), "recordings,", len(d), "pictures,", round(len(d) * .03), "s,", (len(h) + 4 + d.nbytes) // 1024, "KB")
if __name__ == "__main__": main(sys.argv[1], f"{HERE}/people.bin")
