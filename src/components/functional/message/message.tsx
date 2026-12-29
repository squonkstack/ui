"use client";

import { clsx } from "clsx";
import React from "react";
import { ToggleButton, Toolbar } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Motion } from "../../animation/motion/motion";
import type { IconProps } from "../../functional-primitive/icon/icon";
import { Presentation } from "../../style/presentation/presentation";
import { Button } from "../button/button";
import { ContextMenu, type ContextMenuProps } from "../context-menu/context-menu";
import { DropdownMenu, type DropdownMenuEntry } from "../dropdown-menu/dropdown-menu";
import { IconButton } from "../icon-button/icon-button";
import styles from "./message.module.css";

/** One button in the bar over a message. */
export interface MessageAction {
  /** Stable identity. */
  key: string;
  /** What it does: its accessible name and tooltip. */
  label: string;
  /** Its icon. */
  icon: React.ReactElement<IconProps>;
  /** Called when it's pressed, with the button, so something can open beside it. */
  onSelect: (button: Element) => void;
  /** On or off, for something that lasts, such as reading aloud. While any is on, the bar stays in sight. */
  pressed?: boolean;
  /** It has been pressed and is getting ready. */
  pending?: boolean;
}

/** One reaction under a message. */
export interface MessageReaction {
  /** Stable identity, passed to `onReact`. */
  key: string;
  /** What is drawn: an emoji or an icon. */
  icon: React.ReactNode;
  /** What it is and who gave it: "Thumbs up, from you and Aroha". Its accessible name and tooltip. */
  label: string;
  /** How many gave it. Shown from two. */
  count?: number;
  /** Whether the reader is one of them. */
  selected?: boolean;
}

export interface MessageProps extends Omit<React.ComponentProps<"article">, "children" | "onSelect"> {
  /** What was written. Wrap rendered Markdown in `<Prose density="message">`; plain text keeps its line breaks. */
  children?: React.ReactNode;
  /** Whose it is. `self` is the reader's own: a bubble at the end edge.
   *  `other` (default) runs across the page under its author's name. */
  from?: "self" | "other";
  /** Who wrote it. Shown over an `other` message; read out for the reader's own. */
  author: string;
  /** The author's picture, before the name: an `<Avatar>`. */
  avatar?: React.ReactNode;
  /** After the name: what this message is, or a link to where it came from. */
  detail?: React.ReactNode;
  /** When it was sent, such as a `<time>`. The reader's own shows it on hover. */
  time?: React.ReactNode;
  /** Files sent with it: an `<AttachmentGroup>`. Shown over the words. */
  attachments?: React.ReactNode;
  /** Under the message: what came of it, such as threads it started. */
  footer?: React.ReactNode;
  /** Buttons for the few things done most, in a bar that shows on hover and
   *  focus. On a touch screen it stands under the message instead, and the
   *  reader's own messages have only the menu. */
  actions?: MessageAction[];
  /** Everything that can be done with it. Opens where the message is
   *  pressed (right-click, long press, menu key) and from a "More" button
   *  at the end of the bar. A function gets the element that was pressed. */
  menu?: ContextMenuProps["items"];
  /** Reactions given, one of each kind. */
  reactions?: MessageReaction[];
  /** Called with a reaction's `key` when it's pressed, to give it or take it back. */
  onReact?: (key: string) => void;
  /** Fold a long message behind "Show all", so it doesn't push the rest away. Defaults to `false`. */
  fold?: boolean;
  /** Still on its way: fades it and says this, such as "Sending". */
  pending?: string;
}

