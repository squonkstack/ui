#!/usr/bin/env node
// Renders the two transparent PNGs in the README:
//
//   media/readme/splash.png         Themed component collage, from real components
//   media/readme/docs-display.png   The live Button docs, in a plain display frame
//
//   npm run generate:readme-media
//   npm run generate:readme-media -- http://localhost:6006
//
// The splash is this repo's components (Vite + Playwright, omitBackground).
// The display is a screenshot of ui.squonkstack.io composited into a generic
// frame — no brand mark. Both are captured at 2×. pngquant and oxipng, when
// they are on PATH, compress the files; the result should stay under about 1 MB.
//
// Also writes light and dark composites to /opt/cursor/artifacts when that
// directory exists, so a review can see the PNGs on white and on #0d1117.
/* global document, HTMLLinkElement -- callbacks passed to page.evaluate run in the page */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "playwright";

const root = resolve(import.meta.dirname, "..");
const mediaDir = resolve(root, "media/readme");
const site = (process.argv[2] ?? "https://ui.squonkstack.io").replace(/\/$/, "");
const DOCS_PATH = "/?path=/docs/functional-button--docs";
const GITHUB_DARK = "#0d1117";
const SPLASH_DPR = 2;
const DOCS_VIEWPORT = { width: 1440, height: 1000 };
const DOCS_DPR = 2;
const MAX_BYTES = 1_000_000;
const ARTIFACTS = "/opt/cursor/artifacts";

const THEME_FONTS = [
  "Nunito",
  "Source Serif 4",
  "Newsreader",
  "JetBrains Mono",
  "IBM Plex Mono",
  "Geist",
  "Archivo",
  "Archivo Narrow",
  "Sora",
  "Plus Jakarta Sans",
  "Atkinson Hyperlegible Next",
];

function optimize(file) {
  const before = statSync(file).size;
  const quant = `${file}.quant.png`;
  try {
    execFileSync(
      "pngquant",
      ["--quality=78-96", "--speed", "1", "--force", "--skip-if-larger", "--output", quant, file],
      { stdio: ["ignore", "ignore", "inherit"] }
    );
    if (existsSync(quant)) {
      writeFileSync(file, readFileSync(quant));
      unlinkSync(quant);
    }
  } catch (error) {
    // 98: quality not met and nothing written. 99: not smaller, so skipped.
    const status = error && error.status;
    if (status !== 98 && status !== 99) {
      console.warn(`pngquant skipped (${error.message ?? error})`);
    }
  }
  try {
    execFileSync("oxipng", ["-o", "4", "--strip", "safe", "--alpha", file], {
      stdio: ["ignore", "ignore", "inherit"],
    });
  } catch (error) {
    console.warn(`oxipng skipped (${error.message ?? error})`);
  }
  const after = statSync(file).size;
  console.log(
    `${file.slice(root.length + 1)}: ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB`
  );
  if (after > MAX_BYTES) {
    throw new Error(`${file} is ${after} bytes, over the ${MAX_BYTES} byte budget`);
  }
}

/** Corners stay clear and the middle stays a solid card or screen. */
async function verifyAlpha(browser, file) {
  const bytes = readFileSync(file);
  const page = await browser.newPage({ viewport: { width: 32, height: 32 }, deviceScaleFactor: 1 });
  try {
    const dataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    await page.setContent(`<!doctype html><img id="shot" alt="" src="${dataUrl}">`);
    const result = await page.locator("#shot").evaluate(async (img) => {
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const alphaAt = (x, y) => ctx.getImageData(x, y, 1, 1).data[3];
      const w = canvas.width;
      const h = canvas.height;
      return {
        corners: [alphaAt(0, 0), alphaAt(w - 1, 0), alphaAt(0, h - 1), alphaAt(w - 1, h - 1)],
        middle: alphaAt(Math.round(w / 2), Math.round(h / 2)),
      };
    });
    if (result.corners.some((alpha) => alpha !== 0)) {
      throw new Error(`${file} corners are not transparent (${result.corners.join(", ")})`);
    }
    if (result.middle !== 255) {
      throw new Error(`${file} centre is not opaque (alpha ${result.middle})`);
    }
  } finally {
    await page.close();
  }
}

