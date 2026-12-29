// The page's worker and, with it, the animals' day: for those who make days beforehand (../worlds.mjs). The page never asks for `wild`, and the scenes the scout asks (scenes/index.ts) bring bodies and skeletons along: so they are not in the page's own.
import "../worker";
import { shown, wild } from "./plan";
const page = self.onmessage!;
self.onmessage = (e: MessageEvent) => {
  if (e.data.type !== "wild") return page.call(self, e);
  const post = (m: unknown) => (self as any).postMessage(m);
  try {
    const w = wild(e.data.land, e.data.road, e.data.long);
    post({ ...shown(w), took: w.took });
  } catch (err) {
    post({ error: (err as Error)?.stack ?? String(err), job: { type: "wild" } });
  }
};
