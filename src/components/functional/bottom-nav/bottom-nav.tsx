"use client";

import { clsx } from "clsx";
import React from "react";
import { Button as AriaButton, Link as AriaLink } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Motion } from "../../animation/motion/motion";
import type { IconProps } from "../../functional-primitive/icon/icon";
import styles from "./bottom-nav.module.css";

interface BottomNavItemBase {
  /** Identifies the item; `current` names the current one by it. */
  id: string;
  /** The page's name: one short word or two. It's always shown, because an icon alone is a guess. */
  label: string;
  /** The icon above the label, such as `<HomeIcon />`. Decorative: the label names the item. */
  icon: React.ReactElement<IconProps>;
  /** Something small on the icon's corner, such as a count or a `Badge`. Screen readers read it after the label. */
  badge?: React.ReactNode;
}

/** A place in the bar: a page to go to, or a button that opens something. */
export type BottomNavItem = BottomNavItemBase & (
  | {
      /** Where it goes. */
      href: string;
      onPress?: never;
      opens?: never;
      expanded?: never;
    }
  | {
      /** Called when a button item is pressed, such as "More" opening a sheet of the other pages. */
      onPress: () => void;
      /** What the button opens, for assistive technology. */
      opens?: "dialog" | "menu";
      /** Whether what the button opens is open now. */
      expanded?: boolean;
      href?: never;
    }
);

export type BottomNavPosition = "sticky" | "static";

export interface BottomNavProps extends Omit<React.ComponentPropsWithRef<"nav">, "children"> {
  /** Names the navigation for assistive technology, such as "Main". Required: a page often has several. */
  label: string;
  /** Three to five items, in order of use. Put the rest behind a "More" button item. */
  items: BottomNavItem[];
  /** The `id` of the page you're on. A link is marked as the current page (`aria-current="page"`); a button item, such as "More", as holding it. */
  current?: string;
  /** `sticky` (default) holds the bar to the bottom of what scrolls; `static` leaves it in the flow, for a shell whose content scrolls above it. */
  position?: BottomNavPosition;
  /** Called with a link item's `id` when it's chosen. Navigation still follows `href`. */
  onNavigate?: (id: string) => void;
  /** The component links render as, such as Next.js's `Link`. Defaults to React Aria's link, which uses the app's `RouterProvider` when there is one. */
  linkAs?: React.ElementType;
  children?: never;
}

/**
 * The main pages of an app along the bottom of a phone's screen, where a
 * thumb reaches: an icon over a label for each, with the current one marked
 * from the theme's `roles.indicator.*` tokens, as in `NavList`. It keeps
 * clear of the phone's home indicator. Show it on narrow screens only; wider
 * ones have room for a `Sidebar` or a horizontal `NavList`.
 */
export function BottomNav({
  label,
  items,
  current,
  position = "sticky",
  onNavigate,
  linkAs,
  className,
  style,
  ...otherProps
}: BottomNavProps) {
  const themeVars = useThemeCssVars();

  return (
    <nav
      aria-label={label}
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      data-position={position}
      {...otherProps}
    >
      {themeVars.provide(
        <ul className={styles.list}>
          {items.map((item) => {
            const isCurrent = item.id === current;
            const content = (
              <>
                <Motion.Feedback>
                  <span className={styles.mark}>
                    <span className={styles.icon} aria-hidden="true">
                      {React.cloneElement(item.icon, { size: item.icon.props.size ?? "inherit" })}
                    </span>
                  </span>
                </Motion.Feedback>
                <span className={styles.label}>{item.label}</span>
                {item.badge != null ? <span className={styles.badge}>{item.badge}</span> : null}
              </>
            );
            const shared = { className: styles.item, "data-current": isCurrent || undefined };
            const currentPage = isCurrent ? ("page" as const) : undefined;
            const Custom = linkAs;
            return (
              <li key={item.id} className={styles.entry}>
                <Motion.Feedback>
                  {item.href === undefined ? (
                    <AriaButton
                      {...shared}
                      aria-current={isCurrent ? "true" : undefined}
                      aria-haspopup={item.opens}
                      aria-expanded={item.expanded}
                      onPress={item.onPress}
                    >
                      {content}
                    </AriaButton>
                  ) : Custom ? (
                    <Custom {...shared} aria-current={currentPage} href={item.href} onClick={() => onNavigate?.(item.id)}>
                      {content}
                    </Custom>
                  ) : (
                    <AriaLink {...shared} aria-current={currentPage} href={item.href} onPress={() => onNavigate?.(item.id)}>
                      {content}
                    </AriaLink>
                  )}
                </Motion.Feedback>
              </li>
            );
          })}
        </ul>,
      )}
    </nav>
  );
}
