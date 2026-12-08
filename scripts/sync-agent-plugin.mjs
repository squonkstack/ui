#!/usr/bin/env node
/**
 * Keeps the skills-only agent plugin aligned with this repository.
 *
 * Copies skills/use-squonk-ui/SKILL.md to
 * plugins/squonk-ui/skills/use-squonk-ui/SKILL.md byte for byte.
 * --check writes nothing and exits 1 when that copy differs.
 *
 * Also checks that JSON catalogs parse, that every plugin manifest name is
 * squonk-ui, and that the five version fields agree:
 * the Agent Plugins, Claude and Cursor manifests, the Claude marketplace
 * plugin entry, and gemini-extension.json. The Copilot catalog is a byte
 * copy of the Claude marketplace, so it is not a sixth version.
 *
 * The plugin version is independent of the npm version. Bump these five
 * fields together by hand when the skill text changes materially.
 */
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = join(
  fileURLToPath(new URL(".", import.meta.url)),
  ".."
);
export const PLUGIN_NAME = "squonk-ui";
export const SKILL_SOURCE_REL = "skills/use-squonk-ui/SKILL.md";
export const SKILL_COPY_REL = "plugins/squonk-ui/skills/use-squonk-ui/SKILL.md";
export const CLAUDE_MARKETPLACE_REL = ".claude-plugin/marketplace.json";
export const GITHUB_MARKETPLACE_REL = ".github/plugin/marketplace.json";

/** Five version fields that must stay equal. */
export const VERSION_FILES = [
  "plugins/squonk-ui/plugin.json",
  "plugins/squonk-ui/.claude-plugin/plugin.json",
  "plugins/squonk-ui/.cursor-plugin/plugin.json",
  CLAUDE_MARKETPLACE_REL,
  "gemini-extension.json",
];

const MANIFESTS = [
  ...VERSION_FILES.filter(
    (file) =>
      file !== CLAUDE_MARKETPLACE_REL && file !== "gemini-extension.json"
  ),
  CLAUDE_MARKETPLACE_REL,
  ".cursor-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
  GITHUB_MARKETPLACE_REL,
  "gemini-extension.json",
];

const PLUGIN_MANIFESTS = [
  "plugins/squonk-ui/plugin.json",
  "plugins/squonk-ui/.claude-plugin/plugin.json",
  "plugins/squonk-ui/.cursor-plugin/plugin.json",
];

const MARKETPLACES = [
  CLAUDE_MARKETPLACE_REL,
  ".cursor-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
  GITHUB_MARKETPLACE_REL,
];

const PLUGIN_ROOT_REL = "plugins/squonk-ui";

function posixRelative(root, path) {
  return relative(root, path).split(sep).join("/");
}

function isEnoent(error) {
  return error?.code === "ENOENT";
}

async function statOrNull(path) {
  try {
    return await lstat(path);
  } catch (error) {
    if (isEnoent(error)) return null;
    throw error;
  }
}

function containsKey(value, key) {
  if (Array.isArray(value)) return value.some((item) => containsKey(item, key));
  if (value && typeof value === "object") {
    if (Object.hasOwn(value, key)) return true;
    return Object.values(value).some((item) => containsKey(item, key));
  }
  return false;
}

async function walk(dir, visit) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      visit(path, entry);
      continue;
    }
    if (entry.isDirectory()) await walk(path, visit);
    else visit(path, entry);
  }
}

/**
 * @param {string} root
 * @param {{ check?: boolean }} [options]
 * @returns {Promise<{ errors: string[], copied: boolean }>}
 */
