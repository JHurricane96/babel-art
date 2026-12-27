# Recordings of real people on our travellers' skeleton (../skin.ts). They come from the motion capture database of Carnegie Mellon University (mocap.cs.cmu.edu: "may be copied, modified, or redistributed without explicit permission"), in the form in which
# Google DeepMind's dm_control hands them on: fitted to one skeleton, 33 pictures a second (cmu_2020_dfe3e9e0.h5, https://storage.googleapis.com/dm_control/, 477 MB; not kept here).
# Axes: ours are x ahead, y up, z to the right, in metres of a body 1.75 m tall. Theirs: z up; a body's own x to its left, y up, z ahead.
import h5py, numpy as np
NAMES = "lhipjoint lfemur ltibia lfoot ltoes rhipjoint rfemur rtibia rfoot rtoes lowerback upperback thorax lowerneck upperneck head - lclavicle lhumerus lradius lwrist lhand lfingers lthumb rclavicle rhumerus rradius rwrist rhand rfingers rthumb".split()  # (the hips themselves are turned as the hip joints' part is; after the head comes a point that is no bone)
B = {n: i for i, n in enumerate(NAMES)}
BONES = ["pelvis", "waist", "chest", "head", "thigh0", "thigh1", "shin0", "shin1", "foot0", "foot1", "toe0", "toe1", "upper0", "upper1", "fore0", "fore1"]
T = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # their world into ours
def mat(q):
    w, x, y, z = np.moveaxis(q, -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
s20, c20 = np.sin(np.radians(20)), np.cos(np.radians(20))
quat = lambda *q: mat(np.array(q, float) / np.linalg.norm(q))
# how each part is turned while the model stands as it was made (arms straight out, legs 20 degrees apart, knees straight)
REST = {"lfemur": quat(.9848, 0, 0, .1736), "rfemur": quat(.9848, 0, 0, -.1736)}
REST |= {"ltibia": REST["lfemur"], "rtibia": REST["rfemur"], "rfoot": quat(.6964, -.6964, .1228, -.1228), "lfoot": quat(.6964, -.6964, -.1228, .1228)}
REST |= {"rtoes": REST["rfoot"], "ltoes": REST["lfoot"]}
AHEAD, UP, RIGHT = np.array([0, 0, 1.0]), np.array([0, 1.0, 0]), np.array([-1.0, 0, 0])
def along(d, h):  # as `along` in stride.ts: minus y goes along d, z as near to h as it can; the columns are where x, y and z go
    y = -unit(d); z = unit(h - y * np.dot(h, y)); return np.stack([np.cross(y, z), y, z], -1)
def base(name):  # our bone in the model's own stance, in its axes
    if name in ("pelvis", "waist", "chest", "head"): return np.stack([AHEAD, UP, RIGHT], -1)
    part, f = name[:-1], int(name[-1]); s = 1 if f == 0 else -1; leg = np.array([-s * s20, -c20, 0])
    if part in ("thigh", "shin"): return along(leg, RIGHT)
    if part in ("foot", "toe"): return np.stack([AHEAD, -leg, np.cross(AHEAD, -leg)], -1)
SIDE = "rl"
FROM = {"pelvis": "lhipjoint", "waist": "lowerback", "chest": "thorax", "head": "head", **{f"thigh{f}": SIDE[f] + "femur" for f in (0, 1)}, **{f"shin{f}": SIDE[f] + "tibia" for f in (0, 1)}, **{f"foot{f}": SIDE[f] + "foot" for f in (0, 1)}, **{f"toe{f}": SIDE[f] + "toes" for f in (0, 1)}}
def smooth(x, sigma):
    if sigma <= 0: return x
    r = int(np.ceil(3 * sigma)); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum(); y = np.concatenate([2 * x[:1] - x[r:0:-1], x, 2 * x[-1:] - x[-2:-r - 2:-1]]) if len(x) > r + 1 else x; return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, y) if len(x) > r + 1 else x
def about(z, a):  # a turn by a about z (n, 3): from down toward ahead, for a body whose right z is
    K = np.zeros((len(z), 3, 3)); K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -z[:, 2], z[:, 1], z[:, 2], -z[:, 0], -z[:, 1], z[:, 0]; a = np.broadcast_to(a, len(z))[:, None, None]; return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def fixed(R):  # back to a clean turn
    u, _, v = np.linalg.svd(R); return u @ v
