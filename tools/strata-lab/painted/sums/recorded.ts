// @ts-nocheck (runs in Node, whose types this project does not have)
// The recordings the travellers move by (motion/people), for what is reckoned outside the page. Whoever runs it is a script of this folder (walk.mjs).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { People } from "../motion/goer";
import { unpack } from "../motion/people";
let made;
export function recorded() { if (!made) { const b = readFileSync(join(dirname(process.argv[1]), "motion/people/people.bin")); made = new People(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); } return made; }