export async function syncAgentPlugin(root, { check = false } = {}) {
  const errors = [];
  let copied = false;

  const sourcePath = join(root, SKILL_SOURCE_REL);
  const copyPath = join(root, SKILL_COPY_REL);
  const sourceStat = await statOrNull(sourcePath);
  let source = null;
  if (!sourceStat) errors.push(`${SKILL_SOURCE_REL} is missing`);
  else if (sourceStat.isSymbolicLink() || !sourceStat.isFile()) {
    errors.push(`${SKILL_SOURCE_REL} must be a regular file`);
  } else source = await readFile(sourcePath);

  if (source) {
    const copyStat = await statOrNull(copyPath);
    if (copyStat?.isSymbolicLink()) {
      if (check)
        errors.push(`${SKILL_COPY_REL} must be a regular file, not a symlink`);
      else {
        await unlink(copyPath);
        await writeFile(copyPath, source);
        copied = true;
      }
    } else if (copyStat && !copyStat.isFile()) {
      errors.push(`${SKILL_COPY_REL} must be a regular file`);
    } else if (!copyStat || !source.equals(await readFile(copyPath))) {
      if (check)
        errors.push(
          `${SKILL_COPY_REL} is not a byte-for-byte copy of ${SKILL_SOURCE_REL}`
        );
      else {
        await mkdir(dirname(copyPath), { recursive: true });
        await writeFile(copyPath, source);
        copied = true;
      }
    }
  }

  const raw = new Map();
  const data = new Map();
  for (const rel of MANIFESTS) {
    const path = join(root, rel);
    const stat = await statOrNull(path);
    if (!stat) {
      errors.push(`${rel} is missing`);
      continue;
    }
    if (stat.isSymbolicLink() || !stat.isFile()) {
      errors.push(`${rel} must be a regular file`);
      continue;
    }
    const buf = await readFile(path);
    raw.set(rel, buf);
    try {
      data.set(rel, JSON.parse(buf.toString("utf8")));
    } catch (error) {
      errors.push(`${rel} is not valid JSON (${error.message})`);
    }
  }

  const claudeMarketplace = raw.get(CLAUDE_MARKETPLACE_REL);
  const githubMarketplace = raw.get(GITHUB_MARKETPLACE_REL);
  if (
    claudeMarketplace &&
    githubMarketplace &&
    !claudeMarketplace.equals(githubMarketplace)
  ) {
    errors.push(
      `${GITHUB_MARKETPLACE_REL} is not a byte-for-byte copy of ${CLAUDE_MARKETPLACE_REL}`
    );
  }

  const versions = [];
  const expectName = (label, value) => {
    if (value !== PLUGIN_NAME) {
      errors.push(
        `${label} name is ${JSON.stringify(value)}, expected "${PLUGIN_NAME}"`
      );
    }
  };
  const expectVersion = (label, value) => {
    if (typeof value !== "string" || value === "") {
      errors.push(`${label} is missing a version`);
      return;
    }
    versions.push({ label, value });
  };

  for (const rel of PLUGIN_MANIFESTS) {
    const manifest = data.get(rel);
    if (!manifest) continue;
    expectName(rel, manifest.name);
    expectVersion(rel, manifest.version);
  }

  for (const rel of MARKETPLACES) {
    const manifest = data.get(rel);
    if (!manifest) continue;
    if (!Array.isArray(manifest.plugins) || manifest.plugins.length === 0) {
      errors.push(`${rel} has no plugins`);
      continue;
    }
    manifest.plugins.forEach((plugin, index) => {
      expectName(`${rel} plugins[${index}]`, plugin?.name);
      if (rel === CLAUDE_MARKETPLACE_REL)
        expectVersion(`${rel} plugins[${index}]`, plugin?.version);
    });
  }

  const gemini = data.get("gemini-extension.json");
  if (gemini) {
    expectName("gemini-extension.json", gemini.name);
    expectVersion("gemini-extension.json", gemini.version);
  }

  const uniqueVersions = [...new Set(versions.map((entry) => entry.value))];
  if (uniqueVersions.length > 1) {
    errors.push(
      `version fields disagree: ${versions.map((entry) => `${entry.label}=${entry.value}`).join(", ")}`
    );
  }

  for (const rel of MANIFESTS) {
    if (rel === "gemini-extension.json") continue;
    const manifest = data.get(rel);
    if (manifest && containsKey(manifest, "mcpServers")) {
      errors.push(
        `${rel} must not declare mcpServers; the plugin is skills-only`
      );
    }
  }

  const pluginRoot = join(root, PLUGIN_ROOT_REL);
  if (await statOrNull(pluginRoot)) {
    await walk(pluginRoot, (path, entry) => {
      const rel = posixRelative(root, path);
      if (entry.isSymbolicLink())
        errors.push(`${rel} must be a regular file, not a symlink`);
      else if (entry.name === "mcp.json" || entry.name === ".mcp.json") {
        errors.push(`${rel} must not exist; the plugin is skills-only`);
      }
    });
  }

  return { errors, copied };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some((arg) => arg !== "--check")) {
    console.error("Usage: node scripts/sync-agent-plugin.mjs [--check]");
    process.exit(1);
  }
  const { errors } = await syncAgentPlugin(repoRoot, {
    check: args.includes("--check"),
  });
  if (errors.length) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }
  console.log("Agent plugin catalogs are in sync.");
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  await main();
}
