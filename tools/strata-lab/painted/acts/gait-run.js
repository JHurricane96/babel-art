// 42.36 17 The same as they begin to run, first at three times the pace and then at six, and come back to a walk.
staged((t) => 1.25 + 2.3 * step(1.5, 3.5, t) + 3.4 * step(7, 9, t) - 5.7 * step(12.5, 14.5, t));
const cam = camera([[0, { on: 4.5, right: 5.6, up: 1.8 }, { on: 0.4, right: 0, up: 1.25 }], [6, { on: 1.5, right: 8.4, up: 1.7 }, { on: 0.5, right: 0, up: 1.25 }], [12, { on: -1, right: 7.6, up: 1.7 }, { on: 0.7, right: 0, up: 1.25 }], [17, { on: -5, right: 5.6, up: 2 }, { on: 0.6, right: 0, up: 1.15 }]], { soft: 4 });
return (t, dt) => (alone(), cam(t, dt));
