import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { afterEach, describe, expect, it } from "vitest";
import { loadProject } from "../src/project.ts";
import { createServer } from "../src/server.ts";
import { bumpBetween, checkForUpdates, compareVersions, parseReleaseBody, upgradeNudge, upgradePlan, type Fetch } from "../src/upgrade.ts";

// A release body as semantic-release writes it, with a merge commit and its branch commit.
const BODY_2_3_0 = `## [2.3.0](https://github.com/squonkstack/ui/compare/v2.2.4...v2.3.0) (2026-12-16)

### ⚠ Upgrade notes

* **theme:** controls are 6px round instead of pills. Pass primitives={{ pillControls: true }}
to keep pills.

### Features

* **theme:** tighten the default corner radii ([5d5c614](https://github.com/squonkstack/ui/commit/5d5c614826da78fe8ef7abe86dcebe355a89389b))
* **theme:** tighten the default corner radii ([#42](https://github.com/squonkstack/ui/issues/42)) ([e117ab6](https://github.com/squonkstack/ui/commit/e117ab63138dd540f455b94839499937a19840a2))

### Bug Fixes

* **select:** keep the highlight ([cdde8fc](https://github.com/squonkstack/ui/commit/cdde8fc785ca0871061f5135929f8139bd707cb6))
`;
const BODY_3_0_0 = `## [3.0.0](https://github.com/squonkstack/ui/compare/v2.3.0...v3.0.0) (2026-12-20)

### ⚠ BREAKING CHANGES

* **theme:** the \`primitives\` export is gone; import it from @squonkstack/ui/theme.

### Code Refactoring

* **theme:** move primitives ([bbbbbbb](https://github.com/squonkstack/ui/commit/bbbbbbb))
`;
const releases = [
  { tag_name: "v3.0.0", html_url: "https://github.com/squonkstack/ui/releases/tag/v3.0.0", body: BODY_3_0_0, published_at: "2026-12-20T10:00:00Z" },
  { tag_name: "v2.3.0", html_url: "https://github.com/squonkstack/ui/releases/tag/v2.3.0", body: BODY_2_3_0, published_at: "2026-12-16T10:00:00Z" },
  { tag_name: "v2.2.4", html_url: "https://github.com/squonkstack/ui/releases/tag/v2.2.4", body: "### Bug Fixes\n\n* old fix\n", published_at: "2026-12-15T09:15:28Z" },
];

const fakeFetch =
  (latest = "3.0.0", { github = true } = {}): Fetch & { urls: string[] } => {
    const urls: string[] = [];
    const impl = async (url: string) => {
      urls.push(url);
      if (url.startsWith("https://registry.npmjs.org/")) {
        return { ok: true, status: 200, json: async () => ({ "dist-tags": { latest }, time: { [latest]: "2026-12-20T10:00:00.000Z" } }) };
      }
      if (!github) return { ok: false, status: 403, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => releases };
    };
    return Object.assign(impl, { urls });
  };

/** A minimal app with @squonkstack/ui (and optionally ui-mcp) installed. */
function makeApp({ version = "2.2.4", lock = "package-lock.json", mcp = true } = {}) {
  const root = mkdtempSync(path.join(tmpdir(), "squonk-upgrade-"));
  const deps = { "@squonkstack/ui": `^${version}` };
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "app", dependencies: deps, ...(mcp ? { devDependencies: { "@squonkstack/ui-mcp": version } } : {}) }));
  writeFileSync(path.join(root, lock), "");
  const lib = path.join(root, "node_modules", "@squonkstack", "ui");
  mkdirSync(lib, { recursive: true });
  writeFileSync(path.join(lib, "package.json"), JSON.stringify({ name: "@squonkstack/ui", version }));
  writeFileSync(path.join(lib, "catalog.json"), JSON.stringify({ components: [{ id: "button", title: "Button", purpose: "Runs an action." }] }));
  if (mcp) {
    const server = path.join(root, "node_modules", "@squonkstack", "ui-mcp");
    mkdirSync(server, { recursive: true });
    writeFileSync(path.join(server, "package.json"), JSON.stringify({ name: "@squonkstack/ui-mcp", version }));
  }
  return root;
}

