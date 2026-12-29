"use client";

import React from "react";
import { CheckIcon, CopyIcon } from "../../functional-primitive/icon/icon";
import { IconButton, type IconButtonProps } from "../icon-button/icon-button";

export interface CopyButtonProps extends Omit<IconButtonProps, "icon" | "label" | "pressed" | "pending"> {
  /** The text to copy. Pass a function to work it out as the button is pressed. */
  text: string | (() => string);
  /** What it copies: "Copy link", "Copy code". Defaults to "Copy". */
  label?: string;
  /** What it says for a moment afterwards. Defaults to "Copied". */
  copiedLabel?: string;
  /** Called once the text is on the clipboard. */
  onCopied?: () => void;
}

/** How long the tick stays. */
const SAID_MS = 1600;

/**
 * An `IconButton` that puts text on the clipboard and says so: the icon
 * turns to a tick for a moment and assistive technology hears "Copied". If
 * the browser refuses, nothing is claimed.
 */
export function CopyButton({ text, label = "Copy", copiedLabel = "Copied", onCopied, onClick, ...buttonProps }: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef(0);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
    } catch {
      return;
    }
    setCopied(true);
    onCopied?.();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), SAID_MS);
  };

  return (
    <IconButton
      {...buttonProps}
      icon={copied ? <CheckIcon /> : <CopyIcon />}
      label={copied ? copiedLabel : label}
      aria-live="polite"
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void copy();
      }}
    />
  );
}