def clip(f, name, sigma=0.6):
    """One recording on our bones: the hips' middle (n, 3), the turns (n, bones, 3, 3; columns: where x, y, z go), ankles and toe joints (n, 2, 3), all in metres of our body; seconds a picture."""
    w = f[name]["walkers/walker_0"]; n = w["body_positions"].shape[1]; P = np.moveaxis(w["body_positions"][:].reshape(31, 3, n), 2, 0) @ T.T; Q = mat(np.moveaxis(w["body_quaternions"][:].reshape(31, 4, n), 2, 0))
    leg = np.mean([np.linalg.norm(P[:, B[s + "tibia"]] - P[:, B[s + "femur"]], axis=-1) + np.linalg.norm(P[:, B[s + "foot"]] - P[:, B[s + "tibia"]], axis=-1) for s in "lr"]); k = (THIGH + SHIN) / leg
    def arm(part, f):  # (down along the bone, and to the right about the elbow's hinge, their x or against it, so that it bends the hand ahead)
        q = T @ Q[:, B[SIDE[f] + part]]; u, v = [-(T @ Q[:, B[SIDE[f] + k]])[:, :, 1] for k in ("humerus", "radius")]; y, z = q[:, :, 1], q[:, :, 0]; z = z * np.sign(np.sum(np.cross(u, v) * (T @ Q[:, B[SIDE[f] + "humerus"]])[:, :, 0])); return np.stack([np.cross(y, z), y, z], -1)
    R = np.stack([arm("humerus" if b[0] == "u" else "radius", int(b[-1])) if b[:-1] in ("upper", "fore") else T @ Q[:, B[FROM[b]]] @ REST.get(FROM[b], np.eye(3)).T @ base(b) for b in BONES], 1); R = fixed(np.stack([smooth(R[:, i].reshape(n, 9), sigma).reshape(n, 3, 3) for i in range(len(BONES))], 1))
    # (in this fitted form everybody crouches: beside what is measured on adults who walk, thighs lean 5.6 degrees too far ahead and shins 7.5 too far back, for all people in it alike; even who stands has bent knees. Taken out, person 35's walk is within 2 to 4 degrees of the measurements: scan.py)
    for part, a in (("thigh", -5.6), ("shin", 7.5)):
        for g in (0, 1): i = BONES.index(f"{part}{g}"); z = R[:, i, :, 2]; R[:, i] = about(z, np.radians(a)) @ R[:, i]
    # (and no knee bends the wrong way: at the least it is bent by some 3 degrees)
    for g in (0, 1):
        i, j = BONES.index(f"thigh{g}"), BONES.index(f"shin{g}"); z = R[:, i, :, 2]; t, u = -R[:, i, :, 1], -R[:, j, :, 1]; bend = np.degrees(np.arctan2(np.sum(np.cross(u, t) * z, 1), np.sum(t * u, 1))); more = np.radians(3 + 2 * np.logaddexp(0, (bend - 3) / 2) - bend) / 2; R[:, i] = about(z, more) @ R[:, i]; R[:, j] = about(R[:, j, :, 2], -more) @ R[:, j]
    hips = smooth((P[:, B["lfemur"]] + P[:, B["rfemur"]]) / 2 * k, sigma); feet = np.stack([smooth(P[:, B[s + "foot"]] * k, sigma * .6) for s in SIDE], 1); toes = np.stack([smooth(P[:, B[s + "toes"]] * k, sigma * .6) for s in SIDE], 1)
    return dict(name=name, hips=hips, R=R, feet=feet, toes=toes, dt=float(f[name].attrs["dt"]), k=k, P=P * k)
