"use client";

import { clsx } from "clsx";
import React from "react";
import { flushSync } from "react-dom";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { MenuPanel, type DropdownMenuEntry } from "../dropdown-menu/menu-panel";
import styles from "./context-menu.module.css";

export interface ContextMenuProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The element to render, to fit where it sits: `"li"` in a list, `"article"` for a post. Defaults to `"div"`. */
  as?: "div" | "li" | "article" | "section" | "figure";
  /** Names the menu for assistive technology: what it acts on, such as "Message from Aroha". */
  label: string;
  /**
   * The menu's entries, as in `DropdownMenu`. Pass a function to build them
   * as the menu opens: it gets the element that was pressed, so a file
   * inside a message can add "Download". An empty list opens nothing and
   * leaves the browser's own menu alone.
   */
  items: DropdownMenuEntry[] | ((target: Element) => DropdownMenuEntry[]);
  /**
   * Open on links as well. Links normally keep the browser's own menu, which
   * can open them in a new tab; set this where the link is the very thing the
   * menu is about, such as a row of a `NavList`. Defaults to `false`.
   */
  coverLinks?: boolean;
  /** Turn the menu off, leaving the browser's own. */
  disabled?: boolean;
  /** Notified whenever the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** What the menu belongs to. */
  children?: React.ReactNode;
}

/** The browser's own menu is worth more in a field (paste, spelling), and mostly on a link (open in a new tab). */
const FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-own-menu]';
const keepsOwnMenu = (target: EventTarget | null, coverLinks: boolean) =>
  target instanceof Element && target.closest(coverLinks ? FIELDS : `a[href], ${FIELDS}`) !== null;

/** How long a finger rests before the menu opens, and how far it may slip meanwhile. */
const LONG_PRESS_MS = 480;
const LONG_PRESS_SLIP = 10;

/**
 * A menu of actions that opens where you press: a right-click, a long press
 * on a touch screen, or the menu key (or Shift+F10) on what has focus. The
 * same menu as `DropdownMenu`: arrows and typing move in it, `Enter`
 * chooses, `Escape` closes and focus goes back to where it was.
 *
 * It wraps the thing the actions belong to and adds nothing to how it
 * looks. Nobody can see that it's there, so give the same actions a visible
 * way in as well, such as a `DropdownMenu` with `triggerVariant="icon"`.
 */
export function ContextMenu({
  as = "div",
  label,
  items,
  coverLinks = false,
  disabled = false,
  onOpenChange,
  className,
  style,
  children,
  ref,
  onContextMenu,
  onKeyDown,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onTouchCancel,
  ...otherProps
}: ContextMenuProps) {
  const themeVars = useThemeCssVars();
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const spot = React.useRef<DOMRect | null>(null);
  const [open, setOpen] = React.useState(false);
  const [shown, setShown] = React.useState<{ entries: DropdownMenuEntry[]; first: boolean; offset: number }>({ entries: [], first: false, offset: 0 });
  const byKeyboard = React.useRef(false);
  const press = React.useRef<{ timer: number; x: number; y: number; opened: boolean } | null>(null);
  const Component = as as "div";

  const change = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };
  /** Opens at a point or beside an element; says whether there was anything to show. */
  const openAt = (target: Element, at: DOMRect, first: boolean) => {
    const entries = typeof items === "function" ? items(target) : items;
    if (entries.length === 0) return false;
    spot.current = at;
    setShown({ entries, first, offset: at.height > 0 ? 4 : 0 });
    change(true);
    return true;
  };

  const drop = () => { if (press.current) window.clearTimeout(press.current.timer); };
  React.useEffect(() => () => window.clearTimeout(press.current?.timer), []);

  // Another right-click while the menu is open moves it there, as menus on a desktop do.
  const again = React.useEffectEvent((event: MouseEvent) => {
    if (event.target instanceof Node && root.current?.contains(event.target)) return;
    event.preventDefault();
    if (press.current?.opened) return;
    if (event.target instanceof Element && event.target.closest('[role="menu"]')) return;
    // The page behind an open menu is inert and can't be found by a point, so the menu must be gone first.
    flushSync(() => change(false));
    const under = document.elementsFromPoint(event.clientX, event.clientY).find((el) => el.closest("[data-context-menu]"));
    under?.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: event.clientX, clientY: event.clientY }));
  });
  React.useEffect(() => {
    if (!open) return;
    const listen = (event: MouseEvent) => again(event);
    document.addEventListener("contextmenu", listen, true);
    return () => document.removeEventListener("contextmenu", listen, true);
  }, [open]);

  return (
    <Component
      {...otherProps}
      ref={root}
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      data-context-menu={disabled ? undefined : ""}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        byKeyboard.current = event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
      }}
      onContextMenu={(event) => {
        onContextMenu?.(event);
        const keyboard = byKeyboard.current;
        byKeyboard.current = false;
        if (disabled || event.defaultPrevented) return;
        // The long press already opened it; some browsers send this event for the same press.
        if (press.current?.opened) { event.preventDefault(); return; }
        if (keepsOwnMenu(event.target, coverLinks)) return;
        const target = event.target as Element;
        const at = keyboard ? target.getBoundingClientRect() : new DOMRect(event.clientX, event.clientY, 0, 0);
        if (!openAt(target, at, keyboard)) return;
        drop();
        event.preventDefault();
        event.stopPropagation();
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        drop();
        press.current = null;
        const touch = event.touches[0];
        // A menu inside this one has taken the press.
        if (disabled || event.touches.length !== 1 || !touch || keepsOwnMenu(event.target, coverLinks) || (event.target as Element).closest("[data-context-menu]") !== root.current) return;
        const { clientX: x, clientY: y } = touch;
        const target = event.target as Element;
        const mine = { timer: 0, x, y, opened: false };
        mine.timer = window.setTimeout(() => { mine.opened = openAt(target, new DOMRect(x, y, 0, 0), false); }, LONG_PRESS_MS);
        press.current = mine;
      }}
      onTouchMove={(event) => {
        onTouchMove?.(event);
        const touch = event.touches[0];
        if (press.current && touch && Math.hypot(touch.clientX - press.current.x, touch.clientY - press.current.y) > LONG_PRESS_SLIP) drop();
      }}
      onTouchEnd={(event) => {
        onTouchEnd?.(event);
        drop();
        // The press opened the menu, so it isn't also a tap on what is under it.
        if (press.current?.opened && event.cancelable) event.preventDefault();
        press.current = null;
      }}
      onTouchCancel={(event) => {
        onTouchCancel?.(event);
        drop();
      }}
    >
      {themeVars.provide(children)}
      <MenuPanel
        label={label}
        items={shown.entries}
        isOpen={open}
        onOpenChange={change}
        triggerRef={root}
        getTargetRect={() => spot.current}
        placement="bottom start"
        offset={shown.offset}
        autoFocus={shown.first ? "first" : true}
      />
    </Component>
  );
}
