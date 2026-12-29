"use client";

import { clsx } from "clsx";
import React from "react";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { PolymorphicComponentProps } from "../../../types/polymorphic-types";
import styles from "./divider.module.css";

export type DividerOrientation = "horizontal" | "vertical";

export type DividerProps<E extends React.ElementType = "hr"> =
  PolymorphicComponentProps<
    E,
    {
      /** Line direction. Defaults to `horizontal`, rendered as an `<hr>`;
       *  `vertical` renders a `<div role="separator">`. */
      orientation?: DividerOrientation;
      /** A few words or a link in the middle of a horizontal line, saying
       *  what changes there: "or", "Forked from Trip to Napier". */
      label?: React.ReactNode;
    }
  >;

/**
 * `Divider` is a thin themed line that separates content, horizontally or
 * vertically.
 */
export function Divider<E extends React.ElementType = "hr">({
  as,
  orientation = "horizontal",
  label,
  className,
  style,
  ...otherProps
}: DividerProps<E>) {
  const themeVars = useThemeCssVars();
  const Component = as || (orientation === "vertical" ? "div" : "hr");

  // A separator hides what is in it from assistive technology, so words stand between two lines instead.
  if (label != null && orientation === "horizontal") {
    return (
      <div className={clsx(styles.labelled, className)} style={{ ...themeVars.style, ...style }} {...(otherProps as React.ComponentProps<"div">)}>
        {themeVars.provide(<span className={styles.label}>{label}</span>)}
      </div>
    );
  }

  return (
    <Component
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      data-orientation={orientation}
      role={orientation === "vertical" ? "separator" : undefined}
      aria-orientation={orientation === "vertical" ? "vertical" : undefined}
      {...otherProps}
    />
  );
}
