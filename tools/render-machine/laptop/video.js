// A video made in the page as it is drawn, by the graphics card where it can.
import { ArrayBufferTarget, Muxer } from "./mp4-muxer.mjs";
/** A video made as it is drawn, by the graphics card if it can. `add` takes a picture (anything a VideoFrame is made of) or RGBA pixels.
 *  One file may have 32 MiB on claude.ai, and the owner does not want that to cost a film any quality (2026-12-25): the rate is the same for a long film as for a short one, and the bytes are counted as they come (the
 *  card's encoder goes over what it is asked, and a film was lost so). A file that has `most` is closed, and the film goes on in the next from a whole picture on: NAME-1.mp4, NAME-2.mp4... `mbps`: another rate. */
export async function film({ w, h, fps, name, secs, mbps, most = 28e6 }) {
  const rate = mbps ? mbps * 1e6 : 16e6 * Math.sqrt((w * h) / (1920 * 1080)),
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
  let bad, n = 0, muxer, has = 0, config, whole = false;
  const names = [], sizes = [],
    open = () => ((has = 0), (muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: as.codec, width: w, height: h, frameRate: fps }, fastStart: "in-memory", firstTimestampBehavior: "offset" }))),
    close = (more) => {
      muxer.finalize();
      const blob = new Blob([muxer.target.buffer], { type: "video/mp4" });
      names.push(more || names.length ? name.replace(/(\.\w+)?$/, (x) => `-${names.length + 1}${x}`) : name); sizes.push(blob.size);
      parent.postMessage({ desk: 1, type: "file", name: names.at(-1), blob }, "*");
    },
    encoder = new VideoEncoder({
      output: (c, m) => {
        config = m?.decoderConfig ?? config;
        if (has >= most && c.type === "key") close(true), open(), (whole = false);
        muxer.addVideoChunk(c, { ...m, decoderConfig: config });
        has += c.byteLength;
      },
      error: (e) => (bad = e),
    });
  open();
  encoder.configure(as.config);
  return {
    codec: `${as.config.codec}, ${as.config.hardwareAcceleration}, ${(rate / 1e6).toFixed(rate < 1e7 ? 1 : 0)} Mbit/s`,
    async add(picture) {
      await window.__deskGate?.();
      if (bad) throw bad;
      const t = { timestamp: Math.round((n * 1e6) / fps), duration: Math.round(1e6 / fps) },
        frame = picture instanceof Uint8Array ? new VideoFrame(picture, { ...t, format: "RGBA", codedWidth: w, codedHeight: h }) : new VideoFrame(picture, t);
      // (only the first of a file is a whole picture: each further one showed as a pulse where little moves)
      const keyFrame = n === 0 || (has >= most && !whole);
      if (n && keyFrame) whole = true;
      encoder.encode(frame, { keyFrame });
      frame.close();
      n++;
      while (encoder.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2));
    },
    async end() {
      await encoder.flush();
      if (bad) throw bad;
      close();
      const mb = (b) => (b / 1e6).toFixed(1);
      parent.postMessage({ desk: 1, type: "log", text: `${name}: ${mb(sizes.reduce((a, b) => a + b))} MB${names.length > 1 ? ` in ${names.length} files (${sizes.map(mb).join(", ")}), which join as they are: for f in ${names.join(" ")}; do echo "file '$f'"; done >list; ffmpeg -f concat -i list -c copy ${name}` : ""}\n` }, "*");
      return { frames: n, bytes: sizes.reduce((a, b) => a + b), files: names };
    },
  };
}