def tidy(c):
    """The ground at 0 under a flat foot; feet flat when they stand; the head looks ahead on the whole (some of these people look at the floor in front of them)."""
    R, n = c["R"], len(c["hips"]); b = BONES.index
    H = R[:, b("head")]; a = np.median(np.arcsin(np.clip(H[:, 1, 0], -1, 1))); a = np.radians(-4) - a if a < np.radians(-4) else 0.0; ax = unit(H[:, :, 2] * [1, 0, 1]); K = np.zeros((n, 3, 3)); K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -ax[:, 2], ax[:, 1], ax[:, 2], -ax[:, 0], -ax[:, 1], ax[:, 0]; R[:, b("head")] = (np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K) @ H
    v = [np.linalg.norm(np.gradient(c["feet"][:, f], c["dt"], axis=0), axis=1) for f in (0, 1)]; w = [np.linalg.norm(np.gradient(c["toes"][:, f], c["dt"], axis=0), axis=1) for f in (0, 1)]
    # (the lowest a toe joint ever rests, over the whole recording, is the ground)
    low = np.percentile(np.concatenate([c["toes"][:, f, 1][w[f] < 0.45] if (w[f] < 0.45).sum() > 3 else c["toes"][:, f, 1] for f in (0, 1)]), 30)
    for f in (0, 1):
        flat = (v[f] < 0.4) & (w[f] < 0.4) & (c["toes"][:, f, 1] < low + 0.03); r = R[:, b(f"foot{f}")]; ahead = np.arctan2(r[:, 2, 0], r[:, 0, 0]); c.setdefault("flat", []).append(flat)
        if flat.sum() > 2:
            p = np.median(np.arcsin(r[flat, 1, 0])); q = np.median(np.arctan2(r[flat][:, 1, 2], r[flat][:, 1, 1]))
            cp, sp, cq, sq = np.cos(-p), np.sin(-p), np.cos(-q), np.sin(-q); fix = np.array([[cp, -sp, 0], [sp, cp, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cq, -sq], [0, sq, cq]]).T
            for k in ("foot", "toe"): R[:, b(f"{k}{f}")] = R[:, b(f"{k}{f}")] @ fix
    fl = np.concatenate([c["feet"][:, f, 1][c["flat"][f]] for f in (0, 1)]); up = 0.08 - (np.median(fl) if len(fl) > 2 else low + 0.05); c["hips"][:, 1] += up; c["feet"][:, :, 1] += up; c["toes"][:, :, 1] += up; c["low"] = low + up
    return c
THIGH, SHIN, HIP, BALL, ANKLE, HEEL = 0.435, 0.425, 0.092, 0.135, 0.08, 0.062  # as MAN in concept/models/cloaks.ts
def soles(c):  # a foot's heel, ball and toe tip (n, 2, 3, 3)
    R = c["R"]; out = []
    for f in (0, 1): F, T = R[:, BONES.index(f"foot{f}")], R[:, BONES.index(f"toe{f}")]; a = c["feet"][:, f]; j = a + F[:, :, 0] * BALL - F[:, :, 1] * 0.069; out.append(np.stack([a - F[:, :, 0] * HEEL - F[:, :, 1] * ANKLE, a + F[:, :, 0] * BALL - F[:, :, 1] * ANKLE, j + T[:, :, 0] * 0.07 - T[:, :, 1] * 0.011], 1))
    return np.stack(out, 1)
