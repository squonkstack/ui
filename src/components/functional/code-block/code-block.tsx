"use client";

import { clsx } from "clsx";
import React from "react";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Code } from "../../functional-primitive/code/code";
import { Presentation } from "../../style/presentation/presentation";
import { CopyButton } from "../copy-button/copy-button";
import styles from "./code-block.module.css";

export interface CodeBlockProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The code, as text. Whitespace is kept, and it's what the button copies. */
  code: string;
  /** What it's written in, such as "TypeScript". Names the block for assistive technology. */
  language?: string;
  /** Show a button that copies the code. Defaults to `true`. */
  copy?: boolean;
  /** Fold long lines instead of scrolling sideways, for logs and messages. Defaults to `false`. */
  wrap?: boolean;
}

/**
 * A block of code to read and take away: `Code` with a copy button in its
 * corner. The button waits for the pointer or the keyboard, and always
 * shows on a touch screen. For code in a sentence use `Code`.
 */
export function CodeBlock({ code, language, copy = true, wrap = false, className, style, ...otherProps }: CodeBlockProps) {
  const themeVars = useThemeCssVars();
  return (
    <div className={clsx(styles.root, className)} style={{ ...themeVars.style, ...style }} {...otherProps}>
      {themeVars.provide(
        <>
          {/* A block that scrolls must be reachable from the keyboard. */}
          <Code block tabIndex={0} role="region" aria-label={language ? `${language} code` : "Code"} className={clsx(styles.code, wrap && styles.wrap)}>
            {code}
          </Code>
          {copy ? (
            <Presentation register="compact">
              <span className={styles.copy}><CopyButton text={code} label="Copy code" variant="secondary" /></span>
            </Presentation>
          ) : null}
        </>
      )}
    </div>
  );
}
