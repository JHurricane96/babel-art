// A video made in the page as it is drawn, by the graphics card where it can.
import { ArrayBufferTarget, Muxer } from "./mp4-muxer.mjs";
/** A video made as it is drawn, by the graphics card if it can. `add` takes a picture (anything a VideoFrame is made of) or RGBA pixels. */
export async function film({ w, h, fps, name, secs, mbps }) {
  // (32 MiB is the most one file may have on claude.ai)
  const rate = Math.min(mbps ? mbps * 1e6 : 16e6 * Math.sqrt((w * h) / (1920 * 1080)), (29e6 * 8) / Math.max(1, secs)),
    big = w * h > 1920 * 1088,
    tries = [["avc", big ? "avc1.640034" : "avc1.640029", "prefer-hardware"], ["avc", big ? "avc1.640034" : "avc1.640029", "no-preference"], ["vp9", big ? "vp09.00.51.08" : "vp09.00.41.08", "no-preference"]];
  let as;
  for (const [codec, string, hardwareAcceleration] of tries) {
    const config = { codec: string, width: w, height: h, framerate: fps, bitrate: Math.round(rate), hardwareAcceleration, latencyMode: "quality" };
    if (window.VideoEncoder && (await VideoEncoder.isConfigSupported(config).catch(() => ({}))).supported) {
      as = { codec, config };
      break;
    }
  }
  if (!as) throw new Error("this browser cannot make videos (no VideoEncoder): use Chrome or Edge");
  let bad;
  const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: as.codec, width: w, height: h, frameRate: fps }, fastStart: "in-memory" }),
    encoder = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (bad = e) });
  encoder.configure(as.config);
  let n = 0;
  return {
    codec: `${as.config.codec}, ${as.config.hardwareAcceleration}, ${(rate / 1e6).toFixed(0)} Mbit/s`,
    async add(picture) {
      await window.__deskGate?.();
      if (bad) throw bad;
      const t = { timestamp: Math.round((n * 1e6) / fps), duration: Math.round(1e6 / fps) },
        frame = picture instanceof Uint8Array ? new VideoFrame(picture, { ...t, format: "RGBA", codedWidth: w, codedHeight: h }) : new VideoFrame(picture, t);
      // (only the first is a whole picture: each further one showed as a pulse where little moves)
      encoder.encode(frame, { keyFrame: n === 0 });
      frame.close();
      n++;
      while (encoder.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2));
    },
    async end() {
      await encoder.flush();
      if (bad) throw bad;
      muxer.finalize();
      const blob = new Blob([muxer.target.buffer], { type: "video/mp4" });
      parent.postMessage({ desk: 1, type: "file", name, blob }, "*");
      return { frames: n, bytes: blob.size };
    },
  };
}