describe("versions", () => {
  it("compares and classifies", () => {
    expect(compareVersions("2.2.4", "2.10.0")).toBeLessThan(0);
    expect(compareVersions("v3.0.0", "3.0.0")).toBe(0);
    expect(compareVersions("3.0.0-beta.1", "3.0.0")).toBeLessThan(0);
    expect(bumpBetween("2.2.4", "3.0.0")).toBe("major");
    expect(bumpBetween("2.2.4", "2.3.0")).toBe("minor");
    expect(bumpBetween("2.2.4", "2.2.5")).toBe("patch");
    expect(bumpBetween("2.3.0", "2.2.5")).toBe("none");
  });
});

describe("release notes", () => {
  it("reads features, fixes, breaking changes and upgrade notes, once each", () => {
    const notes = parseReleaseBody(BODY_2_3_0);
    expect(notes.features).toEqual(["**theme:** tighten the default corner radii (#42)"]);
    expect(notes.fixes).toEqual(["**select:** keep the highlight"]);
    expect(notes.upgradeNotes).toEqual(["**theme:** controls are 6px round instead of pills. Pass primitives={{ pillControls: true }} to keep pills."]);
    expect(notes.breaking).toEqual([]);
    expect(parseReleaseBody(BODY_3_0_0).breaking).toEqual(["**theme:** the `primitives` export is gone; import it from @squonkstack/ui/theme."]);
  });
});

describe("checkForUpdates", () => {
  afterEach(() => delete process.env.SQUONK_UI_NO_UPDATE_CHECK);

  it("lists the releases between installed and latest", async () => {
    const status = await checkForUpdates(loadProject(makeApp()), fakeFetch());
    expect(status).toMatchObject({ installed: "2.2.4", latest: "3.0.0", latestDate: "2026-12-20", state: "behind", bump: "major", releasesBehind: 2 });
    expect(status.releases.map((r) => r.version)).toEqual(["3.0.0", "2.3.0"]);
    expect(status.mcp).toEqual({ installed: "2.2.4", listedIn: "devDependencies" });
    expect(upgradeNudge(status)).toMatch(/3\.0\.0 is out; this app has 2\.2\.4 \(2 releases behind with 1 new feature\)\. It includes breaking changes/);
  });

  it("says when the app is current, and asks nothing for a development build", async () => {
    const fetch = fakeFetch("2.2.4");
    expect((await checkForUpdates(loadProject(makeApp()), fetch)).state).toBe("current");
    expect(fetch.urls).toHaveLength(1);
    const dev = fakeFetch();
    expect((await checkForUpdates(loadProject(makeApp({ version: "0.0.0-development" })), dev)).state).toBe("development");
    expect(dev.urls).toHaveLength(0);
  });

  it("still reports the latest version when GitHub can't be read", async () => {
    const status = await checkForUpdates(loadProject(makeApp()), fakeFetch("3.0.0", { github: false }));
    expect(status).toMatchObject({ state: "behind", latest: "3.0.0", releases: [] });
    expect(status.problem).toMatch(/GitHub answered 403/);
  });

  it("asks nothing when turned off", async () => {
    process.env.SQUONK_UI_NO_UPDATE_CHECK = "1";
    const fetch = fakeFetch();
    expect((await checkForUpdates(loadProject(makeApp()), fetch)).state).toBe("unknown");
    expect(fetch.urls).toHaveLength(0);
  });
});

describe("upgradePlan", () => {
  it("upgrades the library and the server together with the app's package manager", async () => {
    const project = loadProject(makeApp({ lock: "pnpm-lock.yaml" }));
    const plan = upgradePlan(project, await checkForUpdates(project, fakeFetch()), "3.0.0");
    expect(plan.packageManager).toBe("pnpm");
    expect(plan.commands.map((c) => c.display)).toEqual(["pnpm add @squonkstack/ui@3.0.0", "pnpm add -D @squonkstack/ui-mcp@3.0.0"]);
    expect(plan.breaking).toEqual(["3.0.0: **theme:** the `primitives` export is gone; import it from @squonkstack/ui/theme."]);
    expect(plan.upgradeNotes[0]).toMatch(/^2\.3\.0: \*\*theme:\*\* controls are 6px round/);
  });

  it("leaves the server out when the app doesn't have it", async () => {
    const project = loadProject(makeApp({ mcp: false, lock: "yarn.lock" }));
    const plan = upgradePlan(project, await checkForUpdates(project, fakeFetch()), "3.0.0");
    expect(plan.commands.map((c) => c.display)).toEqual(["yarn add @squonkstack/ui@3.0.0"]);
  });
});

