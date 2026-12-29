"use client";

import { clsx } from "clsx";
import React from "react";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { PolymorphicComponentProps } from "../../../types/polymorphic-types";
import styles from "./prose.module.css";

export type ProseProps<E extends React.ElementType = "div"> =
  PolymorphicComponentProps<
    E,
    {
      /** `article` (default) for a page of reading: roomy, with real heading
       *  sizes. `message` for writing inside something else, such as a chat
       *  message, a comment or a card: tighter, with headings that hardly
       *  stand above the text. */
      density?: "article" | "message";
      /** Plain HTML elements: `p`, `h1`–`h4`, `ul`, `ol`, `blockquote`,
       *  `pre`, `code`, `table`, `hr`, `img`, `a`. Library components may sit
       *  among them. */
      children?: React.ReactNode;
    }
  >;

/**
 * Styles writing that arrives as plain HTML elements, such as rendered
 * Markdown: headings, lists, quotes, code, tables and links, spaced to read
 * well together. Use it where you don't choose the elements yourself.
 * `Heading`, `Text` and `Link` are still the way to build an interface.
 *
 * It styles what you render and never parses anything: turn Markdown into
 * elements first, and never pass HTML you don't trust.
 */
export function Prose<E extends React.ElementType = "div">({
  as,
  density = "article",
  children,
  className,
  style,
  ...otherProps
}: ProseProps<E>) {
  const Component = as || "div";
  const themeVars = useThemeCssVars();

  return (
    <Component
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      data-density={density}
      {...otherProps}
    >
      {themeVars.provide(children)}
    </Component>
  );
}