def soft(x): x = np.clip(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10)
PEEL = .72  # from here on in a stance the toes may leave the ground
def step(c, walks=False):
    """Legs of our own lengths, and the way as long as they take it. (The recordings' way is some 17 % too short for their legs: every foot slides back under the body, and who jumps falls with 8.4 m/s2. As long as the legs take it, it is 9.8.) Then every foot stands still where it stands."""
    R, n, b, dt = c["R"], len(c["hips"]), BONES.index, c["dt"]; ev = touches(c); y0 = np.median(c["hips"][:, 1]); rel = np.stack([R[:, 0] @ np.array([0, 0, HIP if f == 0 else -HIP]) - R[:, b(f"thigh{f}")][:, :, 1] * THIGH - R[:, b(f"shin{f}")][:, :, 1] * SHIN for f in (0, 1)], 1); c["feet"] = c["hips"][:, None] + rel; S = soles(c); num = den = 0
    for f, on, off in ev:
        i, j = int(on + .25 * (off - on)), int(on + .7 * (off - on)); h = (c["hips"][j] - c["hips"][i])[[0, 2]]
        if off - on > 5 and np.hypot(*h) > .1: d = (S[j, f, 1] - S[i, f, 1])[[0, 2]]; num -= d @ h; den += h @ h
    k = 1 + (np.clip(num / den, .08, .26) if den else .17); c["stretch"] = k; H = c["hips"].copy(); H[:, [0, 2]] = H[0, [0, 2]] + (H[:, [0, 2]] - H[0, [0, 2]]) * k; H[:, 1] = y0 + (H[:, 1] - y0) * k
    # Ahead and aside: the body goes over the foot that stands, exactly as fast as the leg takes it (heel first, then ball); with both on the ground, by both; in the air evenly on. (The feet were moved to where they should stand instead, by up to 5 cm, and the knees had to take it.)
    i = np.arange(n); V = np.zeros((n, 2)); w = np.zeros(n); P0 = H[:, None, None] + (S - c["hips"][:, None, None])
    for f, on, off in ev: q = np.gradient(P0[:, f, 0][:, [0, 2]], axis=0); z = np.gradient(P0[:, f, 1][:, [0, 2]], axis=0); m = on + .42 * (off - on); u = soft((i - m + 2) / 4)[:, None]; g = np.minimum(1, np.minimum(i - on + 1, off + 1 - i) / 4).clip(0); V -= g[:, None] * (q * (1 - u) + z * u); w += g
    t = np.flatnonzero(w > 0); W = np.stack([np.interp(i, t, V[t, e] / w[t]) for e in (0, 1)], 1); W = smooth(W, 1.0); go = np.concatenate([np.zeros((1, 2)), np.cumsum((W[1:] + W[:-1]) / 2, 0)]); H[:, [0, 2]] += go
    # Up and down: whoever stands, stands on the ground; between, as it was thrown. With both on the ground it is the leg in front that counts, straight as it comes down: the one behind is bent already and can give.
    sole = (S[:, :, :, 1] - c["feet"][:, :, None, 1]); low = (H[:, None, 1:2] + rel[:, :, 1:2] + sole).min(2); w = np.zeros(n); v = np.zeros(n); i = np.arange(n)
    for f, on, off in ev: g = np.minimum(1, (i - on + 2) / 2).clip(0) * (1 - .97 * soft((i - on - .55 * (off - on)) / (.3 * (off - on)))) * (i <= off + 1); v -= g * low[:, f]; w += g
    t = np.flatnonzero(w > 1e-6); H[:, 1] += smooth(np.interp(i, t, v[t] / w[t])[:, None], 1.2)[:, 0]; c["hips"] = H; c["feet"] = H[:, None] + rel; S = soles(c)
    # the foot behind keeps its toes on the ground by the ankle, as people push off (some degrees more than recorded), and only what is left of it by the knee
    for f in (0, 1):
        d = np.zeros(n)
        for _, on, off in (e for e in ev if e[0] == f): g = soft((i - on - .4 * (off - on)) / (.25 * (off - on))) * soft(1 - (i - off) / 5); d = np.maximum(d, g * np.where(i <= off, S[:, f, :, 1].min(1), S[min(off, n - 1), f, :, 1].min()).clip(0, .05))
        d = smooth(d[:, None], 1.0)[:, 0]; F = R[:, b(f"foot{f}")]; back = about(F[:, :, 2], -np.arcsin((d / .17).clip(0, .3))); R[:, b(f"foot{f}")] = back @ F; R[:, b(f"toe{f}")] = about(F[:, :, 2], -np.arcsin((d / .17).clip(0, .3)) * .4) @ R[:, b(f"toe{f}")]
    S = soles(c)
    # what is left of the sliding: held by the heel until the foot is flat, then by the ball
    for f in (0, 1):
        E = [e for e in ev if e[0] == f]; W = np.zeros((n, 3))
        for q, (_, on, off) in enumerate(E):
            m = int(on + .42 * (off - on)); on, off = max(on, 0), min(off, n - 1); L = np.zeros((n, 3)); i = np.arange(n); a = S[m, f, 0] - S[:, f, 0]; z = S[m, f, 1] - S[:, f, 1]; L = np.where((i < m)[:, None], a, z); L[:, 1] = -S[:, f, :, 1].min(1) * (1 - soft((i - on - PEEL * (off - on)) / ((1 - PEEL) * (off - on) + 1)))  # (toward the end it peels off: held to the last, the knee had to snap from straight to 40 degrees)
            up, down = 6 if q == 0 else min(6, max(1, (on - E[q - 1][2]) // 2)), 6 if q == len(E) - 1 else min(6, max(1, (E[q + 1][1] - off) // 2)); g = np.where(i < on, soft(1 - (on - i) / up), np.where(i > off, soft(1 - (i - off) / down), 1.0)); L = np.where((i < on)[:, None], L[on], np.where((i > off)[:, None], L[off], L)); W += L * g[:, None]
        c["feet"][:, f] += W; c.setdefault("held", []).append(float(np.hypot(W[:, 0], W[:, 2]).max()))
    # Who walks stands on a nearly straight leg (measured on adults: the knee 7 degrees at half a stance, 5 at two thirds). These recordings keep it at some 15, and that is what one sees first ("humanoid robots, their knees remain bent"): the hips go up by the few millimetres it takes.
    if walks:
        length = lambda k: np.sqrt(THIGH ** 2 + SHIN ** 2 + 2 * THIGH * SHIN * np.cos(np.radians(k))); t, v, cap = [], [], np.full(n, .03)
        for f, on, off in ev:
            if off - on < 6: continue
            hip = H + R[:, 0] @ np.array([0, 0, HIP if f == 0 else -HIP]); e = c["feet"][:, f] - hip; flat = np.hypot(e[:, 0], e[:, 2]); i = np.arange(on, off + 1); x = (i - on) / (off - on); rise = lambda k: np.sqrt((length(k) ** 2 - flat[i] ** 2).clip(.3)) + e[i, 1]
            r = rise(np.interp(x, [0, .08, .16, .24, .32, .4, .48, .56, .72, .8], [5, 10, 15, 17, 15, 11, 8, 7, 6, 7])); m = x < .74; t += list(i[m]); v += list(r[m].clip(0, .025)); q = x < .6; cap[i[q]] = np.minimum(cap[i[q]], rise(3.5)[q].clip(0))
        if t: o = np.argsort(t); up = np.interp(np.arange(n), np.array(t)[o], np.array(v)[o]); up = np.minimum(smooth(up[:, None], 1.2)[:, 0], cap); H[:, 1] += smooth(up[:, None], .7)[:, 0]
    # Who stands, stands over their feet: the hips some 4 cm ahead of the ankles, not 12 (as these recordings have it, on the toes and with bent knees, like somebody on skis), the straighter knee bent by 4 degrees.
    down = np.zeros((n, 2)); i = np.arange(n)
    for f, on, off in ev: down[max(on, 0):off + 1, f] = 1
    ah = unit(R[:, 0, :, 0] * [1, 0, 1]); slow = 1 - soft((np.linalg.norm(np.gradient(H, dt, axis=0), axis=1) - .12) / .35); st = down.min(1) * slow
    if (st > .5).sum() > 6:
        st = smooth(np.minimum(1, smooth(st[:, None], 5) * 1.3), 3)[:, 0]; hips = lambda: [H + R[:, 0] @ np.array([0, 0, HIP if f == 0 else -HIP]) for f in (0, 1)]; e = np.stack([c["feet"][:, f] - h for f, h in enumerate(hips())], 1); knee = np.degrees(2 * np.arccos((np.linalg.norm(e, axis=2) / (THIGH + SHIN)).clip(0, 1))).min(1); st *= 1 - soft((knee - 18) / 22)
        over = -(e.mean(1) * ah).sum(1) - .04; H -= ah * (st * smooth(over[:, None], 6)[:, 0])[:, None]
        need = lambda: [np.sqrt((THIGH ** 2 + SHIN ** 2 + 2 * THIGH * SHIN * np.cos(np.radians(4)) - (c["feet"][:, f] - h)[:, 0] ** 2 - (c["feet"][:, f] - h)[:, 2] ** 2).clip(.2)) + (c["feet"][:, f] - h)[:, 1] for f, h in enumerate(hips())]
        a, z = need(); R[:, 0] = about(ah, -smooth((st * (.75 * (a - z) / (2 * HIP)).clip(-.16, .16))[:, None], 3)[:, 0]) @ R[:, 0]; up = np.minimum(*need()); H[:, 1] += smooth((st * up.clip(-.02, .06))[:, None], 2)[:, 0]
    # and the legs so that the ankles are there, bent in the same plane as before
    for f in (0, 1):
        T, U = R[:, b(f"thigh{f}")], R[:, b(f"shin{f}")]; hip = H + R[:, 0] @ np.array([0, 0, HIP if f == 0 else -HIP]); e = c["feet"][:, f] - hip; l = np.linalg.norm(e, axis=1).clip(.2, (THIGH + SHIN) * .9995); m = unit(e); m0 = unit(-T[:, :, 1] * THIGH - U[:, :, 1] * SHIN); q = -T[:, :, 1]; q = q - m0 * np.sum(q * m0, 1, keepdims=True); q = q - m * np.sum(q * m, 1, keepdims=True); ah = -np.cross(m, unit(T[:, :, 2] + U[:, :, 2])); q = unit(q * 1.2 + .12 * ah)
        a = np.arccos(((THIGH ** 2 + l * l - SHIN ** 2) / (2 * THIGH * l)).clip(-1, 1))[:, None]; t = m * np.cos(a) + q * np.sin(a); c["feet"][:, f] = hip + m * l[:, None]; u = unit(c["feet"][:, f] - hip - t * THIGH)
        for d, k in ((t, f"thigh{f}"), (u, f"shin{f}")): z = R[:, b(k)][:, :, 2]; z = unit(z - d * np.sum(z * d, 1, keepdims=True)); R[:, b(k)] = np.stack([np.cross(-d, z), -d, z], -1)
    # the toes lie on the ground as long as the ball of the foot does
    for f in (0, 1):
        g = np.zeros(n); F = R[:, b(f"foot{f}")]
        for _, on, off in (e for e in ev if e[0] == f): g = np.maximum(g, soft((i - on - .12 * min(off - on, 25) + 2) / 4) * soft((off + 2 - i) / 4))
        x = unit(F[:, :, 0] * [1, 0, 1]); y = np.tile([0, 1.0, 0], (n, 1)); q = R[:, b(f"toe{f}")]; R[:, b(f"toe{f}")] = fixed(q + (np.stack([x, y, np.cross(x, y)], -1) - q) * g[:, None, None])
    F = [R[:, b(f"foot{f}")] for f in (0, 1)]; c["toes"] = np.stack([c["feet"][:, f] + F[f][:, :, 0] * BALL - F[f][:, :, 1] * 0.069 for f in (0, 1)], 1); return c, ev
def swing(c, k):
    """The arms swing k times as far as they did, ahead and back, about where they hang; and they hang as is measured on adults who walk: some 7 degrees behind the plumb line on the whole and no more than 6 out from the body (these people wore suits full of markers and held them away from it)."""
    if k == 1: return
    R = c["R"]; h = unit(R[:, 0, :, 0] * [1, 0, 1]); h = unit(smooth(h, 4)); z = np.stack([-h[:, 2], np.zeros(len(h)), h[:, 0]], 1)
    for f in (0, 1):
        u, w = BONES.index(f"upper{f}"), BONES.index(f"fore{f}"); d = -R[:, u, :, 1]; a = np.arctan2((d * h).sum(1), -d[:, 1]); s = 1 if f == 0 else -1; o = np.arctan2((d * z).sum(1) * s, -d[:, 1])
        r = about(z, (k - 1) * (a - a.mean()) + min(0, np.radians(-7) - a.mean())) @ about(h, s * (max(0, np.median(o) - np.radians(6)) + .4 * (o - np.median(o)))); R[:, u] = r @ R[:, u]; R[:, w] = r @ R[:, w]
def touches(c):
    """When each foot comes down and leaves again: [foot, first, last picture], in the order they come down. A foot is down while its ankle or its toe joint is low and nearly at rest."""
    out = []; dt = c["dt"]; n = len(c["hips"])
    for f in (0, 1):
        a, t = c["feet"][:, f], c["toes"][:, f]; va = np.linalg.norm(np.gradient(a, dt, axis=0), axis=1); vt = np.linalg.norm(np.gradient(t, dt, axis=0), axis=1); hip = np.linalg.norm(np.gradient(c["hips"], dt, axis=0), axis=1); most = np.clip(0.33 * hip + 0.25, 0.4, 1.35)
        down = ((vt < most) & (t[:, 1] < c["low"] + 0.045)) | ((va < most) & (a[:, 1] < 0.125)); i = 0
        while i < n:
            if not down[i]: i += 1; continue
            j = i
            while j + 1 < n and (down[j + 1] or (j + 2 < n and down[j + 2])): j += 1
            if j - i >= 2: out.append([f, i, j])
            i = j + 1
    return sorted(out, key=lambda q: q[1])