/**
 * Trim fully clear margins, leaving `pad` pixels, and report whether the
 * painted pixels ran into the edge of the capture (a clipped shadow).
 * Returns the trimmed PNG bytes. Runs in Chromium so the alpha scan does
 * not need an image library.
 */
async function trimPng(browser, bytes, pad) {
  const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 640, height: 480 } });
  try {
    const dataUrl = `data:image/png;base64,${bytes.toString("base64")}`;
    await page.setContent(`<!doctype html><img id="shot" alt="" src="${dataUrl}">`);
    await page.locator("#shot").evaluate((img) => img.decode());
    const result = await page.locator("#shot").evaluate(async (img, padPx) => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let minX = width;
      let minY = height;
      let maxX = -1;
      let maxY = -1;
      let opaque = 0;
      for (let y = 0; y < height; y += 1) {
        const row = y * width * 4;
        for (let x = 0; x < width; x += 1) {
          const alpha = data[row + x * 4 + 3];
          if (alpha === 0) continue;
          if (alpha === 255) opaque += 1;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
      if (maxX < 0) throw new Error("capture is fully transparent");
      const touches =
        minX === 0 || minY === 0 || maxX === width - 1 || maxY === height - 1;
      const x0 = Math.max(0, minX - padPx);
      const y0 = Math.max(0, minY - padPx);
      const x1 = Math.min(width, maxX + 1 + padPx);
      const y1 = Math.min(height, maxY + 1 + padPx);
      const w = x1 - x0;
      const h = y1 - y0;
      const out = document.createElement("canvas");
      out.width = w;
      out.height = h;
      out.getContext("2d").drawImage(canvas, x0, y0, w, h, 0, 0, w, h);
      return { dataUrl: out.toDataURL("image/png"), width: w, height: h, opaque, touches };
    }, pad);
    const trimmed = Buffer.from(result.dataUrl.split(",")[1], "base64");
    return { ...result, bytes: trimmed };
  } finally {
    await page.close();
  }
}

async function composite(browser, pngBytes, background, outFile) {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  try {
    const dataUrl = `data:image/png;base64,${pngBytes.toString("base64")}`;
    await page.setContent(`<!doctype html><img id="shot" alt="" src="${dataUrl}">`);
    const size = await page.locator("#shot").evaluate(async (img) => {
      await img.decode();
      return { width: img.naturalWidth, height: img.naturalHeight };
    });
    await page.setViewportSize(size);
    await page.setContent(`<!doctype html>
<style>
  html, body { margin: 0; width: ${size.width}px; height: ${size.height}px; background: ${background}; }
  img { display: block; width: ${size.width}px; height: ${size.height}px; }
</style>
<img alt="" src="${dataUrl}">`);
    await page.locator("img").evaluate((img) => img.decode());
    mkdirSync(resolve(outFile, ".."), { recursive: true });
    await page.screenshot({ path: outFile, type: "png" });
  } finally {
    await page.close();
  }
}

async function sampleCardAlphas(browser, page, pngBytes) {
  const samples = await page.locator("[data-slot]").evaluateAll((nodes) =>
    nodes.map((node) => {
      const box = node.getBoundingClientRect();
      return {
        slot: node.getAttribute("data-slot"),
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
      };
    })
  );
  const checker = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 640, height: 480 } });
  try {
    const dataUrl = `data:image/png;base64,${pngBytes.toString("base64")}`;
    await checker.setContent(`<!doctype html><img id="shot" alt="" src="${dataUrl}">`);
    const alphas = await checker.locator("#shot").evaluate(
      async (img, { points, dpr }) => {
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        return points.map((point) => {
          const px = Math.min(canvas.width - 1, Math.max(0, Math.round(point.x * dpr)));
          const py = Math.min(canvas.height - 1, Math.max(0, Math.round(point.y * dpr)));
          const pixel = ctx.getImageData(px, py, 1, 1).data;
          return { slot: point.slot, alpha: pixel[3], x: px, y: py };
        });
      },
      { points: samples, dpr: SPLASH_DPR }
    );
    const soft = alphas.filter((sample) => sample.alpha !== 255);
    if (soft.length) {
      throw new Error(
        `card pixels are not opaque: ${soft.map((s) => `${s.slot}@${s.x},${s.y} alpha ${s.alpha}`).join("; ")}`
      );
    }
  } finally {
    await checker.close();
  }
}

