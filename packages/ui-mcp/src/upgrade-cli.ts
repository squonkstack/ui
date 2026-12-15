// `npx @squonkstack/ui-mcp upgrade`: shows how far the app's @squonkstack/ui is
// behind the latest, what changed, and upgrades it (with this package) after asking.
import * as p from "@clack/prompts";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { loadProject } from "./project.ts";
import { checkForUpdates, compareVersions, RELEASES_PAGE, upgradePlan } from "./upgrade.ts";

const HELP = `Usage: npx @squonkstack/ui-mcp upgrade [options]

Shows what changed between the app's @squonkstack/ui and the latest, then upgrades
it, and @squonkstack/ui-mcp with it, with the app's package manager.

  --version <x.y.z>    Upgrade to this version instead of the latest
  --yes                Upgrade without asking
  --dry-run            Only show what would change
  -h, --help           Show this help`;

export async function upgrade(argv: string[]) {
  const { values } = parseArgs({
    args: argv,
    options: { version: { type: "string" }, yes: { type: "boolean", short: "y" }, "dry-run": { type: "boolean" }, help: { type: "boolean", short: "h" } },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  const project = loadProject(process.cwd());
  p.intro("@squonkstack/ui upgrade");
  const spin = p.spinner();
  spin.start("Checking npm for the latest version");
  const status = await checkForUpdates(project);
  spin.stop(status.latest ? `Installed ${status.installed}, latest ${status.latest}` : `Installed ${status.installed}`);
  if (status.state === "development") return p.outro("This is a development build; upgrade it from its own repository.");
  const target = values.version?.replace(/^v/, "") ?? status.latest;
  if (!target) {
    p.log.error(status.problem ?? "Couldn't find the latest version.");
    process.exitCode = 1;
    return;
  }
  if (compareVersions(target, status.installed) <= 0) return p.outro(`Already on ${status.installed}. Nothing to do.`);
  const releases = status.releases.filter((r) => compareVersions(r.version, target) <= 0);
  const plan = upgradePlan(project, { ...status, releases }, target);
  for (const release of [...releases].reverse()) {
    const lines = [
      ...release.features.map((f) => `+ ${f}`),
      ...release.fixes.map((f) => `· ${f}`),
    ];
    p.log.info(`${release.version}${release.date ? ` (${release.date})` : ""}\n${lines.join("\n") || "No listed changes."}`);
  }
  if (status.problem) p.log.warn(status.problem);
  if (plan.breaking.length) p.log.warn(`Breaking changes:\n${plan.breaking.map((n) => `- ${n}`).join("\n")}`);
  if (plan.upgradeNotes.length) p.log.warn(`Upgrade notes:\n${plan.upgradeNotes.map((n) => `- ${n}`).join("\n")}`);
  p.log.step(`Commands:\n${plan.commands.map((c) => `  ${c.display}`).join("\n")}`);
  if (values["dry-run"]) return p.outro(`Dry run: nothing changed. Release notes: ${RELEASES_PAGE}`);
  let go = Boolean(values.yes);
  if (!go && process.stdout.isTTY) {
    const answer = await p.confirm({ message: `Upgrade to ${target}?` });
    go = answer === true;
  }
  if (!go) return p.outro("Nothing changed.");
  for (const command of plan.commands) {
    const run = p.spinner();
    run.start(command.display);
    const result = spawnSync(command.command, command.args, { cwd: project.root, encoding: "utf8", shell: process.platform === "win32" });
    if (result.status !== 0) {
      run.error(`${command.display} failed`);
      p.log.error((result.stderr || result.stdout || String(result.error)).trim().split("\n").slice(-12).join("\n"));
      process.exitCode = 1;
      return;
    }
    run.stop(command.display);
  }
  p.note(plan.afterwards.map((step) => `- ${step}`).join("\n"), "Next");
  p.outro(`Upgraded to ${target}.`);
}
