"use client";

import { clsx } from "clsx";
import React from "react";
import { Button as AriaButton, Disclosure, DisclosurePanel } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Motion } from "../../animation/motion/motion";
import { ChevronRightIcon } from "../../functional-primitive/icon/icon";
import styles from "./activity-line.module.css";

export interface ActivityLineProps extends Omit<React.ComponentProps<"div">, "children" | "onSelect"> {
  /** What is happening or happened, in a few words: "Searched the web". */
  label: React.ReactNode;
  /** More about it on the same line, quieter and cut short when there's no room. */
  detail?: React.ReactNode;
  /** Before the words: an icon, a small `Avatar`, a `Spinner` while it works. */
  start?: React.ReactNode;
  /** After the words: a time, a `Badge`. */
  end?: React.ReactNode;
  /** What opening the line shows: the whole detail, or the lines inside it. Makes the line open and close. */
  children?: React.ReactNode;
  /** Whether it's open, when you control it. */
  open?: boolean;
  /** Whether it's open at first. Defaults to `false`. */
  defaultOpen?: boolean;
  /** Notified when it opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Called when the line is pressed, for one that leads somewhere instead of opening, such as an agent's own page. */
  onSelect?: () => void;
  /** Draw a line down the side of what it holds, tying the steps to it. Defaults to `true`. */
  guide?: boolean;
}

/**
 * One quiet line of work: what an agent, a job or a person is doing or did.
 * On its own it's a line of text. With `children` it opens to show more,
 * with `onSelect` it leads to where the work is. Lines nest, so one can
 * stand for a whole piece of work and hold its steps.
 */
export function ActivityLine({
  label,
  detail,
  start,
  end,
  children,
  open,
  defaultOpen,
  onOpenChange,
  onSelect,
  guide = true,
  className,
  style,
  ...otherProps
}: ActivityLineProps) {
  const themeVars = useThemeCssVars();
  const opens = children != null && children !== false;
  const words = (
    <>
      {start != null ? <span className={styles.start}>{start}</span> : null}
      <span className={styles.words}>
        <span className={styles.label}>{label}</span>
        {detail != null ? <span className={styles.detail}>{detail}</span> : null}
      </span>
      {end != null ? <span className={styles.end}>{end}</span> : null}
      {opens ? (
        <Motion.Shift><span className={styles.chevron} aria-hidden="true"><ChevronRightIcon size="inherit" /></span></Motion.Shift>
      ) : null}
    </>
  );
  const shared = { className: clsx(styles.root, className), style: { ...themeVars.style, ...style } };

  if (opens) {
    return (
      <Disclosure
        {...(otherProps as object)}
        {...shared}
        isExpanded={open}
        defaultExpanded={defaultOpen}
        onExpandedChange={onOpenChange}
      >
        {themeVars.provide(
          <>
            <Motion.Feedback><AriaButton slot="trigger" className={styles.line}>{words}</AriaButton></Motion.Feedback>
            <Motion.Collapse>
              <DisclosurePanel className={styles.panel}>
                <div className={styles.body} data-guide={guide ? "" : undefined}>{children}</div>
              </DisclosurePanel>
            </Motion.Collapse>
          </>
        )}
      </Disclosure>
    );
  }
  return (
    <div {...otherProps} {...shared}>
      {themeVars.provide(
        onSelect ? <Motion.Feedback><AriaButton className={styles.line} onPress={onSelect}>{words}</AriaButton></Motion.Feedback>
          : <span className={styles.line}>{words}</span>
      )}
    </div>
  );
}

export interface ActivityListProps extends React.ComponentProps<"ol"> {
  /** Names the lines together, such as "Steps". */
  label: string;
  /** `ActivityLine`s, in order. */
  children?: React.ReactNode;
}

/** Lines of work in the order they happened. */
export function ActivityList({ label, children, className, style, ...otherProps }: ActivityListProps) {
  const themeVars = useThemeCssVars();
  return (
    <ol aria-label={label} className={clsx(styles.list, className)} style={{ ...themeVars.style, ...style }} {...otherProps}>
      {themeVars.provide(React.Children.map(children, (child) => (child == null || child === false ? null : <li className={styles.entry}>{child}</li>)))}
    </ol>
  );
}
