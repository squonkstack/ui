#!/usr/bin/env node
/**
 * Writes `dist/plain.css`, the default theme for a page without React, with
 * the built package's own `plainCss`. Run by `npm run build`.
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const at = (file) => new URL(`../dist/${file}`, import.meta.url);
const { plainCss } = await import(at("theme/plain-css.mjs"));

await writeFile(at("plain.css"), `/* SquonkUI for a page without React. An app's own theme: @squonkstack/ui/plain-css. */\n${plainCss()}`);
console.log(`Wrote ${fileURLToPath(at("plain.css"))}`);
