"use client";

import { clsx } from "clsx";
import React from "react";
import { Button as AriaButton, MenuTrigger } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { MoreIcon, type IconProps } from "../../functional-primitive/icon/icon";
import { IconButton } from "../icon-button/icon-button";
import { MenuPanel, type DropdownMenuEntry } from "./menu-panel";
import styles from "./dropdown-menu.module.css";

export type { DropdownMenuChoice, DropdownMenuEntry, DropdownMenuItem, DropdownMenuRow } from "./menu-panel";

export interface DropdownMenuProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** Content of the trigger button: a `<Button as="span">`, an `<Avatar>`, ….
   *  Text on its own is drawn as plain words, not as a button. With
   *  `triggerVariant="icon"` it is the icon, and may be left out for "…". */
  trigger?: React.ReactNode;
  /** How the trigger looks. `plain` (default) draws only what you pass in
   *  `trigger`; `icon` makes it an `IconButton`, for the "…" beside a row or
   *  a message: its size, hover, focus and tooltip match the icon buttons
   *  next to it. */
  triggerVariant?: "plain" | "icon";
  /** How the button of `triggerVariant="icon"` is drawn. `ghost` (default) is
   *  quiet, for rows, messages and toolbars; `secondary` has the outline of a
   *  secondary `Button`, for a "…" that ends a row of buttons. */
  iconVariant?: "ghost" | "secondary";
  /** Menu entries, top to bottom. */
  items: DropdownMenuEntry[];
  /** Which edge of the trigger the menu aligns to. Defaults to `"start"`. */
  align?: "start" | "end";
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /** Notified whenever the open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Accessible name for the trigger — required when `trigger` has no text. */
  triggerLabel?: string;
  /** Disable the trigger entirely. */
  disabled?: boolean;
}

/**
 * A trigger button with an attached menu of actions — the primitive behind
 * user menus, row-action menus, and "…" overflow menus.
 *
 * Built on React Aria's MenuTrigger and Menu (the WAI-ARIA menu-button
 * pattern): `Enter`/`Space`/`ArrowDown` open and focus the first item,
 * `ArrowUp` the last, arrows and typeahead move focus between items,
 * `Escape` closes and refocuses the trigger, and clicking outside closes.
 * Opened by pointer, the menu itself takes focus and items follow the
 * pointer.
 */
export function DropdownMenu({
  trigger,
  triggerVariant = "plain",
  iconVariant = "ghost",
  items,
  align = "start",
  open,
  defaultOpen = false,
  onOpenChange,
  triggerLabel,
  disabled,
  className,
  style,
  ...otherProps
}: DropdownMenuProps) {
  const themeVars = useThemeCssVars();

  return (
    <div className={clsx(styles.root, className)} style={{ ...themeVars.style, ...style }} {...otherProps}>
      <MenuTrigger isOpen={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
        {triggerVariant === "icon" ? (
          <IconButton
            icon={React.isValidElement(trigger) ? trigger as React.ReactElement<IconProps> : <MoreIcon />}
            label={triggerLabel ?? "More"}
            variant={iconVariant}
            disabled={disabled}
          />
        ) : (
          <AriaButton className={styles.trigger} isDisabled={disabled} aria-label={triggerLabel}>
            {trigger}
          </AriaButton>
        )}
        <MenuPanel label={triggerLabel} items={items} placement={align === "end" ? "bottom end" : "bottom start"} offset={4} />
      </MenuTrigger>
    </div>
  );
}
