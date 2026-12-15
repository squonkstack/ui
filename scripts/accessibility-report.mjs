// Turns the raw axe results of scripts/test-stories-accessibility.mjs into
// the summary the Foundations/Accessibility report docs page reads: one row
// per component, the accepted exceptions with their reasons, and the scope
// of the run. It reports what was checked; it certifies nothing.
// It imports nothing from the audit script, which loads this module while it
// is still running.

/** "Components/Inputs/Slider" → "Slider". */
const shortName = (title) => title.split("/").at(-1);

/**
 * @param {{ summary: object, exceptions: object[], results: object[] }} run
 * @param {{ axeVersion: string, generatedAt: string, exceptionCovers: (exception: object, violation: object) => boolean }} meta
 */
export function buildAccessibilityReport(run, meta) {
  const groups = new Map();
  for (const result of run.results) {
    const group = groups.get(result.title) ?? {
      title: result.title,
      name: shortName(result.title),
      section: result.title.split("/")[0],
      firstStory: result.story,
      stories: new Set(),
      audits: 0,
      checksPassed: 0,
      needsReview: new Set(),
      accepted: new Map(),
      open: new Map(),
    };
    groups.set(result.title, group);
    group.stories.add(result.story);
    group.audits += 1;
    group.checksPassed += result.passes ?? 0;
    for (const rule of result.incomplete ?? []) group.needsReview.add(rule);
    for (const violation of result.violations ?? []) {
      const exception = run.exceptions.find((candidate) =>
        meta.exceptionCovers(candidate, {
          rule: violation.rule,
          story: result.story,
          mode: result.mode,
        })
      );
      const bucket = exception ? group.accepted : group.open;
      const entry = bucket.get(violation.rule) ?? {
        rule: violation.rule,
        help: violation.help,
        helpUrl: violation.helpUrl,
        reason: exception?.reason,
        stories: new Set(),
      };
      entry.stories.add(result.story);
      bucket.set(violation.rule, entry);
    }
  }
  const findings = (bucket) =>
    [...bucket.values()]
      .map((entry) => ({ ...entry, stories: entry.stories.size }))
      .sort((a, b) => a.rule.localeCompare(b.rule));
  const components = [...groups.values()]
    .map((group) => ({
      title: group.title,
      name: group.name,
      section: group.section,
      firstStory: group.firstStory,
      stories: group.stories.size,
      audits: group.audits,
      checksPassed: group.checksPassed,
      needsReview: [...group.needsReview].sort(),
      accepted: findings(group.accepted),
      open: findings(group.open),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
  return {
    generatedAt: meta.generatedAt,
    engine: `axe-core ${meta.axeVersion}`,
    rules: run.summary.axeTags,
    rulesOff: run.summary.rulesOff,
    modes: ["light", "dark"],
    totals: {
      components: components.length,
      stories: run.summary.stories,
      audits: run.summary.audits,
      clean: components.filter(
        (component) => !component.accepted.length && !component.open.length
      ).length,
      withExceptions: components.filter(
        (component) => component.accepted.length && !component.open.length
      ).length,
      withOpenFindings: components.filter((component) => component.open.length)
        .length,
    },
    exceptions: run.exceptions.map(({ rule, story, mode, reason }) => ({
      rule,
      story,
      ...(mode ? { mode } : {}),
      reason,
    })),
    components,
  };
}
