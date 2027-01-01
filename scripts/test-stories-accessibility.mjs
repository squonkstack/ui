#!/usr/bin/env node
/**
 * Runs axe-core against every story of the built Storybook, in light and dark.
 *
 *   npm run build-storybook
 *   node scripts/test-stories-accessibility.mjs [--only <text in a story id>]
 *
 * A violation fails the run unless scripts/accessibility-exceptions.json accepts
 * it with a reason. An exception that no longer matches anything fails too, so
 * the list cannot outlive the problem it excuses. The full result is written to
 * test-results/accessibility/results.json.
 *
 * An automated audit finds a minority of accessibility problems. It adds to the
 * keyboard, focus and label assertions in the component tests; it does not
 * replace them, and a clean run is not a conformance claim.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

/** WCAG 2.2 A and AA, the level DESIGN_SYSTEM.md commits the defaults to. */
export const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

/** Rules about the whole document. A story is a fragment inside Storybook's page. */
export const PAGE_LEVEL_RULES = ["document-title", "html-has-lang", "bypass"];

const MODES = ["light", "dark"];
const MODE_STORAGE_KEY = "squonk-storybook-mode";

/**
 * Whether an exception covers a violation. `story` is a story id in which `*`
 * stands for any run of characters. `mode` is optional.
 *
 * @param {{ rule: string, story: string, mode?: string }} exception
 * @param {{ rule: string, story: string, mode: string }} violation
 */
