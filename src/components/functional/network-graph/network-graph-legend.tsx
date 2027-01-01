"use client";

import { clsx } from "clsx";
import React from "react";
import { ToggleButton } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Motion } from "../../animation/motion/motion";
import { Checkbox } from "../checkbox/checkbox";
import {
  legendKinds,
  resolveLinkKind,
  resolveNodeKind,
  setHiddenKinds,
  toggleHiddenKind,
  type NetworkGraphHiddenKinds,
  type NetworkGraphLink,
  type NetworkGraphLinkKinds,
  type NetworkGraphNode,
  type NetworkGraphNodeKinds,
} from "./network-graph-kinds";
import { shapePath } from "./network-graph-layout";
import styles from "./network-graph.module.css";

/** A heading in the legend and the kinds under it. */
export interface NetworkGraphLegendGroup {
  /** What the kinds have in common, in a word or two: "People", "What they use". */
  label: string;
  /** The node kinds in it, by key, in order. */
  nodes?: readonly string[];
  /** The link kinds in it, by key, in order. */
  links?: readonly string[];
}

export interface NetworkGraphLegendProps {
  /** The node kinds to list: pass the same object the graph gets. */
  nodeKinds?: NetworkGraphNodeKinds;
  /** The link kinds to list: pass the same object the graph gets. */
  linkKinds?: NetworkGraphLinkKinds;
  /**
   * The graph's nodes. When given, only kinds that occur are listed, each
   * with how many there are. Leave it out to list every described kind.
   */
  nodes?: readonly NetworkGraphNode[];
  /** The graph's links. When given, only link kinds that occur are listed, each with its count. */
  links?: readonly NetworkGraphLink[];
  /** The kinds that are hidden. Pass the same value to the graph. */
  hiddenKinds?: NetworkGraphHiddenKinds;
  /**
   * Called with the new hidden kinds when the reader hides or shows one.
   * Without it the legend is a plain key that cannot be pressed.
   */
  onHiddenKindsChange?: (hiddenKinds: NetworkGraphHiddenKinds) => void;
  /**
   * Puts the kinds under headings, for a graph with many. With
   * `onHiddenKindsChange` each heading is a checkbox that hides or shows its
   * whole group. Kinds in no group come last. The groups sit side by side,
   * or one below the other in a narrow panel.
   */
  groups?: readonly NetworkGraphLegendGroup[];
  /** Merged onto the root element. */
  className?: string;
  /** Merged onto the root element. */
  style?: React.CSSProperties;
}

/** The key's box, in px: room for the largest node shape or a short line. */
const KEY_SIZE = 14;
const KEY_RADIUS = 5;
/** A kind's icon in its key, on a shape that fills the key's box. */
const KEY_ICON_SIZE = 9;

/**
 * The key to a NetworkGraph: each node kind with its shape and colour, each
 * link kind with its line. Give it `onHiddenKindsChange` and each entry
 * becomes a button that hides or shows that kind.
 */
