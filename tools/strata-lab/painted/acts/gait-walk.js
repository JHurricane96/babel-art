// 8.55 15 A close look at how the three walk: beside them on the stone path through the high pass, in the morning light.
staged(() => 1.25);
const cam = camera([[0, { on: 6.5, right: 6.4, up: 1.9 }, { on: 0.6, right: 0, up: 1.2 }], [7, { on: 1.2, right: 8.6, up: 1.7 }, { on: 0.4, right: 0, up: 1.15 }], [15, { on: -6, right: 5.6, up: 2 }, { on: 0.8, right: 0, up: 1.15 }]]);
return (t, dt) => (alone(), cam(t, dt));
