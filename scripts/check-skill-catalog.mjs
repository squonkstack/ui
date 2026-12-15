#!/usr/bin/env node
/**
 * Keeps the shipped agent skill honest about what the package holds.
 *
 * Agents in consuming apps read skills/use-squonk-ui/SKILL.md as fact, so a
 * skill that falls behind a release sends them the wrong way. This compares the
 * skill with the generated catalog and the package exports and fails when:
 *
 *   - its "Not provided" list names a component the catalog exports,
 *   - it names an `@squonkstack/ui/...` import path the package does not export,
 *   - its table of component kinds names a component the catalog does not export.
 *
 *   node scripts/check-skill-catalog.mjs
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PASCAL_NAME =
  /\b[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]*)+\b|\b[A-Z][a-z0-9]{2,}\b/g;

/** The sentence that follows "Not provided:", up to its first full stop. */
function notProvidedSentences(skill) {
  return [...skill.matchAll(/Not provided:([^.]*)\./g)].map(
    (match) => match[1]
  );
}

/** Component names in the "| Kind | Examples | Takes |" table's Examples column. */
function kindTableNames(skill) {
  const names = [];
  let inTable = false;
  for (const line of skill.split("\n")) {
    if (/^\|\s*Kind\s*\|\s*Examples\s*\|/.test(line)) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (!line.startsWith("|")) break;
    const examples = line.split("|")[2] ?? "";
    for (const match of examples.matchAll(/`([A-Z][A-Za-z0-9]*)`/g))
      names.push(match[1]);
  }
  return names;
}

/**
 * @param {string} skill The skill's Markdown.
 * @param {{ components: { exports?: string[] }[] }} catalog The generated design catalog.
 * @param {{ exports: Record<string, unknown> }} packageJson The root package.json.
 * @returns {string[]} One message per contradiction; empty when the skill agrees.
 */
export function findSkillProblems(skill, catalog, packageJson) {
  const problems = [];
  const exported = new Set(
    catalog.components.flatMap((component) => component.exports ?? [])
  );

  for (const sentence of notProvidedSentences(skill)) {
    for (const name of sentence.match(PASCAL_NAME) ?? []) {
      if (exported.has(name)) {
        problems.push(
          `The skill lists ${name} as "Not provided", but the catalog exports it.`
        );
      }
    }
  }

  const subpaths = new Set(Object.keys(packageJson.exports));
  const mentioned = new Set(
    [...skill.matchAll(/@squonkstack\/ui\/([a-z0-9-]+(?:\.[a-z]+)?)/g)].map(
      (match) => match[1]
    )
  );
  for (const subpath of mentioned) {
    if (!subpaths.has(`./${subpath}`)) {
      problems.push(
        `The skill names @squonkstack/ui/${subpath}, which package.json does not export.`
      );
    }
  }

  for (const name of kindTableNames(skill)) {
    if (!exported.has(name)) {
      problems.push(
        `The skill's table of component kinds names ${name}, which the catalog does not export.`
      );
    }
  }

  return problems;
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const [skill, catalog, packageJson] = await Promise.all([
    readFile(path.join(root, "skills/use-squonk-ui/SKILL.md"), "utf8"),
    readFile(path.join(root, "public/design-catalog.json"), "utf8").then(
      JSON.parse
    ),
    readFile(path.join(root, "package.json"), "utf8").then(JSON.parse),
  ]);
  const problems = findSkillProblems(skill, catalog, packageJson);
  if (problems.length > 0) {
    for (const problem of problems) console.error(problem);
    console.error(
      "\nUpdate skills/use-squonk-ui/SKILL.md, then run node scripts/sync-agent-plugin.mjs."
    );
    process.exit(1);
  }
  console.log(
    "The agent skill agrees with the catalog and the package exports."
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main();
}