export function exceptionCovers(exception, violation) {
  if (exception.rule !== violation.rule) return false;
  if (exception.mode && exception.mode !== violation.mode) return false;
  const pattern = exception.story
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${pattern}$`).test(violation.story);
}

/**
 * Splits violations into those an exception accepts and those it does not, and
 * finds exceptions that matched nothing.
 *
 * @param {{ rule: string, story: string, mode: string }[]} violations
 * @param {{ rule: string, story: string, mode?: string, reason: string }[]} exceptions
 */
export function applyExceptions(violations, exceptions) {
  const used = new Set();
  const accepted = [];
  const unaccepted = [];
  for (const violation of violations) {
    const index = exceptions.findIndex((exception) =>
      exceptionCovers(exception, violation)
    );
    if (index === -1) unaccepted.push(violation);
    else {
      used.add(index);
      accepted.push(violation);
    }
  }
  const stale = exceptions.filter((_, index) => !used.has(index));
  return { accepted, unaccepted, stale };
}

/** Exceptions must say which rule, which story and why. */
export function validateExceptions(exceptions) {
  const problems = [];
  if (!Array.isArray(exceptions))
    return ["The exceptions file must hold a JSON array."];
  exceptions.forEach((exception, index) => {
    for (const key of ["rule", "story", "reason"]) {
      if (typeof exception?.[key] !== "string" || !exception[key].trim())
        problems.push(`Exception ${index + 1} needs a "${key}".`);
    }
    if (exception?.mode !== undefined && !MODES.includes(exception.mode))
      problems.push(
        `Exception ${index + 1} has a mode that is not light or dark.`
      );
  });
  return problems;
}

const CONTENT_TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

function serve(root) {
  const server = createServer(async (request, response) => {
    try {
      const path = resolve(
        root,
        `.${decodeURIComponent(new URL(request.url, "http://localhost").pathname)}`
      );
      if (!path.startsWith(`${root}${sep}`) && path !== root) {
        response.writeHead(403).end();
        return;
      }
      const filename = path === root ? resolve(root, "index.html") : path;
      const body = await readFile(filename);
      response.writeHead(200, {
        "Content-Type":
          CONTENT_TYPES[extname(filename)] ?? "application/octet-stream",
      });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  return new Promise((done) =>
    server.listen(0, "127.0.0.1", () => done(server))
  );
}

async function auditStory(page, origin, story, axeSource) {
  let pageError = "";
  const onError = (error) => (pageError = error.message);
  page.on("pageerror", onError);
  try {
    await page.goto(`${origin}/iframe.html?id=${story.id}&viewMode=story`);
    const state = await page
      .waitForFunction(() => {
        const classes = globalThis.document.body.className;
        if (/sb-show-errordisplay/.test(classes)) return "error";
        return /sb-show-main/.test(classes) &&
          globalThis.document.querySelector("#storybook-root")
            ?.childElementCount
          ? "rendered"
          : false;
      })
      .then((handle) => handle.jsonValue())
      .catch(() => "timeout");
    if (state !== "rendered")
      return {
        error: `The story did not render (${state}). ${pageError}`.trim(),
      };
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.evaluate(() => globalThis.document.fonts.ready);
    // Text that is still fading in has too little contrast until it is done.
    // An animation that never ends, such as a spinner, is not waited for.
    await page.evaluate(() =>
      Promise.race([
        Promise.allSettled(
          globalThis.document
            .getAnimations()
            .filter(
              (one) =>
                one.playState === "running" &&
                Number.isFinite(one.effect?.getComputedTiming().endTime)
            )
            .map((one) => one.finished)
        ),
        new Promise((done) => globalThis.setTimeout(done, 2000)),
      ])
    );
    await page.evaluate(axeSource);
    const result = await page.evaluate(
      ({ tags, off }) =>
        globalThis.axe.run(globalThis.document, {
          runOnly: { type: "tag", values: tags },
          rules: Object.fromEntries(
            off.map((rule) => [rule, { enabled: false }])
          ),
          resultTypes: ["violations", "incomplete"],
        }),
      { tags: AXE_TAGS, off: PAGE_LEVEL_RULES }
    );
    return {
      passes: result.passes.length,
      incomplete: result.incomplete.map((item) => item.id),
      violations: result.violations.map((item) => ({
        rule: item.id,
        impact: item.impact,
        help: item.help,
        helpUrl: item.helpUrl,
        nodes: item.nodes.slice(0, 5).map((node) => ({
          target: node.target.join(" "),
          html: node.html.slice(0, 400),
          summary: node.failureSummary,
        })),
        nodeCount: item.nodes.length,
      })),
    };
  } finally {
    page.off("pageerror", onError);
  }
}

async function main() {
  const root = resolve("storybook-static");
  const output = resolve(
    process.env.ACCESSIBILITY_OUTPUT_DIR ?? "test-results/accessibility"
  );
  const only = process.argv.includes("--only")
    ? process.argv[process.argv.indexOf("--only") + 1]
    : "";
  const exceptionsPath = resolve(
    fileURLToPath(new URL("./accessibility-exceptions.json", import.meta.url))
  );
  const exceptions = JSON.parse(await readFile(exceptionsPath, "utf8"));
  const exceptionProblems = validateExceptions(exceptions);
  if (exceptionProblems.length) {
    for (const problem of exceptionProblems) console.error(problem);
    process.exit(1);
  }

  const index = JSON.parse(
    await readFile(resolve(root, "index.json"), "utf8")
  ).entries;
  const stories = Object.values(index)
    .filter(
      (entry) => entry.type === "story" && (!only || entry.id.includes(only))
    )
    .map((entry) => ({ id: entry.id, title: entry.title, name: entry.name }));
  if (stories.length === 0)
    throw new Error("No stories to audit. Run npm run build-storybook first.");

  const axeSource = await readFile(
    createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
    "utf8"
  );
  const server = await serve(root);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_BROWSER_CHANNEL
      ? { channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL }
      : {}),
  });
  const results = [];
  try {
    for (const mode of MODES) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        reducedMotion: "reduce",
        colorScheme: mode,
      });
      await context.addInitScript(
        ({ key, value }) => globalThis.localStorage.setItem(key, value),
        { key: MODE_STORAGE_KEY, value: mode }
      );
      const queue = [...stories];
      const worker = async () => {
        const page = await context.newPage();
        page.setDefaultTimeout(30000);
        for (let story = queue.shift(); story; story = queue.shift()) {
          results.push({
            story: story.id,
            title: story.title,
            name: story.name,
            mode,
            ...(await auditStory(page, origin, story, axeSource)),
          });
        }
        await page.close();
      };
      await Promise.all(
        Array.from(
          { length: Number(process.env.ACCESSIBILITY_WORKERS ?? 4) },
          worker
        )
      );
      await context.close();
    }
  } finally {
    await browser.close();
    await new Promise((done) => server.close(done));
  }

  results.sort(
    (a, b) => a.story.localeCompare(b.story) || a.mode.localeCompare(b.mode)
  );
  const failedToRender = results.filter((result) => result.error);
  const violations = results.flatMap((result) =>
    (result.violations ?? []).map((violation) => ({
      ...violation,
      story: result.story,
      mode: result.mode,
    }))
  );
  const { accepted, unaccepted, stale } = applyExceptions(
    violations,
    exceptions
  );
  // A filtered run cannot tell whether an exception for another story is stale.
  const staleToReport = only ? [] : stale;

  await mkdir(output, { recursive: true });
  const summary = {
    axeTags: AXE_TAGS,
    rulesOff: PAGE_LEVEL_RULES,
    stories: stories.length,
    audits: results.length,
    failedToRender: failedToRender.length,
    violations: unaccepted.length,
    acceptedExceptions: accepted.length,
    staleExceptions: staleToReport.length,
  };
  await writeFile(
    resolve(output, "results.json"),
    `${JSON.stringify({ summary, exceptions, results }, null, 2)}\n`
  );
  // The docs page Foundations/Accessibility report reads this summary. A
  // full run also places it in the built Storybook, where the page looks.
  const { buildAccessibilityReport } =
    await import("./accessibility-report.mjs");
  const report = `${JSON.stringify(
    buildAccessibilityReport(
      { summary, exceptions, results },
      {
        axeVersion: createRequire(import.meta.url)("axe-core/package.json")
          .version,
        generatedAt: new Date().toISOString(),
        exceptionCovers,
      }
    ),
    null,
    2
  )}\n`;
  await writeFile(resolve(output, "report.json"), report);
  if (!only) {
    await mkdir(resolve(root, "accessibility-report"), { recursive: true });
    await writeFile(resolve(root, "accessibility-report/report.json"), report);
  }

  for (const result of failedToRender)
    console.error(`${result.story} (${result.mode}): ${result.error}`);
  for (const violation of unaccepted) {
    console.error(
      `${violation.story} (${violation.mode}): ${violation.rule} [${violation.impact}] ${violation.help}`
    );
    for (const node of violation.nodes) console.error(`    ${node.target}`);
    console.error(`    ${violation.helpUrl}`);
  }
  for (const exception of staleToReport)
    console.error(
      `Exception no longer needed: ${exception.rule} on ${exception.story}. Remove it from scripts/accessibility-exceptions.json.`
    );
  console.log(JSON.stringify(summary));
  if (failedToRender.length || unaccepted.length || staleToReport.length)
    process.exit(1);
  console.log(`Accessibility audit passed: ${output}`);
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