describe("the server's upgrade tools", () => {
  const connect = async (root: string, fetch: Fetch, ran: string[] = []) => {
    const { server } = createServer(root, {
      fetch,
      run: async (command, args) => {
        ran.push([command, ...args].join(" "));
        return { ok: true, output: "added 2 packages" };
      },
    });
    const client = new Client({ name: "upgrade-test", version: "0" });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
    return client;
  };
  const textOf = (result: Awaited<ReturnType<Client["callTool"]>>) => (result.content as { text: string }[]).map((c) => c.text).join("\n");

  it("check_for_updates reports what changed", async () => {
    const client = await connect(makeApp(), fakeFetch());
    const report = JSON.parse(textOf(await client.callTool({ name: "check_for_updates", arguments: {} })));
    expect(report.summary).toMatch(/3\.0\.0 is out .*this app has 2\.2\.4, a major upgrade covering 2 releases/);
    expect(report.releases[1].upgradeNotes).toHaveLength(1);
  });

  it("upgrade_library plans without changing anything, then applies", async () => {
    const ran: string[] = [];
    const client = await connect(makeApp(), fakeFetch(), ran);
    const plan = JSON.parse(textOf(await client.callTool({ name: "upgrade_library", arguments: {} })));
    expect(plan.commands).toEqual(["npm install @squonkstack/ui@3.0.0", "npm install -D @squonkstack/ui-mcp@3.0.0"]);
    expect(ran).toEqual([]);
    const toMinor = JSON.parse(textOf(await client.callTool({ name: "upgrade_library", arguments: { version: "2.3.0" } })));
    expect(toMinor.breaking).toEqual([]);
    expect(toMinor.upgradeNotes).toHaveLength(1);
    const applied = JSON.parse(textOf(await client.callTool({ name: "upgrade_library", arguments: { apply: true } })));
    expect(applied.summary).toMatch(/^Upgraded @squonkstack\/ui from 2\.2\.4 to 3\.0\.0/);
    expect(ran).toEqual(plan.commands);
    const unreleased = await client.callTool({ name: "upgrade_library", arguments: { version: "9.0.0" } });
    expect(unreleased.isError).toBe(true);
  });

  it("tells the agent once, in a lookup result, when the app is behind", async () => {
    const client = await connect(makeApp(), fakeFetch());
    const first = textOf(await client.callTool({ name: "find_components", arguments: { query: "button" } }));
    expect(first).toMatch(/Update available: @squonkstack\/ui 3\.0\.0 is out; .*call upgrade_library/);
    const second = textOf(await client.callTool({ name: "find_components", arguments: { query: "button" } }));
    expect(second).not.toMatch(/Update available/);
  });

  it("says nothing when the app is current", async () => {
    const client = await connect(makeApp({ version: "3.0.0" }), fakeFetch());
    expect(textOf(await client.callTool({ name: "find_components", arguments: { query: "button" } }))).not.toMatch(/Update available/);
  });
});

describe("release notes cache", () => {
  it("asks GitHub once per upgrade, and sends a token only to GitHub", async () => {
    process.env.GITHUB_TOKEN = "test-token";
    try {
      const root = makeApp();
      const headers: Record<string, Record<string, string> | undefined> = {};
      const fetch = fakeFetch();
      const spy: Fetch = async (url, init) => {
        headers[url.split("?")[0]] = init?.headers;
        return fetch(url, init);
      };
      await checkForUpdates(loadProject(root), spy);
      await checkForUpdates(loadProject(root), spy);
      expect(fetch.urls.filter((u) => new URL(u).host === "api.github.com")).toHaveLength(1);
      expect(headers["https://api.github.com/repos/squonkstack/ui/releases"]?.authorization).toBe("Bearer test-token");
      expect(headers["https://registry.npmjs.org/%40squonkstack%2Fui"]?.authorization).toBeUndefined();
    } finally {
      delete process.env.GITHUB_TOKEN;
    }
  });
});
