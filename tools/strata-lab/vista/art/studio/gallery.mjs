// A page of pictures to show the owner: the PNGs given, each with a caption, in one self-contained
// HTML file (the images inside it), drawn with hard pixel edges, light or dark as the viewer's
// screen is. Publish it as an artifact, or send the file.
//
//   node tools/strata-lab/vista/art/studio/gallery.mjs OUT.html "Title" a.png "caption" b.png "caption" ...
//   A "file" of "#" starts a section: its caption is the heading, then "|", then a paragraph.
//   Files given as "a.png+b.png" sit side by side (old beside new).
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const [outFile, title, ...rest] = process.argv.slice(2);
if (!outFile || !title || !rest.length) {
  console.log('gallery.mjs OUT.html "Title" a.png "caption" [b.png "caption" ...]');
  process.exit(1);
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const figures = [],
  img = (file) => `<img src="data:image/png;base64,${readFileSync(file).toString("base64")}" alt="${esc(basename(file))}">`;
for (let i = 0; i < rest.length; i += 2) {
  const file = rest[i],
    caption = rest[i + 1] ?? basename(file);
  if (file === "#") {
    const [h, ...p] = caption.split("|");
    figures.push(`<section><h2>${esc(h.trim())}</h2>${p.length ? `<p>${esc(p.join("|").trim())}</p>` : ""}</section>`);
    continue;
  }
  const files = file.split("+");
  figures.push(`<figure class="n${files.length}"><div class="row">${files.map(img).join("")}</div><figcaption>${esc(caption)}</figcaption></figure>`);
}
writeFileSync(
  outFile,
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="claude:search" content="A gallery of pixel-art sprite studies for a generated landscape: contact sheets and small scenes, old beside new. Read top to bottom and compare the directions.">
<style>
:root { --bg: #f4f2ee; --fg: #23211e; --muted: #6b665e; --line: #dcd8d0; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #161513; --fg: #ece8e1; --muted: #a39d93; --line: #302d29; } }
:root[data-theme="dark"] { --bg: #161513; --fg: #ece8e1; --muted: #a39d93; --line: #302d29; }
body { margin: 0; background: var(--bg); color: var(--fg); font: 15px/1.5 system-ui, sans-serif; }
main { max-width: 1400px; margin: 0 auto; padding: 24px 16px 48px; }
h1 { font-size: 20px; font-weight: 600; margin: 0 0 20px; }
figure { margin: 0 0 32px; }
img { display: block; max-width: 100%; height: auto; image-rendering: pixelated; border: 1px solid var(--line); }
figcaption { color: var(--muted); margin-top: 8px; max-width: 70ch; }
h2 { font-size: 18px; font-weight: 600; margin: 40px 0 6px; padding-top: 16px; border-top: 1px solid var(--line); }
section p { margin: 0 0 16px; max-width: 70ch; }
.row { display: grid; gap: 8px; }
.n2 .row { grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); }
body { padding-left: max(0px, env(safe-area-inset-left, 0px)); }
</style>
</head>
<body><main><h1>${esc(title)}</h1>
${figures.join("\n")}
</main></body>
</html>
`,
);
console.log(outFile);
