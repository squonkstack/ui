import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import {
  CLAUDE_MARKETPLACE_REL,
  GITHUB_MARKETPLACE_REL,
  PLUGIN_NAME,
  SKILL_COPY_REL,
  SKILL_SOURCE_REL,
  VERSION_FILES,
  repoRoot,
  syncAgentPlugin,
} from "./sync-agent-plugin.mjs";

function catalogs({
  version = "1.0.0",
  name = PLUGIN_NAME,
  geminiVersion = version,
  pluginMcp = false,
} = {}) {
  const plugin = {
    name,
    version,
    ...(pluginMcp ? { mcpServers: { "squonk-ui": { command: "npx" } } } : {}),
  };
  const claudeMarketplace = `${JSON.stringify(
    {
      name: "squonk",
      plugins: [{ name, version, source: "./plugins/squonk-ui" }],
    },
    null,
    2
  )}\n`;
  const files = {
    "plugins/squonk-ui/plugin.json": plugin,
    "plugins/squonk-ui/.claude-plugin/plugin.json": { name, version },
    "plugins/squonk-ui/.cursor-plugin/plugin.json": { name, version },
    [CLAUDE_MARKETPLACE_REL]: claudeMarketplace,
    [GITHUB_MARKETPLACE_REL]: claudeMarketplace,
    ".cursor-plugin/marketplace.json": {
      name: "squonk",
      plugins: [{ name, source: "plugins/squonk-ui" }],
    },
    ".agents/plugins/marketplace.json": {
      name: "squonk",
      plugins: [
        { name, source: { source: "local", path: "./plugins/squonk-ui" } },
      ],
    },
    "gemini-extension.json": {
      name,
      version: geminiVersion,
      mcpServers: {
        "squonk-ui": { command: "npx", args: ["-y", "@squonkstack/ui-mcp"] },
      },
    },
  };
  return files;
}

async function writeTree(root, files, skill = "skill body\n") {
  await mkdir(join(root, dirname(SKILL_SOURCE_REL)), { recursive: true });
  await writeFile(join(root, SKILL_SOURCE_REL), skill);
  for (const [rel, value] of Object.entries(files)) {
    const path = join(root, rel);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(
      path,
      typeof value === "string" ? value : `${JSON.stringify(value, null, 2)}\n`
    );
  }
}

async function tempRepo(files, skill) {
  const root = await mkdtemp(join(tmpdir(), "squonk-agent-plugin-"));
  await writeTree(root, files, skill);
  return root;
}

test("five version fields are the ones the catalogs publish", () => {
  assert.equal(VERSION_FILES.length, 5);
  assert.deepEqual(VERSION_FILES, [
    "plugins/squonk-ui/plugin.json",
    "plugins/squonk-ui/.claude-plugin/plugin.json",
    "plugins/squonk-ui/.cursor-plugin/plugin.json",
    CLAUDE_MARKETPLACE_REL,
    "gemini-extension.json",
  ]);
});

test("the repository skill copy and catalogs agree", async () => {
  const result = await syncAgentPlugin(repoRoot, { check: true });
  assert.deepEqual(result.errors, []);
  assert.equal(result.copied, false);
  const source = await readFile(join(repoRoot, SKILL_SOURCE_REL));
  const copy = await readFile(join(repoRoot, SKILL_COPY_REL));
  assert.ok(source.equals(copy));
  const copyStat = await lstat(join(repoRoot, SKILL_COPY_REL));
  assert.equal(copyStat.isSymbolicLink(), false);
});

test("--check on the repository exits 0", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/sync-agent-plugin.mjs", "--check"],
    {
      cwd: repoRoot,
      encoding: "utf8",
    }
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Agent plugin catalogs are in sync/);
});

test("unknown arguments exit 1", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/sync-agent-plugin.mjs", "--write"],
    {
      cwd: repoRoot,
      encoding: "utf8",
    }
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage:/);
});