async function renderSplash(browser) {
  const server = await createServer({
    configFile: false,
    root,
    appType: "mpa",
    plugins: [react()],
    resolve: { tsconfigPaths: true },
    css: { modules: { generateScopedName: "squonk_[local]_[hash:base64:5]" } },
    server: { host: "127.0.0.1", port: 0, strictPort: false },
    logLevel: "warn",
  });
  await server.listen();
  try {
    const address = server.httpServer?.address();
    if (!address || typeof address === "string") throw new Error("splash server has no port");
    const context = await browser.newContext({
      viewport: { width: 1600, height: 1400 },
      deviceScaleFactor: SPLASH_DPR,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${address.port}/scripts/readme-media/index.html`, {
      waitUntil: "networkidle",
    });
    await page.locator("#readme-splash").waitFor();
    await page.getByText("Kia ora, Aroha").waitFor();
    await page.getByText("$24.8k").first().waitFor();
    await page.getByText("Whirinaki 11").waitFor();
    await page.waitForFunction(() => {
      const link = document.getElementById("example-theme-fonts");
      return link instanceof HTMLLinkElement && link.sheet !== null;
    });
    const missing = await page.evaluate(async (families) => {
      const faces = [];
      for (const family of families) {
        const loaded = await document.fonts.load(`16px "${family}"`);
        const bold = await document.fonts.load(`700 20px "${family}"`);
        const ok = document.fonts.check(`16px "${family}"`) || loaded.length > 0 || bold.length > 0;
        if (!ok) faces.push(family);
      }
      await document.fonts.ready;
      return faces;
    }, THEME_FONTS);
    if (missing.length) {
      const href = await page.locator("#example-theme-fonts").getAttribute("href");
      throw new Error(`example theme fonts did not load: ${missing.join(", ")}\n${href}`);
    }
    // One frame after fonts, so the cards reflow onto the real type.
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const size = await page.locator("#readme-splash").evaluate((el) => {
      const box = el.getBoundingClientRect();
      return { width: Math.ceil(box.width), height: Math.ceil(box.height) };
    });
    await page.setViewportSize(size);
    const raw = await page.screenshot({ omitBackground: true, type: "png", animations: "disabled" });
    await sampleCardAlphas(browser, page, raw);
    await context.close();
    const trimmed = await trimPng(browser, raw, 24);
    if (trimmed.touches) {
      throw new Error("splash shadows are clipped by the capture; increase the stage padding");
    }
    if (trimmed.opaque < 1000) throw new Error("splash has almost no opaque pixels");
    console.log(`splash ${trimmed.width}×${trimmed.height}, ${trimmed.opaque} opaque pixels`);
    return trimmed.bytes;
  } finally {
    await server.close();
  }
}

function displayFrame(shot) {
  // A generic display: a metal bezel, a short neck and a foot. No logo,
  // no camera, no brand silhouette. The tilt is slight so the docs stay readable.
  return `<!doctype html>
<style>
  html, body { margin: 0; background: transparent; }
  .stage {
    width: max-content;
    padding: 108px 132px 128px;
  }
  .display {
    width: 1120px;
    transform: perspective(2200px) rotateX(4deg) rotateY(-8deg);
    transform-origin: 50% 60%;
  }
  .bezel {
    box-sizing: border-box;
    padding: 14px 14px 16px;
    border-radius: 20px;
    background: linear-gradient(180deg, #6d727b 0%, #4a4f58 7%, #2e3238 18%, #262a30 100%);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.38),
      inset 0 -1px 0 rgb(0 0 0 / 0.4),
      0 0 0 1px rgb(255 255 255 / 0.14),
      0 28px 54px rgb(0 0 0 / 0.48),
      0 8px 16px rgb(0 0 0 / 0.32);
  }
  .screen {
    border-radius: 6px;
    overflow: hidden;
    background: #111;
    line-height: 0;
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.55);
  }
  .screen img { display: block; width: 100%; height: auto; }
  .neck {
    width: 92px;
    height: 36px;
    margin: -2px auto 0;
    background: linear-gradient(180deg, #3a3e45, #2a2e34);
    clip-path: polygon(22% 0, 78% 0, 100% 100%, 0 100%);
  }
  .foot {
    width: 220px;
    height: 10px;
    margin: 0 auto;
    border-radius: 0 0 8px 8px;
    background: #2a2e34;
    box-shadow: 0 0 0 1px rgb(255 255 255 / 0.08), 0 12px 22px rgb(0 0 0 / 0.4);
  }
</style>
<div class="stage">
  <div class="display">
    <div class="bezel"><div class="screen"><img alt="" src="${shot}"></div></div>
    <div class="neck"></div>
    <div class="foot"></div>
  </div>
</div>`;
}

async function renderDocs(browser) {
  const context = await browser.newContext({
    viewport: DOCS_VIEWPORT,
    deviceScaleFactor: DOCS_DPR,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(`${site}${DOCS_PATH}`, { waitUntil: "networkidle", timeout: 60000 });
  const preview = page.frameLocator("#storybook-preview-iframe");
  await preview.getByRole("heading", { level: 1, name: "Button" }).waitFor();
  await preview.getByRole("columnheader", { name: "CONTROL" }).waitFor();
  await preview.getByRole("button", { name: "Save changes" }).first().waitFor();
  await page.waitForTimeout(600);
  const shot = (await page.screenshot({ type: "png", animations: "disabled" })).toString("base64");
  await context.close();

  const frame = await browser.newContext({
    viewport: { width: 1700, height: 1400 },
    deviceScaleFactor: DOCS_DPR,
    reducedMotion: "reduce",
  });
  const framed = await frame.newPage();
  await framed.setContent(displayFrame(`data:image/png;base64,${shot}`));
  await framed.locator("img").evaluate((img) => img.decode());
  const stage = framed.locator(".stage");
  const size = await stage.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return { width: Math.ceil(box.width), height: Math.ceil(box.height) };
  });
  await framed.setViewportSize({ width: size.width + 16, height: size.height + 16 });
  const raw = await stage.screenshot({ omitBackground: true, type: "png", animations: "disabled" });
  await frame.close();
  const trimmed = await trimPng(browser, raw, 20);
  if (trimmed.touches) {
    throw new Error("docs display is clipped by the capture; increase the frame padding");
  }
  if (trimmed.opaque < 1000) throw new Error("docs display has almost no opaque pixels");
  console.log(`docs display ${trimmed.width}×${trimmed.height}`);
  return trimmed.bytes;
}

const browser = await chromium.launch();
try {
  mkdirSync(mediaDir, { recursive: true });
  const splash = await renderSplash(browser);
  const splashFile = resolve(mediaDir, "splash.png");
  writeFileSync(splashFile, splash);
  optimize(splashFile);
  await verifyAlpha(browser, splashFile);

  const docs = await renderDocs(browser);
  const docsFile = resolve(mediaDir, "docs-display.png");
  writeFileSync(docsFile, docs);
  optimize(docsFile);
  await verifyAlpha(browser, docsFile);

  try {
    mkdirSync(ARTIFACTS, { recursive: true });
  } catch {
    /* artifacts dir is optional outside a review run */
  }
  if (statSafe(ARTIFACTS)) {
    const splashPng = readFileSync(splashFile);
    const docsPng = readFileSync(docsFile);
    await composite(browser, splashPng, "#ffffff", resolve(ARTIFACTS, "splash-on-white.png"));
    await composite(browser, splashPng, GITHUB_DARK, resolve(ARTIFACTS, "splash-on-dark.png"));
    await composite(browser, docsPng, "#ffffff", resolve(ARTIFACTS, "docs-display-on-white.png"));
    await composite(browser, docsPng, GITHUB_DARK, resolve(ARTIFACTS, "docs-display-on-dark.png"));
    console.log(`composites in ${ARTIFACTS}`);
  }
} finally {
  await browser.close();
}

function statSafe(dir) {
  try {
    return statSync(dir).isDirectory();
  } catch {
    return false;
  }
}