export function NetworkGraphLegend({
  nodeKinds,
  linkKinds,
  nodes,
  links,
  hiddenKinds,
  onHiddenKindsChange,
  groups,
  className,
  style,
}: NetworkGraphLegendProps) {
  const themeVars = useThemeCssVars();

  const listed = { nodes: legendKinds(nodeKinds, nodes), links: legendKinds(linkKinds, links) };
  const entries = (group: "nodes" | "links", kinds: { key: string; count: number | undefined }[] = listed[group]) =>
    kinds.map(({ key, count }) => {
      const hidden = Boolean(hiddenKinds?.[group]?.includes(key));
      let label: string;
      let keyMark: React.ReactNode;
      if (group === "nodes") {
        const kind = resolveNodeKind(nodeKinds, key);
        label = kind.label;
        keyMark = (
          <svg
            className={styles.legendKey}
            width={KEY_SIZE}
            height={KEY_SIZE}
            viewBox={`${-KEY_SIZE / 2} ${-KEY_SIZE / 2} ${KEY_SIZE} ${KEY_SIZE}`}
            aria-hidden="true"
            focusable="false"
            style={{ "--network-graph-key-color": kind.color } as React.CSSProperties}
          >
            <path className={styles.legendKeyShape} d={shapePath(kind.shape, kind.icon ? KEY_SIZE / 2 : KEY_RADIUS)} />
            {kind.icon ? (
              <g
                className={styles.legendKeyIcon}
                transform={`translate(${-KEY_ICON_SIZE / 2} ${-KEY_ICON_SIZE / 2})`}
                style={{ fontSize: KEY_ICON_SIZE }}
              >
                {kind.icon}
              </g>
            ) : null}
          </svg>
        );
      } else {
        const kind = resolveLinkKind(linkKinds, key);
        label = kind.label;
        keyMark = (
          <svg
            className={styles.legendKey}
            width={KEY_SIZE * 1.6}
            height={KEY_SIZE}
            viewBox={`0 ${-KEY_SIZE / 2} ${KEY_SIZE * 1.6} ${KEY_SIZE}`}
            aria-hidden="true"
            focusable="false"
            data-variant={kind.variant}
            style={kind.color ? ({ "--network-graph-key-color": kind.color } as React.CSSProperties) : undefined}
          >
            <path className={styles.legendKeyLine} d={`M1,0H${KEY_SIZE * 1.6 - 7}`} />
            <path
              className={styles.legendKeyArrow}
              d={`M${KEY_SIZE * 1.6 - 1},0L${KEY_SIZE * 1.6 - 8},-3.5L${KEY_SIZE * 1.6 - 8},3.5Z`}
            />
          </svg>
        );
      }
      const content = (
        <>
          {keyMark}
          <span>{label}</span>
          {count !== undefined ? <span className={styles.legendCount}>{count}</span> : null}
        </>
      );
      return (
        <li key={key}>
          {onHiddenKindsChange ? (
            <Motion.Feedback>
              <ToggleButton
                className={styles.legendItem}
                isSelected={!hidden}
                onChange={() => onHiddenKindsChange(toggleHiddenKind(hiddenKinds, group, key))}
                data-kind-hidden={hidden || undefined}
              >
                {content}
              </ToggleButton>
            </Motion.Feedback>
          ) : (
            <span className={styles.legendItem} data-kind-hidden={hidden || undefined}>
              {content}
            </span>
          )}
        </li>
      );
    });

  if (groups) {
    const grouped = { nodes: new Set(groups.flatMap((one) => one.nodes ?? [])), links: new Set(groups.flatMap((one) => one.links ?? [])) };
    const inOrder = (group: "nodes" | "links", keys: readonly string[] = []) =>
      keys.flatMap((key) => listed[group].find((one) => one.key === key) ?? []);
    const blocks = [
      ...groups.map((one) => ({ label: one.label, nodes: inOrder("nodes", one.nodes), links: inOrder("links", one.links) })),
      {
        label: undefined,
        nodes: listed.nodes.filter((one) => !grouped.nodes.has(one.key)),
        links: listed.links.filter((one) => !grouped.links.has(one.key)),
      },
    ].filter((one) => one.nodes.length + one.links.length > 0);
    return (
      <div className={clsx(styles.legend, className)} data-grouped="" style={{ ...themeVars.style, ...style }}>
        {themeVars.provide(
          blocks.map((block) => {
            const own = { nodes: block.nodes.map((one) => one.key), links: block.links.map((one) => one.key) };
            const total = own.nodes.length + own.links.length;
            const off =
              own.nodes.filter((key) => hiddenKinds?.nodes?.includes(key)).length +
              own.links.filter((key) => hiddenKinds?.links?.includes(key)).length;
            return (
              <div key={block.label ?? ""} className={styles.legendBlock}>
                {block.label === undefined ? null : onHiddenKindsChange ? (
                  <Checkbox
                    label={<span className={styles.legendHeading}>{block.label}</span>}
                    checked={off === 0}
                    indeterminate={off > 0 && off < total}
                    onChange={() => onHiddenKindsChange(setHiddenKinds(hiddenKinds, own, off === 0))}
                  />
                ) : (
                  <span className={styles.legendHeading}>{block.label}</span>
                )}
                <ul className={styles.legendGroup} aria-label={block.label ?? "Other kinds"}>
                  {entries("nodes", block.nodes)}
                  {entries("links", block.links)}
                </ul>
              </div>
            );
          }),
        )}
      </div>
    );
  }

  const nodeEntries = entries("nodes");
  const linkEntries = entries("links");

  return (
    <div className={clsx(styles.legend, className)} style={{ ...themeVars.style, ...style }}>
      {themeVars.provide(
        <>
          {nodeEntries.length ? (
            <ul className={styles.legendGroup} aria-label={onHiddenKindsChange ? "Node kinds shown" : "Node kinds"}>
              {nodeEntries}
            </ul>
          ) : null}
          {linkEntries.length ? (
            <ul className={styles.legendGroup} aria-label={onHiddenKindsChange ? "Link kinds shown" : "Link kinds"}>
              {linkEntries}
            </ul>
          ) : null}
        </>,
      )}
    </div>
  );
}
