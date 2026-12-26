// 8.55 15 A close look at how the three walk: beside them on the stone path through the high pass, in the morning light.
staged(() => 1.25);
const cam = camera([[0, { on: 5.5, right: 5.4, up: 1.9 }, { on: 0.4, right: 0, up: 1.25 }], [6, { on: 1, right: 6, up: 1.7 }, { on: 0, right: 0, up: 1.2 }], [15, { on: -5.5, right: 4.8, up: 2 }, { on: 0.6, right: 0, up: 1.15 }]]);
return (t, dt) => (alone(), cam(t, dt));
