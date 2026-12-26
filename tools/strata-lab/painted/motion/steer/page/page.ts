// The page where the owner steers the bare figure (2026-12-26: "an interactive page where I can control the bare figures by keyboard so iteration will be even quicker"). `node page/build.mjs OUT.html`.
// "Mark a problem" keeps everything that led there: how the mover was some seconds before, and each picture's time and keys since; `page/again.ts` plays it once more, exactly.
import * as THREE from "three";
import type { Pose } from "../../stride";
import { Drawn } from "../drawn";
import { Figure } from "../figure";
import { Mover } from "../mover";
declare const __MADE__: string;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, WALK = 1.35, RUN = 3.4;
const canvas = $<HTMLCanvasElement>("view"), R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.25, 160);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const sky = new THREE.HemisphereLight("#ffffff", "#9aa27c", 1.5), sun = new THREE.DirectionalLight("#fff0d8", 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 20 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; S.add(sky, sun, sun.target);
// the field: a line every metre, a stronger one every five
const field = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { ink: { value: new THREE.Color() }, mid: { value: new THREE.Vector2() } }, vertexShader: "varying vec2 q;void main(){vec4 w=modelMatrix*vec4(position,1.);q=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}", fragmentShader: "varying vec2 q;uniform vec3 ink;uniform vec2 mid;float l(float s,float w){vec2 p=abs(fract(q/s-.5)-.5)*s,f=fwidth(q);vec2 a=clamp((w*.5+f*.5-p)/f,0.,1.)*clamp(w/f,0.,1.);return max(a.x,a.y);}void main(){float a=max(l(1.,.014)*.55,l(5.,.035));a*=exp(-distance(q,mid)*.045);gl_FragColor=vec4(ink,a*.55);}" });
const flat = new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), ground = new THREE.Mesh(flat, new THREE.MeshStandardMaterial({ roughness: 1 })), lines = new THREE.Mesh(flat, field); ground.receiveShadow = true; lines.position.y = 0.0015; lines.renderOrder = 1; S.add(ground, lines); S.fog = new THREE.Fog("#fff", 18, 90);
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
const paint = () => { const d = dark(), back = d ? "#31424a" : "#e4e8d2"; S.background = new THREE.Color(back); (S.fog as THREE.Fog).color.set(back); (ground.material as THREE.MeshStandardMaterial).color.set(d ? "#46584a" : "#c3cb98"); field.uniforms.ink.value.set(d ? "#dfe8cf" : "#58663c"); sky.intensity = d ? 0.95 : 1.5; sun.intensity = d ? 2.1 : 2.6; };
paint(); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paint); const themes = new MutationObserver(paint); themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
const size = () => { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; size(); addEventListener("resize", size);
const m = new Mover(), shown = new Drawn(m), me = new Figure(S);
// what is asked
const held = new Set<string>(), stick = { x: 0, y: 0 }; let mine = false, wants = 0, speed = 1, close = false, dir = 0;
const KEYS: Record<string, string> = { KeyW: "ArrowUp", KeyA: "ArrowLeft", KeyS: "ArrowDown", KeyD: "ArrowRight", ShiftLeft: "Shift", ShiftRight: "Shift" };
// (the longer the space bar is held, the stronger: they gather meanwhile)
let since = 0; const press = () => { since = performance.now(); }, letGo = () => { if (since) wants = Math.round(100 * (0.3 + 0.7 * Math.max(0, Math.min(1, (performance.now() - since - 110) / 520)))) / 100; since = 0; };
const light = () => document.querySelectorAll<HTMLElement>("kbd[data-k]").forEach((k) => k.classList.toggle("on", held.has(k.dataset.k!)));
const touch = matchMedia("(pointer: coarse)").matches; if (touch) $("hint").textContent = "It walks by itself until you take over with the stick. Push it all the way to run.";
const take = () => { if (mine) return; mine = true; $("hint").textContent = "Look for anything that isn't smooth."; };
addEventListener("keydown", (e) => {
  if (paused) return void (e.key === "Escape" && goOn()); const k = KEYS[e.code] ?? e.code; if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (k.startsWith("Arrow") || k === "Space" || k === "Shift") { if (k !== "Shift") e.preventDefault(); if (k === "Space" && !held.has(k)) press(); held.add(k); if (k !== "Shift") take(); light(); }
  else if (k === "Digit1" || k === "Digit2" || k === "Digit3") pace([1, 0.5, 0.25][+k[5] - 1]); else if (k === "KeyF") feet(); else if (k === "KeyM") e.preventDefault(), pause();
});
addEventListener("keyup", (e) => { const k = KEYS[e.code] ?? e.code; if (k === "Space" && held.has(k)) letGo(); held.delete(k); light(); }); addEventListener("blur", () => { held.clear(); since = 0; light(); });
// (the browser would press a button again with the space bar)
document.querySelectorAll<HTMLButtonElement>("#bar button").forEach((b) => b.addEventListener("click", () => { b.blur(); canvas.focus(); }));
const pace = (s: number) => { speed = s; for (const [id, v] of [["t1", 1], ["t2", 0.5], ["t4", 0.25]] as const) $(id).setAttribute("aria-pressed", String(v === s)); }, feet = () => { close = !close; $("feet").setAttribute("aria-pressed", String(close)); };
$("t1").onclick = () => pace(1); $("t2").onclick = () => pace(0.5); $("t4").onclick = () => pace(0.25); $("feet").onclick = feet; $("mark").onclick = () => pause();
// the camera: beside the figure, turned by dragging
let turn = 0.42, tilt = 0.13, zoom = 1, near = 0; const fingers = new Map<number, [number, number]>(); let apart = 0;
canvas.addEventListener("pointerdown", (e) => { canvas.focus(); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); apart = 0; });
canvas.addEventListener("pointermove", (e) => { const p = fingers.get(e.pointerId); if (!p) return; if (fingers.size === 1) { turn -= (e.clientX - p[0]) * 0.006; tilt = Math.max(-0.02, Math.min(1.35, tilt + (e.clientY - p[1]) * 0.005)); } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (apart) zoom = Math.max(0.35, Math.min(3, (zoom * apart) / d)); apart = d; } });
for (const n of ["pointerup", "pointercancel"] as const) canvas.addEventListener(n, (e) => fingers.delete(e.pointerId)); canvas.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.max(0.35, Math.min(3, zoom * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
{ const s = $("stick"), move = (e: PointerEvent) => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 42, y = (r.top + r.height / 2 - e.clientY) / 42, l = Math.max(1, Math.hypot(x, y)); (stick.x = x / l), (stick.y = y / l); $("knob").style.translate = `${stick.x * 42}px ${-stick.y * 42}px`; take(); }; let on = false; s.addEventListener("pointerdown", (e) => { on = true; s.setPointerCapture(e.pointerId); move(e); }); s.addEventListener("pointermove", (e) => on && move(e)); for (const n of ["pointerup", "pointercancel"] as const) s.addEventListener(n, () => { on = false; stick.x = stick.y = 0; $("knob").style.translate = "0px 0px"; }); { const b = $("leap"); b.addEventListener("pointerdown", (e) => { b.setPointerCapture(e.pointerId); press(); take(); }); for (const n of ["pointerup", "pointercancel"] as const) b.addEventListener(n, letGo); } }
/** By itself, until somebody takes over: walk, run, a leap, round again, stand, a jump. */
const LEAPS = [[7, 1], [9.6, 0.35], [14, 0.6], [18, 0.9]], alone = (t: number): [number, number, number, number] => { const q = t % 22, a = Math.PI / 2, l = LEAPS.find(([x]) => q >= x && q < x + 0.05)?.[1] ?? 0, g = LEAPS.some(([x, m]) => m > 0.5 && q > x - 0.42 && q < x) ? 1 : 0, [v, d] = q < 1 ? [0, a] : q < 4.4 ? [WALK, a] : q < 10.6 ? [RUN, a + (q > 8.6 ? 0.9 : 0)] : q < 11.6 ? [RUN, a + 2.2] : q < 15.6 ? [WALK, a + Math.PI] : q < 19.6 ? [0, a + Math.PI] : [WALK, 2 * a + Math.PI]; return [v, d, l, g]; };
// everything that happened lately: how the mover was every few seconds, each picture's time and keys, and what was seen
type Frame = { dt: number; v: number; yaw: number; leap: number; gather: 0 | 1; o: Pose }; let saves: { at: number; text: string }[] = [], frames: Frame[] = [], base = 0;
const remember = (f: Frame) => { frames.push(f); const n = base + frames.length; if (n - (saves[saves.length - 1]?.at ?? -1e9) >= 240) saves.push({ at: n, text: m.save() }); while (saves.length > 1 && n - saves[1].at > 900) saves.shift(); if (base < saves[0].at) { const d = saves[0].at - base; if (d > 0 && frames.length > d) frames.splice(0, d), (base += d); } };
let paused = false, at = 0;
const when = $<HTMLInputElement>("when"), pause = () => { if (paused || frames.length < 5) return; paused = true; held.clear(); since = 0; light(); stick.x = stick.y = 0; const n = Math.min(frames.length, 700); when.min = String(frames.length - n); when.max = String(frames.length - 1); when.value = when.max; at = frames.length - 1; $("bar").hidden = true; $("marked").hidden = false; $("said").textContent = ""; $<HTMLButtonElement>("send").disabled = false; when.focus(); };
const goOn = () => { paused = false; $("marked").hidden = true; $("bar").hidden = false; $<HTMLInputElement>("what").value = ""; canvas.focus(); };
when.oninput = () => { at = +when.value; }; $("back").onclick = goOn;
$<HTMLFormElement>("marked").onsubmit = async (e) => {
  e.preventDefault(); const said = $("said"), send = $<HTMLButtonElement>("send"); send.disabled = true; said.textContent = "Saving…";
  const doc = { what: $<HTMLInputElement>("what").value.trim(), made: __MADE__, saved: new Date().toISOString(), start: saves[0].text, moment: at, before: base, from: saves[0].at - base, log: frames.map((f) => `${f.dt},${f.v},${f.yaw},${f.leap},${f.gather}`).join(";"), camera: [turn, tilt, zoom, close ? 1 : 0].map((x) => +x.toFixed(3)), size: [innerWidth, innerHeight, devicePixelRatio] };
  try { const db = await Promise.race([(window as any).claude?.use("db"), new Promise((r) => setTimeout(r, 12000, null))]) as any; if (!db) throw new Error("no store"); await db.doc(`marks/${Date.now().toString(36)}`).set(doc); said.textContent = "Saved. Claude can now play exactly this moment."; }
  catch { said.textContent = "It could not be saved. Please say in the chat what you saw."; send.disabled = false; }
};
let low = 0, last = 0, clock = 0, X = 0, Z = 0; const look = new THREE.Vector3(), spot = new THREE.Vector3();
function frame(now: number) {
  requestAnimationFrame(frame); const real = Math.min(0.05, Math.max(0.001, (now - (last || now - 16.7)) / 1000)); last = now; near += ((close ? 1 : 0) - near) * (1 - Math.exp(-real * 7));
  let o: Pose;
  if (paused) o = frames[at].o;
  else {
    const dt = Math.max(1000, Math.round(real * speed * 1e6)); clock += dt / 1e6; let v = 0, leap = 0, gather = 0, x = (held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0) + stick.x, y = (held.has("ArrowUp") ? 1 : 0) - (held.has("ArrowDown") ? 1 : 0) + stick.y; const l = Math.hypot(x, y);
    if (mine) { leap = wants; gather = since && performance.now() - since > 90 ? 1 : 0; if (l > 0.15) { dir = Math.atan2(x, y) + turn; const far = Math.min(1, Math.hypot(stick.x, stick.y)); v = l > 0 && far > 0.15 ? (far > 0.85 ? RUN : WALK * Math.min(1, far * 1.4)) : held.has("Shift") ? RUN : WALK; } } else { let a: number; [v, a, leap, gather] = alone(clock); dir = a; }
    wants = 0; dir = Math.round(dir * 1e4) / 1e4; v = Math.round(v * 1e3) / 1e3; m.gather = gather; if (leap) m.leap(leap); shown.step(dt / 1e6, { v, yaw: dir }); o = shown.pose(); remember({ dt, v, yaw: dir, leap, gather: gather ? 1 : 0, o });
    // (the camera goes along evenly)
    const k = 1 - Math.exp((-4 * dt) / 1e6), sx = Math.sin(m.yaw) * m.v, sz = Math.cos(m.yaw) * m.v; X += (sx * dt) / 1e6; Z += (sz * dt) / 1e6; X += (o.at[0] - X) * k; Z += (o.at[2] - Z) * k;
  }
  if (paused) (X = o.at[0]), (Z = o.at[2]);
  // (the panel must not hide the feet)
  { const to = paused ? $("marked").offsetHeight + 14 : 0; low += (to - low) * (1 - Math.exp(-real * 9)); const w = innerWidth, h = innerHeight; if (low > 0.5) cam.setViewOffset(w, h, 0, low * 0.5, w, h); else cam.clearViewOffset(); }
  me.show(o); const far = (5.4 - 2.9 * near) * zoom * (1 + (0.9 * low) / innerHeight) * Math.max(1, 0.9 / Math.max(0.45, cam.aspect)), high = 0.92 - 0.66 * near, px = X, pz = -Z; look.set(px, high, pz); cam.position.set(px - Math.sin(turn) * Math.cos(tilt) * far, Math.max(0.06, high + Math.sin(tilt) * far), pz + Math.cos(turn) * Math.cos(tilt) * far); cam.lookAt(look);
  // (the light goes along in steps of its own grid, so that no edge of a shadow crawls)
  const g = 5.2 / 2048; spot.set(Math.round(px / (g * 64)) * g * 64, 0, Math.round(pz / (g * 64)) * g * 64); sun.target.position.copy(spot).setY(0.8); sun.position.set(spot.x - 4.2, 7.8, spot.z + 3.4); field.uniforms.mid.value.set(px, pz); R.render(S, cam);
}
saves.push({ at: 0, text: m.save() }); requestAnimationFrame(frame); canvas.focus();
Object.assign(window, { walker: { m, shown, frames: () => frames, held, state: () => ({ mine, paused, clock }) } });
