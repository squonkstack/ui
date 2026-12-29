"use client";

import { clsx } from "clsx";
import React from "react";
import { Link as AriaLink } from "react-aria-components";
import { toneProps } from "../../../theme/tone";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Presentation, usePresentation } from "../../style/presentation/presentation";
import { Motion } from "../../animation/motion/motion";
import type { IconProps } from "../../functional-primitive/icon/icon";
import styles from "./nav-list.module.css";

export interface NavListItem {
  /** Identifies the item; `current` names the current one by it. */
  id: string;
  /** The page's name. */
  label: string;
  /** Where it goes. */
  href: string;
  /** A quieter line under the label, such as what someone last said. Cut short to one line. */
  description?: React.ReactNode;
  /** An icon before the label, such as `<HomeIcon />`. Decorative: the label names the link. */
  icon?: React.ReactElement<IconProps>;
  /**
   * Something before the label in place of `icon`, such as an `Avatar`: for a
   * list of people, assistants or rooms. Decorative like the icon, so it is
   * hidden from assistive technology: the label names the link.
   */
  start?: React.ReactNode;
  /** Something short after the label, such as a count or a `Badge`. */
  end?: React.ReactNode;
  /**
   * Something to press at the end of the row that isn't the link, such as a
   * `DropdownMenu` with `triggerVariant="icon"`. It takes the place of `end`
   * while the row is pointed at or has focus, and always shows on a touch
   * screen. For the same menu on a right-click, wrap the list in a
   * `ContextMenu`: each row carries its `id` as `data-item`.
   */
  action?: React.ReactNode;
  /**
   * The item's own colour: a built-in tone, or the key of a colour the theme
   * added. The row takes a tint of it at rest and its full wash when pointed
   * at or current, and the current-page mark is drawn in it. For items that
   * each have a colour, such as one per assistant; leave it out otherwise.
   */
  tone?: string;
  /**
   * What is going on behind the item, drawn round the row and never written
   * on it. `working`: a light travels round it (`Motion.Orbit`), in the item's
   * tone when it has one. `attention`: a still, heavier edge in the theme's
   * attention colour, for something that waits for the person; put the count
   * in `end`. Say it in words with `statusLabel`.
   */
  status?: NavListItemStatus;
  /**
   * `status` in words, such as "working" or "needs your input". Not shown:
   * assistive technology reads it after the label.
   */
  statusLabel?: string;
  /**
   * A page that exists but can't be opened yet, such as one coming soon.
   * It shows dimmed, isn't a link and can't be focused, and assistive
   * technology hears it as unavailable. Say why with `end` or `title`.
   */
  disabled?: boolean;
  /** A tooltip for the item, such as why it's disabled ("Coming later"). */
  title?: string;
  /** Shown in place of the row while it's being changed, such as a
   *  `TextField` to rename it where it stands. */
  editor?: React.ReactNode;
}

export type NavListItemStatus = "working" | "attention";

export type NavListOrientation = "vertical" | "horizontal";

export interface NavListProps extends Omit<
  React.ComponentPropsWithRef<"nav">,
  "children"
> {
  /** Names the navigation for assistive technology, such as "Main" or "Account". Required: a page often has several. */
  label: string;
  /** The pages, in order. */
  items: NavListItem[];
  /** The `id` of the page you're on. It's marked as the current page (`aria-current="page"`). */
  current?: string;
  /** `vertical` (default) for a side navigation; `horizontal` for a row across the top of a section. */
  orientation?: NavListOrientation;
  /** Called with an item's `id` when it's chosen, such as to close a mobile drawer. Navigation still follows `href`. */
  onNavigate?: (id: string) => void;
  /** The component links render as, such as Next.js's `Link`. Defaults to React Aria's link, which uses the app's `RouterProvider` when there is one. */
  linkAs?: React.ElementType;
  children?: never;
}

/**
 * Navigation between the pages of an app, marking the current one. How the
 * current page and the item under the pointer are marked (a bar, a fill, an
 * underline or a ring standing off the fill) comes from the theme's
 * `roles.indicator.*` tokens and its `indicatorStyle`, so it's the same
 * everywhere in the app.
 */
export function NavList({
  label,
  items,
  current,
  orientation = "vertical",
  onNavigate,
  linkAs,
  className,
  style,
  ...otherProps
}: NavListProps) {
  const themeVars = useThemeCssVars();
  const register = usePresentation();

  return (
    <nav
      aria-label={label}
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      data-orientation={orientation}
      data-register={register}
      {...otherProps}
    >
      {themeVars.provide(
        <ul className={styles.list}>
          {items.map((item) => {
            if (item.editor != null) return <li key={item.id} className={styles.entry} data-item={item.id}>{item.editor}</li>;
            const isCurrent = item.id === current;
            const toned = item.tone ? toneProps(item.tone, []) : undefined;
            // The fill stands off the item's edge by the ring and its gap,
            // so a ring drawn on the item reads as a border with a gap.
            const fill = (
              <span className={styles.fill}>
                {item.start != null ? (
                  <span className={styles.start} aria-hidden="true">{item.start}</span>
                ) : item.icon ? (
                  <span className={styles.icon} aria-hidden="true">
                    {React.cloneElement(item.icon, {
                      size: item.icon.props.size ?? "inherit",
                    })}
                  </span>
                ) : null}
                <span className={styles.words}>
                  <span className={styles.label}>
                    {item.label}
                    {item.status && item.statusLabel ? (
                      <span className={styles.spoken}>, {item.statusLabel}</span>
                    ) : null}
                  </span>
                  {item.description != null ? <span className={styles.description}>{item.description}</span> : null}
                </span>
                {item.end != null ? (
                  <span className={styles.end}>{item.end}</span>
                ) : null}
              </span>
            );
            const shared = {
              className: styles.item,
              style: toned?.style,
              title: item.title,
              "aria-current": isCurrent ? ("page" as const) : undefined,
              "data-current": isCurrent || undefined,
              "data-tone": toned ? "" : undefined,
              "data-status": item.status,
            };
            if (item.disabled) {
              // Not a link: nothing to follow or focus. role="link" with
              // aria-disabled keeps it in the list as an unavailable page.
              return (
                <li key={item.id} className={styles.entry}>
                  <span {...shared} role="link" aria-disabled="true" data-disabled="">
                    {fill}
                  </span>
                </li>
              );
            }
            const action = item.action != null ? (
              <Presentation register="compact"><span className={styles.action}>{item.action}</span></Presentation>
            ) : null;
            const entry = { className: styles.entry, "data-item": item.id, "data-action": action ? "" : undefined };
            const content = <Motion.Feedback>{fill}</Motion.Feedback>;
            // Work under way behind the item: a light round the whole row.
            const working = item.status === "working";
            if (linkAs) {
              const Component = linkAs;
              return (
                <li key={item.id} {...entry}>
                  <Motion.Orbit active={working}>
                    <Motion.Feedback>
                      <Component
                        {...shared}
                        href={item.href}
                        onClick={() => onNavigate?.(item.id)}
                      >
                        {content}
                      </Component>
                    </Motion.Feedback>
                  </Motion.Orbit>
                  {action}
                </li>
              );
            }
            return (
              <li key={item.id} {...entry}>
                <Motion.Orbit active={working}>
                  <Motion.Feedback>
                    <AriaLink
                      {...shared}
                      href={item.href}
                      onPress={() => onNavigate?.(item.id)}
                    >
                      {content}
                    </AriaLink>
                  </Motion.Feedback>
                </Motion.Orbit>
                {action}
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
