"use client";

import React from "react";
import {
  Menu,
  MenuItem,
  MenuSection,
  Popover as AriaPopover,
  Separator,
  type PopoverProps,
} from "react-aria-components";
import { SemanticSurface } from "../../../theme/semantic-surface";
import type { SquonkTheme } from "../../../theme/theme-context";
import { purposeValue, useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Motion } from "../../animation/motion/motion";
import styles from "./dropdown-menu.module.css";

const contentBackground = (theme: SquonkTheme) => purposeValue(theme, "roles.color.surface");

/** A selectable entry in the menu. */
export interface DropdownMenuItem {
  /** Stable identity for the entry. */
  key: string;
  /** Entry content — usually a short label. */
  label: React.ReactNode;
  /** Called when the entry is activated (click or Enter/Space). */
  onSelect?: () => void;
  /** Optional leading adornment (icon, avatar…). */
  icon?: React.ReactNode;
  /** A few quiet words at the end of the entry: what it does to something
   *  else ("Keeps the original"), or its keyboard shortcut. */
  hint?: React.ReactNode;
  /** Grey out and ignore activation. */
  disabled?: boolean;
  /** Semantic color. `danger` marks destructive entries. */
  tone?: "default" | "danger";
}

/** One choice in a row of them: a picture, not words. */
export interface DropdownMenuChoice {
  /** Stable identity, unique in the whole menu. */
  key: string;
  /** What it does, in words: its accessible name and its tooltip. */
  label: string;
  /** What is drawn: an icon, an emoji or a swatch. */
  icon: React.ReactNode;
  /** `true` or `false` for a choice that stays on or off, such as a reaction
   *  already given. Leave it out for one that does something once. */
  selected?: boolean;
  /** Called when it is chosen. */
  onSelect?: () => void;
}

/** Small choices side by side on one line, such as quick reactions or colours. */
export interface DropdownMenuRow {
  /** Stable identity for the row. */
  key: string;
  /** Names the row for assistive technology, such as "React". */
  label: string;
  /** The choices, in order. Up to eight stay on one line on a phone. */
  row: DropdownMenuChoice[];
}

/** Menu content: items, rows of small choices, and `"separator"` for a divider between groups. */
export type DropdownMenuEntry = DropdownMenuItem | DropdownMenuRow | "separator";

/**
 * Arrow keys in a row of choices. The menu is one list to React Aria, so
 * left and right move along the row, and down and up treat it as one line.
 */
function moveInRow(event: React.KeyboardEvent<HTMLElement>) {
  if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return;
  const all = [...event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])')];
  const at = all.indexOf(event.target as HTMLElement);
  if (at < 0) return;
  const rowOf = (el: HTMLElement | undefined) => el?.closest<HTMLElement>("[data-menu-row]") ?? null;
  const row = rowOf(all[at]);
  const forward = getComputedStyle(event.currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
  let to: HTMLElement | undefined;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    if (!row) return;
    const line = all.filter((el) => rowOf(el) === row);
    to = line[(line.indexOf(all[at]!) + (event.key === forward ? 1 : -1) + line.length) % line.length];
  } else {
    // The next entry that isn't in this row; a row is entered at its start.
    const step = event.key === "ArrowDown" ? 1 : -1;
    let next = at;
    do next = (next + step + all.length) % all.length; while (next !== at && row && rowOf(all[next]) === row);
    to = all[next];
    const into = rowOf(to);
    if (!row && !into) return;
    if (into) to = all.find((el) => rowOf(el) === into);
  }
  event.preventDefault();
  event.stopPropagation();
  to?.focus();
}

export interface MenuPanelProps extends Pick<PopoverProps, "triggerRef" | "getTargetRect" | "placement" | "offset" | "isOpen" | "onOpenChange"> {
  /** Names the menu. */
  label?: string;
  items: DropdownMenuEntry[];
  /** Where focus starts, for a menu without a trigger button. */
  autoFocus?: true | "first";
}

/** The floating panel and its entries, shared by DropdownMenu and ContextMenu. */
export function MenuPanel({ label, items, autoFocus, ...popover }: MenuPanelProps) {
  const portalVars = useThemeCssVars({ portal: true });
  const flat = items.flatMap((entry): (DropdownMenuItem | DropdownMenuChoice)[] => (entry === "separator" ? [] : "row" in entry ? entry.row : [entry]));
  const disabledKeys = flat.flatMap((entry) => ("disabled" in entry && entry.disabled ? [entry.key] : []));
  const standalone = popover.onOpenChange ? { onClose: () => popover.onOpenChange!(false), autoFocus: autoFocus ?? true } : undefined;

  return (
    <Motion.Pop>
      <AriaPopover {...popover} className={styles.popover} style={portalVars.style} data-at-point={standalone ? "" : undefined} containerPadding={8}>
        {portalVars.provide(
          <SemanticSurface background={contentBackground}>
            <div className={styles.frame} onKeyDownCapture={moveInRow}>
              <Menu
                {...standalone}
                className={styles.content}
                aria-label={label}
                disabledKeys={disabledKeys}
                onAction={(key) => flat.find((entry) => entry.key === key)?.onSelect?.()}
              >
                {items.map((entry, i) => {
                  if (entry === "separator") return <Separator key={`separator-${i}`} className={styles.separator} />;
                  if ("row" in entry) {
                    const lasting = entry.row.some((choice) => choice.selected !== undefined);
                    return (
                      <MenuSection
                        key={entry.key}
                        id={entry.key}
                        className={styles.row}
                        aria-label={entry.label}
                        data-menu-row=""
                        selectionMode={lasting ? "multiple" : "none"}
                        selectedKeys={entry.row.flatMap((choice) => (choice.selected ? [choice.key] : []))}
                        shouldCloseOnSelect
                      >
                        {entry.row.map((choice) => (
                          <MenuItem key={choice.key} id={choice.key} aria-label={choice.label} textValue={choice.label} className={styles.choice}>
                            <span aria-hidden="true" title={choice.label}>{choice.icon}</span>
                          </MenuItem>
                        ))}
                      </MenuSection>
                    );
                  }
                  return (
                    <MenuItem
                      key={entry.key}
                      id={entry.key}
                      textValue={typeof entry.label === "string" ? entry.label : undefined}
                      className={styles.item}
                      data-tone={entry.tone ?? "default"}
                    >
                      {entry.icon ?? null}
                      {entry.hint != null ? <span className={styles.label}>{entry.label}</span> : entry.label}
                      {entry.hint != null ? <span className={styles.hint}>{entry.hint}</span> : null}
                    </MenuItem>
                  );
                })}
              </Menu>
            </div>
          </SemanticSurface>
        )}
      </AriaPopover>
    </Motion.Pop>
  );
}