test("check fails when the skill copy differs and writes nothing", async () => {
  const root = await tempRepo(catalogs());
  try {
    await mkdir(join(root, dirname(SKILL_COPY_REL)), { recursive: true });
    await writeFile(join(root, SKILL_COPY_REL), "stale\n");
    const result = await syncAgentPlugin(root, { check: true });
    assert.ok(
      result.errors.some((error) => error.includes("not a byte-for-byte copy"))
    );
    assert.equal(result.copied, false);
    assert.equal(await readFile(join(root, SKILL_COPY_REL), "utf8"), "stale\n");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a run without --check copies the skill byte for byte", async () => {
  const root = await tempRepo(catalogs(), "canonical skill\n");
  try {
    const result = await syncAgentPlugin(root, { check: false });
    assert.deepEqual(result.errors, []);
    assert.equal(result.copied, true);
    const source = await readFile(join(root, SKILL_SOURCE_REL));
    const copy = await readFile(join(root, SKILL_COPY_REL));
    assert.ok(source.equals(copy));
    const again = await syncAgentPlugin(root, { check: true });
    assert.deepEqual(again.errors, []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("a symlink skill copy fails the check", async () => {
  const root = await tempRepo(catalogs());
  try {
    await mkdir(join(root, dirname(SKILL_COPY_REL)), { recursive: true });
    await symlink(join(root, SKILL_SOURCE_REL), join(root, SKILL_COPY_REL));
    const result = await syncAgentPlugin(root, { check: true });
    assert.ok(result.errors.some((error) => error.includes("not a symlink")));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("version fields must agree and every manifest name is squonk-ui", async () => {
  const root = await tempRepo(
    catalogs({ geminiVersion: "9.9.9", name: "other-ui" })
  );
  try {
    await mkdir(join(root, dirname(SKILL_COPY_REL)), { recursive: true });
    await writeFile(join(root, SKILL_COPY_REL), "skill body\n");
    const result = await syncAgentPlugin(root, { check: true });
    assert.ok(
      result.errors.some((error) => error.includes('expected "squonk-ui"'))
    );
    assert.ok(
      result.errors.some((error) =>
        error.startsWith("version fields disagree:")
      )
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("plugin manifests stay skills-only while the Gemini extension may launch a server", async () => {
  const root = await tempRepo(catalogs({ pluginMcp: true }));
  try {
    await mkdir(join(root, dirname(SKILL_COPY_REL)), { recursive: true });
    await writeFile(join(root, SKILL_COPY_REL), "skill body\n");
    await writeFile(join(root, "plugins/squonk-ui/.mcp.json"), "{}\n");
    const result = await syncAgentPlugin(root, { check: true });
    assert.ok(
      result.errors.some((error) =>
        error.includes(
          "plugins/squonk-ui/plugin.json must not declare mcpServers"
        )
      )
    );
    assert.ok(
      result.errors.some((error) =>
        error.includes("plugins/squonk-ui/.mcp.json must not exist")
      )
    );
    assert.equal(
      result.errors.some((error) =>
        error.includes("gemini-extension.json must not declare mcpServers")
      ),
      false
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("invalid JSON and a drifted Copilot catalog fail the check", async () => {
  const files = catalogs();
  files["plugins/squonk-ui/.cursor-plugin/plugin.json"] = "{";
  files[GITHUB_MARKETPLACE_REL] = `${files[CLAUDE_MARKETPLACE_REL]} `;
  const root = await tempRepo(files);
  try {
    await mkdir(join(root, dirname(SKILL_COPY_REL)), { recursive: true });
    await writeFile(join(root, SKILL_COPY_REL), "skill body\n");
    const result = await syncAgentPlugin(root, { check: true });
    assert.ok(
      result.errors.some((error) =>
        error.includes(
          "plugins/squonk-ui/.cursor-plugin/plugin.json is not valid JSON"
        )
      )
    );
    assert.ok(
      result.errors.some((error) =>
        error.includes(`${GITHUB_MARKETPLACE_REL} is not a byte-for-byte copy`)
      )
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