/** Shows the start of something tall, with a button for the rest. */
function Fold({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const [tall, setTall] = React.useState(false);
  const box = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  React.useLayoutEffect(() => {
    const inner = box.current?.firstElementChild;
    if (!box.current || !inner) return;
    const limit = parseFloat(getComputedStyle(box.current).getPropertyValue("--message-fold")) || 0;
    // Half as tall again before it folds: hiding a line or two helps nobody.
    const measure = () => setTall(inner.getBoundingClientRect().height > limit * 1.5);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);
  return (
    <>
      <div ref={box} id={id} className={styles.fold} data-folded={tall && !open ? "" : undefined}><div>{children}</div></div>
      {tall ? (
        <Presentation register="compact">
          <Button variant="ghost" className={styles.more} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
            {open ? "Show less" : "Show all"}
          </Button>
        </Presentation>
      ) : null}
    </>
  );
}

/**
 * One message in a conversation, with a person or an assistant: who wrote
 * it, when, what they wrote, and what can be done with it. Put messages in a
 * `MessageList`.
 */
export function Message({
  children,
  from = "other",
  author,
  avatar,
  detail,
  time,
  attachments,
  footer,
  actions = [],
  menu,
  reactions = [],
  onReact,
  fold = false,
  pending,
  className,
  ref,
  ...otherProps
}: MessageProps) {
  const themeVars = useThemeCssVars();
  const nameId = React.useId();
  const self = from === "self";
  const written = typeof children === "string" ? <p className={styles.plain}>{children}</p> : children;
  const words = written == null || written === false || written === "" ? null : fold ? <Fold>{written}</Fold> : written;
  const [entries, setEntries] = React.useState<DropdownMenuEntry[]>([]);
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const lasting = actions.some((action) => action.pressed);

  return (
    <ContextMenu
      as="article"
      aria-labelledby={nameId}
      {...(otherProps as Omit<ContextMenuProps, "label" | "items">)}
      ref={root}
      label={self ? "Your message" : `Message from ${author}`}
      items={menu ?? []}
      disabled={!menu || Boolean(pending)}
      className={clsx(styles.root, className)}
      data-message=""
      data-from={from}
      data-pending={pending ? "" : undefined}
    >
      {themeVars.provide(
        <>
          {self ? <span id={nameId} className={styles.spoken}>{author}</span> : (
            <div className={styles.by}>
              {avatar != null ? <Presentation register="compact"><span className={styles.avatar} aria-hidden="true">{avatar}</span></Presentation> : null}
              <span id={nameId} className={styles.author}>{author}</span>
              {detail != null ? <span className={styles.detail}>{detail}</span> : null}
              {time != null ? <span className={styles.time}>{time}</span> : null}
            </div>
          )}
          {attachments}
          {words !== null ? (
            self ? (
              <div className={styles.line}>
                {time != null ? <span className={styles.time}>{time}</span> : null}
                <div className={styles.bubble}>{words}</div>
              </div>
            ) : <div className={styles.words}>{words}</div>
          ) : null}
          {reactions.length > 0 ? (
            <div role="group" aria-label="Reactions" className={styles.reactions}>
              {reactions.map((reaction) => (
                <Motion.Feedback key={reaction.key}>
                  <ToggleButton
                    className={styles.reaction}
                    isSelected={Boolean(reaction.selected)}
                    onChange={() => onReact?.(reaction.key)}
                    // The number shows, so voice control and screen readers need it in the name too.
                    aria-label={(reaction.count ?? 1) > 1 ? `${reaction.label}, ${reaction.count}` : reaction.label}
                  >
                    <span aria-hidden="true" title={reaction.label}>{reaction.icon}</span>
                    {(reaction.count ?? 1) > 1 ? <span aria-hidden="true" className={styles.count}>{reaction.count}</span> : null}
                  </ToggleButton>
                </Motion.Feedback>
              ))}
            </div>
          ) : null}
          {footer}
          {pending ? <span role="status" className={styles.pending}>{pending}</span> : null}
          {!pending && (actions.length > 0 || menu) ? (
            <Presentation register="compact">
              <Toolbar aria-label="Message actions" className={styles.tools} data-lasting={lasting ? "" : undefined}>
                {actions.map((action) => (
                  <IconButton
                    key={action.key}
                    icon={action.icon}
                    label={action.label}
                    pressed={action.pressed}
                    pending={action.pending}
                    onClick={(event) => action.onSelect(event.currentTarget)}
                  />
                ))}
                {menu ? (
                  <DropdownMenu
                    triggerVariant="icon"
                    triggerLabel="More"
                    align="end"
                    items={entries}
                    onOpenChange={(open) => { if (open) setEntries(typeof menu === "function" ? menu(root.current!) : menu); }}
                  />
                ) : null}
              </Toolbar>
            </Presentation>
          ) : null}
        </>
      )}
    </ContextMenu>
  );
}
