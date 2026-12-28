// Reads the design catalog shipped in the installed @squonkstack/ui and answers the
// lookup tools from it.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { LIBRARY, type Project } from "./project.ts";

/** One part of a component exported as an object, such as `Motion.Orbit`. */
export type CatalogMember = { name: string; purpose: string; keywords?: string[] };

export type CatalogEntry = {
  id: string;
  kind: string;
  title: string;
  purpose?: string;
  importPath?: string;
  category?: string;
  exports?: string[];
  /** The parts of a component exported as an object. Older versions' catalogs don't list them. */
  members?: CatalogMember[];
  types?: string[];
  patterns?: { id: string }[];
  guidance?: unknown;
  documentationSections?: unknown;
  stories?: { export: string; id: string }[];
  components?: string[];
  [key: string]: unknown;
};

export type Catalog = { components: CatalogEntry[]; recipes: CatalogEntry[] };

export function loadCatalog(project: Project): Catalog {
  const require = createRequire(path.join(project.root, "package.json"));
  const file = require.resolve(`${LIBRARY}/catalog.json`);
  const catalog = JSON.parse(readFileSync(file, "utf8"));
  return { components: catalog.components ?? [], recipes: catalog.recipes ?? [] };
}

function firstSentence(text = ""): string {
  const plain = text.replace(/`/g, "");
  const end = plain.search(/\.(\s|$)/);
  return end === -1 ? plain : plain.slice(0, end + 1);
}

/** One line per component: what to import and what it is for. `members` are the parts that matched a search. */
export function summarise(entry: CatalogEntry, members: CatalogMember[] = []) {
  return {
    id: entry.id,
    title: entry.title,
    import: entry.importPath,
    exports: entry.exports ?? [],
    purpose: firstSentence(entry.purpose),
    ...(members.length > 0 ? { members: members.map((m) => ({ name: m.name, purpose: firstSentence(m.purpose) })) } : {}),
    patterns: (entry.patterns ?? []).map((p) => p.id),
  };
}

const wordsOf = (text: string) => text.toLowerCase().split(/\W+/).filter(Boolean);

/**
 * How well one part of a component answers the query. Its full name, or one
 * of its search phrases, counts most: "loading border" is Motion.Orbit,
 * though "loading" alone is better answered by a Spinner. Its last name
 * alone counts little, because parts have ordinary names: "page layout"
 * isn't asking for Motion.Layout.
 */
function memberScore(member: CatalogMember, words: string[]): number {
  const asked = new Set(words);
  const name = wordsOf(member.name);
  if (name.every((word) => asked.has(word))) return 12;
  const phrases = (member.keywords ?? []).map(wordsOf);
  if (phrases.some((phrase) => phrase.every((word) => asked.has(word)))) return 12;
  if (asked.size > 1 && phrases.some((phrase) => [...asked].every((word) => phrase.includes(word)))) return 8;
  return asked.has(name.at(-1) ?? "") ? 2 : 0;
}

/**
 * Ranks components against a free-text query. Matches in the title and export
 * names count most, then patterns, then the purpose text, so "date" finds
 * DatePicker before components that merely mention dates. A component's parts
 * are searched too, and the ones that match are named in the result.
 */
export function findComponents(catalog: Catalog, query?: string) {
  const all = catalog.components;
  const words = wordsOf(query ?? "");
  if (words.length === 0) return all.map((entry) => summarise(entry));
  const scored = all.map((entry) => {
    const names = [entry.id, entry.title, ...(entry.exports ?? [])].join(" ").toLowerCase();
    const patterns = (entry.patterns ?? []).map((p) => p.id).join(" ").toLowerCase();
    const purpose = (entry.purpose ?? "").toLowerCase();
    let score = 0;
    for (const word of words) {
      if (names.includes(word)) score += 5;
      if (patterns.includes(word)) score += 2;
      if (purpose.includes(word)) score += 1;
    }
    const parts = (entry.members ?? []).map((member) => ({ member, score: memberScore(member, words) })).filter((part) => part.score > 0);
    parts.sort((a, b) => b.score - a.score);
    score += parts[0]?.score ?? 0;
    return { entry, score, members: parts.map((part) => part.member) };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => summarise(s.entry, s.members));
}

/** The full entry, without the hashes and test paths that only CI needs. */
export function getComponent(catalog: Catalog, id: string): CatalogEntry | undefined {
  const needle = id.toLowerCase();
  const entries = [...catalog.components, ...catalog.recipes];
  const entry =
    entries.find((e) => e.id === needle || e.title.toLowerCase() === needle || (e.exports ?? []).some((x) => x.toLowerCase() === needle)) ??
    // Then a part of a component: "Motion.Orbit", or just "Orbit".
    entries.find((e) => (e.members ?? []).some((m) => m.name.toLowerCase() === needle || m.name.toLowerCase().endsWith(`.${needle}`)));
  if (!entry) return undefined;
  const rest = { ...entry };
  delete rest.hashes;
  delete rest.tests;
  return rest;
}
