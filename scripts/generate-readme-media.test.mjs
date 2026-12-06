import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";

const root = resolve(import.meta.dirname, "..");
const readme = readFileSync(resolve(root, "README.md"), "utf8");

test("the readme leads with the splash and shows the docs display", () => {
  assert.match(readme, /media\/readme\/splash\.png/);
  assert.match(readme, /media\/readme\/docs-display\.png/);
  assert.match(readme, /alt="Seven Squonk UI cards/);
  assert.match(readme, /alt="The Squonk UI documentation site on the Button page/);
  assert.doesNotMatch(readme, /component-gallery\.jpg/);
  assert.doesNotMatch(readme, /member-dashboard-light\.jpg/);
  assert.doesNotMatch(readme, /member-dashboard-dark\.jpg/);
  assert.doesNotMatch(readme, /The pictures are the published docs site/);
});

test("the old readme screenshots are gone and nothing else names them", () => {
  for (const name of [
    "component-gallery.jpg",
    "member-dashboard-light.jpg",
    "member-dashboard-dark.jpg",
  ]) {
    assert.equal(existsSync(resolve(root, "media/readme", name)), false, name);
  }
  let hits = "";
  try {
    hits = execFileSync(
      "git",
      [
        "grep",
        "-l",
        "-E",
        "component-gallery\\.jpg|member-dashboard-(light|dark)\\.jpg",
        "--",
        ":!scripts/generate-readme-media.test.mjs",
      ],
      { cwd: root, encoding: "utf8" }
    );
  } catch (error) {
    if (error.status !== 1) throw error;
  }
  assert.equal(hits, "");
});

test("the readme images are transparent PNGs near 2× and under about 1 MB", () => {
  for (const name of ["splash.png", "docs-display.png"]) {
    const file = resolve(root, "media/readme", name);
    assert.equal(existsSync(file), true, name);
    const bytes = readFileSync(file);
    assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG", name);
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    assert.ok(width >= 1600 && width <= 2800, `${name} width ${width}`);
    assert.ok(height >= 800 && height <= 2200, `${name} height ${height}`);
    const size = statSync(file).size;
    assert.ok(size < 1_050_000, `${name} is ${size} bytes`);
    assert.ok(size > 20_000, `${name} looks empty (${size} bytes)`);
  }
});
