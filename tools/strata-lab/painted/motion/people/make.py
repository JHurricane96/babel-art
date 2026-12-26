# Which recordings our three travellers move by, packed for the page: python3 make.py cmu_2020_dfe3e9e0.h5 -> people.bin (rig.py says what they are and where they come from).
# people.bin: the length of a header (4 bytes), the header (JSON: `clips`: name, what it is for, how many pictures, which feet touch the ground when and where), then for each picture 57 numbers of 2 bytes: the hips (3), sixteen turns (their x, y, z; w is never negative) and both ankles (6).
import json, struct, sys
from rig import *
HERE = __file__.rsplit("/", 1)[0]
# name: (what for, from, to: seconds; none: all of it, whose way of going it is: r, o, b or any)
CLIPS = {
    # on foot
    "035_01": ("go", .3, None, "r"), "035_33": ("go", None, None, "r"), "035_34": ("go", None, None, "r"), "035_05": ("go", None, None, "r"),
    "007_01": ("go", None, None, "o"), "007_06": ("go", None, None, "o"), "008_04": ("go", None, None, "o"), "008_03": ("go", None, None, "o"), "007_12": ("go", None, None, "o"),
    "016_47": ("go", None, None, "b"), "016_58": ("go", None, None, "b"), "016_15": ("go", None, None, "b"), "016_22": ("go", None, None, "b"), "016_21": ("go", None, None, "b"),
    # setting off, and coming to a stand
    "016_32": ("start", .2, None, "a"), "016_31": ("start", None, None, "a"), "010_04": ("start", None, None, "a"), "082_10": ("startstop", None, None, "a"), "082_11": ("startstop", 1.0, None, "a"),
    "016_33": ("stop", None, None, "a"), "016_34": ("stop", None, None, "a"),
    # at a run
    "035_17": ("go", None, None, "r"), "035_21": ("go", None, None, "r"), "035_24": ("go", None, None, "r"), "009_01": ("go", None, None, "o"), "009_09": ("go", None, None, "o"), "009_11": ("go", None, None, "o"), "002_03": ("go", None, None, "b"), "016_35": ("go", None, None, "b"), "016_36": ("go", None, None, "b"), "128_02": ("go", None, None, "b"), "128_03": ("go", None, None, "b"),
    "016_55": ("go", None, None, "a"), "016_56": ("go", None, None, "a"), "127_04": ("start", 1.0, None, "a"), "104_56": ("stop", None, None, "a"), "104_57": ("stop", None, None, "a"), "016_57": ("stop", None, None, "a"), "127_16": ("stop", None, None, "a"),
    "127_06": ("go", None, None, "a"), "127_07": ("go", None, None, "a"), "127_08": ("go", None, None, "a"), "016_45": ("go", None, None, "a"), "016_46": ("go", None, None, "a"),
    # leaps: out of a run and on; with a short run-up; from standing
    "049_05": ("leap", None, None, "a"), "049_04": ("leap", None, None, "a"), "127_21": ("leap", None, 1.9, "a"), "127_27": ("leap", None, None, "a"), "127_28": ("leap", None, None, "a"), "127_25": ("leap", None, None, "a"), "075_02": ("leap", None, 2.9, "a"), "075_03": ("leap", None, None, "a"), "075_01": ("leap", None, 4.2, "a"),
    "118_23": ("jump", 1.2, 4.2, "a"), "118_29": ("jump", 1.0, 4.0, "a"), "013_11": ("jump", .4, None, "a"), "013_19": ("jump", .4, None, "a"), "016_10": ("jump", 1.2, None, "a"),
    # standing and waiting, turning on the spot
    "040_12": ("idle", 18, 34, "a"), "120_20": ("idle", 0, 3.6, "a"), "082_08": ("idle", 0, 5, "a"), "069_16": ("turn", None, None, "a"),
}
def pack(v, most): q = np.round(np.asarray(v) / most * 32767); assert np.abs(q).max() <= 32767, np.abs(v).max(); return q.astype("<i2")
def quats(R):
    m = np.moveaxis(R, (-2, -1), (0, 1)); t = np.stack([1 + m[0, 0] + m[1, 1] + m[2, 2], 1 + m[0, 0] - m[1, 1] - m[2, 2], 1 - m[0, 0] + m[1, 1] - m[2, 2], 1 - m[0, 0] - m[1, 1] + m[2, 2]]); k = t.argmax(0)
    c = [np.stack(v) for v in ([t[0], m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1]], [m[2, 1] - m[1, 2], t[1], m[0, 1] + m[1, 0], m[0, 2] + m[2, 0]], [m[0, 2] - m[2, 0], m[0, 1] + m[1, 0], t[2], m[1, 2] + m[2, 1]], [m[1, 0] - m[0, 1], m[0, 2] + m[2, 0], m[1, 2] + m[2, 1], t[3]])]
    q = np.choose(k, c); q = q / np.linalg.norm(q, axis=0); q = np.where(q[:1] < 0, -q, q); return np.moveaxis(q, 0, -1)
def main(file, out):
    f = h5py.File(file, "r"); head, data = [], []; says = []
    for name, (what, a, b, who) in CLIPS.items():
        c, ev = step(tidy(clip(f, "CMU_" + name))); dt = c["dt"]; n = len(c["hips"]); i, j = int((a or 0) / dt), min(n, int(b / dt) if b else n)
        far = c["hips"][j - 1] - c["hips"][i]; go = np.hypot(far[0], far[2]) > .6; h = np.arctan2(far[2], far[0]) if go else np.arctan2(c["R"][i, 0, 2, 0], c["R"][i, 0, 0, 0]); Y = np.array([[np.cos(h), 0, np.sin(h)], [0, 1, 0], [-np.sin(h), 0, np.cos(h)]])  # (each goes along x)
        o = c["hips"][i] * [1, 0, 1]; hips = (c["hips"] - o) @ Y.T; feet = (c["feet"] - o) @ Y.T; toes = (c["toes"] - o) @ Y.T; R = Y @ c["R"]; T = []
        for foot, on, off in ev:
            if off < i + 2 or on > j - 3: continue
            on1, off1 = max(on, i), min(off, j - 1); mid = slice(on1 + (off1 - on1) // 4, off1 - (off1 - on1) // 3 + 1); d = R[mid, BONES.index(f"foot{foot}")][:, :, 0]; yaw = np.arctan2(d[:, 2].mean(), d[:, 0].mean()); t = np.median(toes[mid, foot], 0); T.append([foot, on1 - i, off1 - i, round(float(t[0] - .125 * np.cos(yaw)), 3), round(float(t[2] - .125 * np.sin(yaw)), 3), round(float(yaw), 3)])
        T.sort(key=lambda t: t[1]); head.append(dict(name=name, what=what, who=who, n=j - i, touches=T)); data.append(np.concatenate([pack(hips[i:j], 16), pack(quats(R[i:j])[:, :, 1:].reshape(j - i, 48), 1), pack(feet[i:j].reshape(j - i, 6), 16)], 1))
    d = np.concatenate(data); h = json.dumps(dict(dt=.03, clips=head), separators=(",", ":")).encode(); h += b" " * (-len(h) % 4); open(out, "wb").write(struct.pack("<I", len(h)) + h + d.tobytes()); print(len(head), "recordings,", len(d), "pictures,", round(len(d) * .03), "s,", (len(h) + 4 + d.nbytes) // 1024, "KB")
if __name__ == "__main__": main(sys.argv[1], f"{HERE}/people.bin")
