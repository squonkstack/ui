"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Text } from "../components/functional-primitive/text/text";
import { Alert } from "../components/functional/alert/alert";
import { Badge } from "../components/functional/badge/badge";
import { Link } from "../components/functional/link/link";
import { Stat } from "../components/functional/stat/stat";
import { Table, type TableColumn } from "../components/functional/table/table";
import { TextField } from "../components/functional/text-field/text-field";
import { Grid } from "../components/layout-primitive/grid/grid";
import { VStack } from "../components/layout-primitive/vstack/vstack";

/** A rule a component broke, with the stories it happened in. */
export interface AccessibilityFinding {
  rule: string;
  help: string;
  helpUrl: string;
  /** Why the finding is accepted. Missing on an open finding. */
  reason?: string;
  stories: number;
}

export interface AccessibilityReportComponent {
  title: string;
  name: string;
  section: string;
  firstStory: string;
  stories: number;
  audits: number;
  checksPassed: number;
  needsReview: string[];
  accepted: AccessibilityFinding[];
  open: AccessibilityFinding[];
}

/** The summary scripts/accessibility-report.mjs writes after an audit. */
export interface AccessibilityReportData {
  generatedAt: string;
  engine: string;
  rules: string[];
  rulesOff: string[];
  modes: string[];
  totals: {
    components: number;
    stories: number;
    audits: number;
    clean: number;
    withExceptions: number;
    withOpenFindings: number;
  };
  exceptions: { rule: string; story: string; mode?: string; reason: string }[];
  components: AccessibilityReportComponent[];
}

const RULE_SETS: Record<string, string> = {
  wcag2a: "WCAG 2.0 A",
  wcag2aa: "WCAG 2.0 AA",
  wcag21a: "WCAG 2.1 A",
  wcag21aa: "WCAG 2.1 AA",
  wcag22aa: "WCAG 2.2 AA",
};

const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

function Result({ component }: { component: AccessibilityReportComponent }) {
  if (component.open.length)
    return <Badge tone="error">{count(component.open.length, "open finding", "open findings")}</Badge>;
  if (component.accepted.length)
    return <Badge tone="warning">{count(component.accepted.length, "accepted exception", "accepted exceptions")}</Badge>;
  return <Badge tone="success">No findings</Badge>;
}

function Notes({ component }: { component: AccessibilityReportComponent }) {
  const findings = [...component.open, ...component.accepted];
  if (!findings.length) return null;
  return (
    <VStack gap="xs">
      {findings.map((finding) => (
        <Text key={finding.rule}>
          <Link href={finding.helpUrl} external>
            {finding.rule}
          </Link>{" "}
          in {count(finding.stories, "story", "stories")}. {finding.reason ?? "Not yet resolved."}
        </Text>
      ))}
    </VStack>
  );
}

const columns: TableColumn<AccessibilityReportComponent>[] = [
  {
    key: "title",
    header: "Component",
    sortable: true,
    sortValue: (component) => component.title,
    render: (component) => (
      <VStack gap="none">
        <Link href={`?path=/story/${component.firstStory}`}>{component.name}</Link>
        <Text tone="muted">
          {component.title.split("/").slice(0, -1).join(" / ")}
        </Text>
      </VStack>
    ),
  },
  { key: "stories", header: "Stories", align: "right", sortable: true, width: "6rem" },
  { key: "checksPassed", header: "Checks passed", align: "right", sortable: true, width: "9rem" },
  {
    key: "result",
    header: "Result",
    sortable: true,
    width: "13rem",
    sortValue: (component) => component.open.length * 100 + component.accepted.length,
    render: (component) => <Result component={component} />,
  },
  {
    key: "notes",
    header: "Notes",
    sortValue: (component) =>
      [...component.open, ...component.accepted].map((finding) => `${finding.rule} ${finding.reason ?? ""}`).join(" "),
    render: (component) => <Notes component={component} />,
  },
];

export interface AccessibilityReportProps {
  /** A report to show. Left out, the page fetches `src`. */
  report?: AccessibilityReportData;
  /** Where the built docs site keeps the report. */
  src?: string;
}

/**
 * The latest automated accessibility audit, per component. The data comes
 * from `npm run test:a11y`, which CI runs over every story in light and dark.
 */
export function AccessibilityReport({ report: supplied, src = "./accessibility-report/report.json" }: AccessibilityReportProps) {
  const [fetched, setFetched] = useState<AccessibilityReportData | "loading" | "missing">("loading");
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (supplied) return;
    let current = true;
    fetch(src)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: AccessibilityReportData) => {
        if (current) setFetched(Array.isArray(data?.components) ? data : "missing");
      })
      .catch(() => {
        if (current) setFetched("missing");
      });
    return () => {
      current = false;
    };
  }, [supplied, src]);

  const report = supplied ?? fetched;
  const date = useMemo(
    () =>
      typeof report === "object"
        ? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(report.generatedAt))
        : "",
    [report]
  );

  if (report === "loading")
    return (
      <Text tone="muted" role="status">
        Loading the latest audit…
      </Text>
    );
  if (report === "missing")
    return (
      <Alert tone="info" title="No audit in this build">
        The report is added when the documentation site is built in CI. To see it locally, run{" "}
        <code>npm run build-storybook</code> and <code>npm run test:a11y</code>, then serve <code>storybook-static</code>.
      </Alert>
    );

  const { totals } = report;
  return (
    <VStack gap="xl">
      <Text tone="secondary">
        Audited on {date} with {report.engine}, against {report.rules.map((rule) => RULE_SETS[rule] ?? rule).join(", ")}, in{" "}
        {report.modes.join(" and ")} mode.
      </Text>
      <Grid minColumnWidth="8rem" gap="lg">
        <Stat label="Components audited" value={totals.components} />
        <Stat label="Stories" value={totals.stories} />
        <Stat label="Audits run" value={totals.audits} />
        <Stat label="No findings" value={totals.clean} />
        <Stat label="With accepted exceptions" value={totals.withExceptions} />
        <Stat label="With open findings" value={totals.withOpenFindings} />
      </Grid>
      <TextField label="Filter components" type="search" value={filter} onChange={(event) => setFilter(event.target.value)} />
      <Table
        caption="Automated accessibility audit results for each component"
        columns={columns}
        rows={report.components}
        rowKey="title"
        filter={filter}
        defaultSort={{ key: "result", direction: "desc" }}
        empty="No component matches that filter."
      />
    </VStack>
  );
}
