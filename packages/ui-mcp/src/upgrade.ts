// Keeps apps on the latest @squonkstack/ui: compares the installed version with
// the npm registry's latest, reads what changed in between from the GitHub
// Releases semantic-release writes, and builds the install commands that
// upgrade the library and this server together, at one version.
//
// Only two public services are asked, with no detail about the app: the npm
// registry (the package's versions) and the GitHub API (the repository's
// releases). SQUONK_UI_NO_UPDATE_CHECK=1 turns both off. GitHub allows 60
// unauthenticated requests an hour per address, so the release notes for an
// upgrade are cached in node_modules/.cache, and GITHUB_TOKEN or GH_TOKEN is
// sent to api.github.com (only there) when set.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { installCommand, type PackageManager } from "./init/writers.ts";
import { LIBRARY, type Project } from "./project.ts";

export const MCP_PACKAGE = "@squonkstack/ui-mcp";
const REGISTRY_URL = `https://registry.npmjs.org/${encodeURIComponent(LIBRARY)}`;
const RELEASES_URL = "https://api.github.com/repos/squonkstack/ui/releases";
export const RELEASES_PAGE = "https://github.com/squonkstack/ui/releases";
const TIMEOUT_MS = 8000;

export type Fetch = (url: string, init?: { headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

/** Whether update checks are turned off for this process. */
export const updateChecksDisabled = (env: NodeJS.ProcessEnv = process.env) => /^(1|true|yes)$/i.test(env.SQUONK_UI_NO_UPDATE_CHECK ?? "");

// --- Versions ---------------------------------------------------------------

type Parsed = [number, number, number, string];
export function parseVersion(version: string): Parsed | undefined {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?/.exec(version.trim());
  return match ? [Number(match[1]), Number(match[2]), Number(match[3]), match[4] ?? ""] : undefined;
}

/** Negative when a < b, positive when a > b. A prerelease sorts before its release. */
export function compareVersions(a: string, b: string): number {
  const x = parseVersion(a);
  const y = parseVersion(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return (x[i] as number) - (y[i] as number);
  if (x[3] === y[3]) return 0;
  if (!x[3]) return 1;
  if (!y[3]) return -1;
  return x[3] < y[3] ? -1 : 1;
}

export type Bump = "major" | "minor" | "patch" | "none";
export function bumpBetween(from: string, to: string): Bump {
  const x = parseVersion(from);
  const y = parseVersion(to);
  if (!x || !y || compareVersions(from, to) >= 0) return "none";
  if (y[0] > x[0]) return "major";
  if (y[1] > x[1]) return "minor";
  return "patch";
}

/** A build from this repository (0.0.0-development) or a prerelease: there's nothing to compare. */
const isDevelopmentBuild = (version: string) => !parseVersion(version) || parseVersion(version)![3] !== "";

// --- Release notes ----------------------------------------------------------

export type Release = {
  version: string;
  date?: string;
  url: string;
  features: string[];
  fixes: string[];
  /** BREAKING CHANGE notes: code that must change. */
  breaking: string[];
  /** Upgrade notes: visible changes (a default, a look) worth knowing and how to keep the old behaviour. */
  upgradeNotes: string[];
};

/** Release-note bullet without its commit and issue links: "**scope:** subject (#41)". */
const cleanBullet = (line: string) =>
  line
    .replace(/\s*\(\[[0-9a-f]{7,40}\]\([^)]*\)\)/g, "")
    .replace(/\(\[#(\d+)\]\([^)]*\)\)/g, "(#$1)")
    .replace(/\s+/g, " ")
    .trim();

/** One entry per change: a merge commit and its branch commit share a subject. */
function dedupe(bullets: string[]): string[] {
  const seen = new Map<string, string>();
  for (const bullet of bullets) {
    const key = bullet.replace(/\s*\(#\d+\)$/, "");
    const kept = seen.get(key);
    if (!kept || (!/\(#\d+\)$/.test(kept) && /\(#\d+\)$/.test(bullet))) seen.set(key, bullet);
  }
  return [...seen.values()];
}

/** Splits a semantic-release body into its "### Heading" sections' bullets. */
export function parseReleaseBody(body: string): Pick<Release, "features" | "fixes" | "breaking" | "upgradeNotes"> {
  const sections: Record<string, string[]> = {};
  for (const chunk of body.split(/^### /m).slice(1)) {
    const [heading, ...rest] = chunk.split("\n");
    const title = heading.replace(/[^\w ]/g, "").trim().toLowerCase();
    const bullets = rest.join("\n").split(/^\* /m).slice(1).map(cleanBullet).filter(Boolean);
    sections[title] = [...(sections[title] ?? []), ...bullets];
  }
  return {
    features: dedupe(sections["features"] ?? []),
    fixes: dedupe(sections["bug fixes"] ?? []),
    breaking: dedupe(sections["breaking changes"] ?? []),
    upgradeNotes: dedupe(sections["upgrade notes"] ?? []),
  };
}

type GitHubRelease = { tag_name: string; html_url: string; body?: string | null; published_at?: string | null; draft?: boolean; prerelease?: boolean };

/** Releases after `from`, up to and including `to`, newest first. */
export async function fetchReleases(from: string, to: string, fetchImpl: Fetch = fetch, env: NodeJS.ProcessEnv = process.env): Promise<Release[]> {
  const found: Release[] = [];
  const token = env.GITHUB_TOKEN || env.GH_TOKEN;
  for (let page = 1; page <= 5; page++) {
    const response = await fetchImpl(`${RELEASES_URL}?per_page=100&page=${page}`, {
      headers: { accept: "application/vnd.github+json", "user-agent": "squonk-ui-mcp", ...(token ? { authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const releases = (await response.json()) as GitHubRelease[];
    for (const release of releases) {
      if (release.draft || release.prerelease) continue;
      const version = release.tag_name.replace(/^v/, "");
      if (compareVersions(version, from) <= 0 || compareVersions(version, to) > 0) continue;
      found.push({ version, date: release.published_at?.slice(0, 10), url: release.html_url, ...parseReleaseBody(release.body ?? "") });
    }
    // Releases come newest first; once one is at or below `from`, the rest are too.
    if (releases.length < 100 || releases.some((r) => compareVersions(r.tag_name, from) <= 0)) break;
  }
  return found.sort((a, b) => compareVersions(b.version, a.version));
}

type RegistryDocument = { "dist-tags"?: { latest?: string }; time?: Record<string, string> };

export async function fetchLatest(fetchImpl: Fetch = fetch): Promise<{ version: string; date?: string }> {
  const response = await fetchImpl(REGISTRY_URL, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`the npm registry answered ${response.status}`);
  const doc = (await response.json()) as RegistryDocument;
  const version = doc["dist-tags"]?.latest;
  if (!version) throw new Error("the npm registry lists no latest version");
  return { version, date: doc.time?.[version]?.slice(0, 10) };
}

// --- The app ----------------------------------------------------------------

export function detectPackageManager(root: string): PackageManager {
  const manifest = readJson(path.join(root, "package.json"));
  const declared = typeof manifest?.packageManager === "string" ? manifest.packageManager.split("@")[0] : undefined;
  if (declared === "pnpm" || declared === "yarn" || declared === "bun" || declared === "npm") return declared;
  if (existsSync(path.join(root, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(path.join(root, "yarn.lock"))) return "yarn";
  if (existsSync(path.join(root, "bun.lock")) || existsSync(path.join(root, "bun.lockb"))) return "bun";
  return "npm";
}

function readJson(file: string): Record<string, unknown> | undefined {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
}

/** Where the app's package.json lists a package: "dependencies", "devDependencies", or nowhere. */
function listedIn(root: string, name: string): "dependencies" | "devDependencies" | undefined {
  const manifest = readJson(path.join(root, "package.json")) ?? {};
  for (const field of ["dependencies", "devDependencies"] as const) {
    if ((manifest[field] as Record<string, unknown> | undefined)?.[name]) return field;
  }
  return undefined;
}

/** The installed @squonkstack/ui-mcp's version, when the app has one. */
function installedMcpVersion(root: string): string | undefined {
  const manifest = readJson(path.join(root, "node_modules", ...MCP_PACKAGE.split("/"), "package.json"));
  return typeof manifest?.version === "string" ? manifest.version : undefined;
}

// --- The report ---------------------------------------------------------------

export type UpdateStatus = {
  library: string;
  installed: string;
  latest?: string;
  latestDate?: string;
  /** "behind" means a newer release is on npm. */
  state: "behind" | "current" | "development" | "unknown";
  bump: Bump;
  releasesBehind?: number;
  /** Every release between installed and latest, newest first. */
  releases: Release[];
  /** Why the registry or the release notes couldn't be read, if they couldn't. */
  problem?: string;
  mcp: { installed?: string; listedIn?: string };
};

/** Compares the app's install with npm and reads the release notes in between. */
export async function checkForUpdates(project: Project, fetchImpl: Fetch = fetch): Promise<UpdateStatus> {
  const base: UpdateStatus = {
    library: LIBRARY,
    installed: project.libraryVersion,
    state: "unknown",
    bump: "none",
    releases: [],
    mcp: { installed: installedMcpVersion(project.root), listedIn: listedIn(project.root, MCP_PACKAGE) },
  };
  if (isDevelopmentBuild(project.libraryVersion)) return { ...base, state: "development" };
  if (updateChecksDisabled()) return { ...base, problem: "Update checks are off (SQUONK_UI_NO_UPDATE_CHECK)." };
  let latest: { version: string; date?: string };
  try {
    latest = await fetchLatest(fetchImpl);
  } catch (error) {
    return { ...base, problem: `Couldn't read the latest version: ${message(error)}.` };
  }
  const behind = compareVersions(project.libraryVersion, latest.version) < 0;
  const status: UpdateStatus = { ...base, latest: latest.version, latestDate: latest.date, state: behind ? "behind" : "current", bump: bumpBetween(project.libraryVersion, latest.version) };
  if (!behind) return status;
  const cacheFile = path.join(project.root, "node_modules", ".cache", "squonk-ui-mcp", "releases.json");
  const cached = readJson(cacheFile) as { from?: string; to?: string; releases?: Release[] } | undefined;
  try {
    if (cached?.from === project.libraryVersion && cached.to === latest.version && Array.isArray(cached.releases)) {
      status.releases = cached.releases;
    } else {
      status.releases = await fetchReleases(project.libraryVersion, latest.version, fetchImpl);
      try {
        mkdirSync(path.dirname(cacheFile), { recursive: true });
        writeFileSync(cacheFile, JSON.stringify({ from: project.libraryVersion, to: latest.version, releases: status.releases }));
      } catch {
        // A read-only node_modules only costs another request next time.
      }
    }
    status.releasesBehind = status.releases.length;
  } catch (error) {
    status.problem = `Couldn't read the release notes (${message(error)}); see ${RELEASES_PAGE}.`;
  }
  return status;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

export type UpgradePlan = {
  packageManager: PackageManager;
  /** Run in order, in the app's root. */
  commands: { command: string; args: string[]; display: string }[];
  /** BREAKING CHANGE notes to act on, oldest first, each with its version. */
  breaking: string[];
  /** Visible changes worth checking, oldest first, each with its version. */
  upgradeNotes: string[];
  afterwards: string[];
};

/**
 * The commands that bring @squonkstack/ui (and @squonkstack/ui-mcp, when the
 * app has it) to `version`, the same way `init` installs them: exact versions,
 * so the pair always matches.
 */
export function upgradePlan(project: Project, status: UpdateStatus, version: string): UpgradePlan {
  const pm = detectPackageManager(project.root);
  const commands: UpgradePlan["commands"] = [];
  const add = (pkg: string, dev: boolean) => {
    const [command, args] = installCommand(pm, [`${pkg}@${version}`], dev);
    commands.push({ command, args, display: [command, ...args].join(" ") });
  };
  add(LIBRARY, listedIn(project.root, LIBRARY) === "devDependencies");
  if (status.mcp.listedIn || status.mcp.installed) add(MCP_PACKAGE, status.mcp.listedIn !== "dependencies");
  const oldestFirst = [...status.releases].reverse();
  const tagged = (pick: (r: Release) => string[]) => oldestFirst.flatMap((r) => pick(r).map((note) => `${r.version}: ${note}`));
  const breaking = tagged((r) => r.breaking);
  const upgradeNotes = tagged((r) => r.upgradeNotes);
  const afterwards = [
    ...(breaking.length ? ["Make the code changes the breaking changes above ask for."] : []),
    "Run the app's type check and lint: the library's types and ESLint rules may have changed.",
    ...(upgradeNotes.length ? ["Check the upgrade notes above in the running app (light and dark, phone width) and keep or restore the old look as the user prefers."] : []),
    "Look at the app's main screens in a browser before calling the upgrade done.",
    ...(status.mcp.listedIn || status.mcp.installed
      ? ["Restart the agent session (or reconnect the squonk-ui MCP server) so the new server version runs; this server already reads the new catalog, guides and stories."]
      : []),
  ];
  return { packageManager: pm, commands, breaking, upgradeNotes, afterwards };
}

/** One or two sentences an agent can pass on, when the app is behind. */
export function upgradeNudge(status: UpdateStatus): string | undefined {
  if (status.state !== "behind" || !status.latest) return undefined;
  const count = status.releasesBehind ? `${status.releasesBehind} release${status.releasesBehind === 1 ? "" : "s"}` : "a release";
  const breaking = status.releases.some((r) => r.breaking.length) ? " It includes breaking changes, with migration notes." : "";
  const features = status.releases.reduce((n, r) => n + r.features.length, 0);
  const featureText = features ? ` with ${features} new feature${features === 1 ? "" : "s"}` : "";
  return `${LIBRARY} ${status.latest} is out; this app has ${status.installed} (${count} behind${featureText}).${breaking} Tell the user, and call upgrade_library to see the changes and upgrade.`;
}
