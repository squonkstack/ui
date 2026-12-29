"use client";

import { clsx } from "clsx";
import React from "react";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { motionTiming } from "../../animation/motion/motion-timing";
import { ArrowDownIcon } from "../../functional-primitive/icon/icon";
import { Presentation } from "../../style/presentation/presentation";
import { Button } from "../button/button";
import { Spinner } from "../spinner/spinner";
import styles from "./message-list.module.css";

/** What an app can ask of a `MessageList`, through `actionsRef`. */
export interface MessageListActions {
  /** Go to the newest message and stay there, such as after sending one. */
  scrollToEnd: (options?: { smooth?: boolean }) => void;
}

export interface MessageListProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** Names the conversation for assistive technology: "Conversation with Aroha". */
  label: string;
  /** `Message`s, oldest first, in `MessageGroup`s if you like, with anything else that belongs between them. Give each a stable `key`. */
  children?: React.ReactNode;
  /** Shown in the middle while there are no messages: an `<EmptyState>`. */
  empty?: React.ReactNode;
  /** Called for messages older than the first one here: as the reader nears
   *  the top, and from the button there. Leave it out once there are none. */
  onLoadEarlier?: () => void;
  /** Earlier messages are on their way. */
  loadingEarlier?: boolean;
  /** Notified as the reader leaves the newest message or comes back to it. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** Receives `scrollToEnd`. */
  actionsRef?: React.Ref<MessageListActions>;
}

/** How near the end still counts as there: the reader sees the last line. */
const NEAR_END = 80;
/** How long after the last movement a scroll counts as finished. */
const SCROLL_REST_MS = 200;
/** How far above the top the next earlier messages are asked for. */
const LOAD_AHEAD = "300px 0px 0px";

/**
 * The messages of a conversation in a box that scrolls. It opens at the
 * newest and stays there as more arrive, unless the reader has gone up to
 * read. Then nothing moves under them, whatever loads above or below, and a
 * button says how many are new and leads back.
 *
 * It fills the space it's given: put it in a column with a height, over a
 * `MessageComposer`. New messages are announced (`role="log"`); earlier ones
 * being loaded are not.
 */
export function MessageList({
  label,
  children,
  empty,
  onLoadEarlier,
  loadingEarlier = false,
  onAtEndChange,
  actionsRef,
  className,
  style,
  ...otherProps
}: MessageListProps) {
  const themeVars = useThemeCssVars();
  const scroller = React.useRef<HTMLDivElement>(null);
  const column = React.useRef<HTMLDivElement>(null);
  const top = React.useRef<HTMLDivElement>(null);
  const pinned = React.useRef(true);
  /** Where the box was scrolled to when last looked at, to tell which way the reader goes. */
  const lastTop = React.useRef(0);
  /** The reader is on the way up, though still near the end: until this rests, nothing pulls them back. */
  const rising = React.useRef<{ timer: number; missed: boolean } | null>(null);
  /** The last message the reader has had in front of them. */
  const seen = React.useRef<Element | null>(null);
  /** The message at the top of the box and where it sits, to put it back there. */
  const anchor = React.useRef<{ element: Element; at: number } | null>(null);
  const [away, setAway] = React.useState(false);
  const [missed, setMissed] = React.useState(0);
  const isEmpty = React.Children.toArray(children).length === 0;
  const showsEmpty = isEmpty && empty != null;

  const messages = () => column.current?.querySelectorAll("[data-message]") ?? ([] as unknown as NodeListOf<Element>);

  const remember = () => {
    const box = scroller.current;
    if (!box) return;
    const edge = box.getBoundingClientRect().top;
    const all = messages();
    // The first message that reaches below the top edge. They are in order, so halve the search.
    let low = 0;
    let high = all.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (all[middle]!.getBoundingClientRect().bottom > edge) high = middle;
      else low = middle + 1;
    }
    const element = all[low];
    anchor.current = element ? { element, at: element.getBoundingClientRect().top - edge } : null;
  };

  const gap = (box: HTMLElement) => box.scrollHeight - box.scrollTop - box.clientHeight;

  /**
   * Notices the reader starting up from the end. A scroll begins with small
   * steps, and going to the end during one would cancel it. Content that
   * shrinks also lowers `scrollTop`, but leaves the box at its end.
   */
  const watchRise = (box: HTMLElement) => {
    const up = box.scrollTop < lastTop.current && gap(box) >= 1;
    lastTop.current = box.scrollTop;
    if (!up) return;
    const missed = rising.current?.missed ?? false;
    window.clearTimeout(rising.current?.timer);
    rising.current = {
      missed,
      timer: window.setTimeout(() => {
        const late = rising.current?.missed;
        rising.current = null;
        if (late) settle();
      }, SCROLL_REST_MS),
    };
  };
  React.useEffect(() => () => window.clearTimeout(rising.current?.timer), []);

  /** After anything changes size: stay at the end, or leave what is being read where it is. */
  const settle = () => {
    const box = scroller.current;
    if (!box) return;
    const all = messages();
    if (pinned.current) {
      watchRise(box);
      if (rising.current) {
        rising.current.missed = true;
        return;
      }
      box.scrollTop = box.scrollHeight;
      lastTop.current = box.scrollTop;
      seen.current = all[all.length - 1] ?? null;
      return;
    }
    const held = anchor.current;
    if (held?.element.isConnected) {
      const moved = held.element.getBoundingClientRect().top - box.getBoundingClientRect().top - held.at;
      if (Math.abs(moved) >= 1) box.scrollTop += moved;
    }
    remember();
    const last = seen.current;
    let count = 0;
    if (last?.isConnected) {
      for (let i = all.length - 1; i >= 0 && all[i] !== last; i--) if ((all[i] as HTMLElement).dataset.from !== "self") count++;
    }
    setMissed(count);
  };

  const scrollToEnd: MessageListActions["scrollToEnd"] = ({ smooth = false } = {}) => {
    const box = scroller.current;
    if (!box) return;
    pinned.current = true;
    window.clearTimeout(rising.current?.timer);
    rising.current = null;
    lastTop.current = box.scrollTop;
    box.scrollTo({ top: box.scrollHeight, behavior: smooth && !motionTiming(box, "--squonk-roles-motion-panel").reduced ? "smooth" : "auto" });
  };
  React.useImperativeHandle(actionsRef, () => ({ scrollToEnd }));

  const onScroll = () => {
    const box = scroller.current!;
    watchRise(box);
    const near = gap(box) < NEAR_END;
    if (near !== pinned.current || near === away) {
      setAway(!near);
      if (near === away) onAtEndChange?.(near);
    }
    pinned.current = near;
    if (near) {
      const all = messages();
      seen.current = all[all.length - 1] ?? null;
      setMissed(0);
    }
    remember();
  };

  // Every render may have added messages; pictures, steps and the box below change sizes between renders.
  React.useLayoutEffect(settle);
  const resized = React.useEffectEvent(settle);
  React.useEffect(() => {
    const watch = new ResizeObserver(() => resized());
    if (column.current) watch.observe(column.current);
    if (scroller.current) watch.observe(scroller.current);
    return () => watch.disconnect();
    // The column isn't there while the list shows that it's empty.
  }, [showsEmpty]);

  // Ask for earlier messages as the top comes near. If an answer brings none, wait for the button.
  const asked = React.useRef<Element | null>(null);
  const load = React.useEffectEvent(() => onLoadEarlier?.());
  const more = onLoadEarlier !== undefined;
  React.useEffect(() => {
    if (!more || loadingEarlier || !top.current) return;
    const watch = new IntersectionObserver((entries) => {
      const first = messages()[0] ?? null;
      if (!first || first === asked.current || !entries.some((entry) => entry.isIntersecting)) return;
      asked.current = first;
      load();
    }, { root: scroller.current, rootMargin: LOAD_AHEAD });
    watch.observe(top.current);
    return () => watch.disconnect();
  }, [more, loadingEarlier, showsEmpty]);

  // Earlier messages are additions too, but not news: hold the announcements until they are in.
  const [quiet, setQuiet] = React.useState(loadingEarlier);
  if (loadingEarlier && !quiet) setQuiet(true);
  React.useEffect(() => {
    if (loadingEarlier || !quiet) return;
    const timer = window.setTimeout(() => setQuiet(false), 500);
    return () => window.clearTimeout(timer);
  }, [loadingEarlier, quiet]);

  return (
    <div className={clsx(styles.root, className)} style={{ ...themeVars.style, ...style }} {...otherProps}>
      {themeVars.provide(
        <>
          <div
            ref={scroller}
            className={styles.scroller}
            role="log"
            aria-label={label}
            aria-live={quiet ? "off" : "polite"}
            aria-busy={loadingEarlier || undefined}
            // A box that scrolls must be reachable from the keyboard.
            tabIndex={0}
            onScroll={onScroll}
          >
            {showsEmpty ? <div className={styles.empty}>{empty}</div> : (
              <div ref={column} className={styles.column}>
                {more ? (
                  <Presentation register="compact">
                    <div ref={top} className={styles.earlier}>
                      {loadingEarlier ? <Spinner label="Loading earlier messages" /> : <Button variant="ghost" onClick={onLoadEarlier}>Show earlier messages</Button>}
                    </div>
                  </Presentation>
                ) : null}
                {children}
              </div>
            )}
          </div>
          {away && !isEmpty ? (
            <Presentation register="compact">
              <Button variant="secondary" shape="pill" className={styles.latest} onClick={() => scrollToEnd({ smooth: true })}>
                <ArrowDownIcon /> {missed > 0 ? `${missed} new` : "Latest"}
              </Button>
            </Presentation>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface MessageGroupProps extends Omit<React.ComponentProps<"section">, "aria-label"> {
  /** What the messages share, such as the day: "Today". */
  label: string;
  /** The messages. */
  children?: React.ReactNode;
}

/** Messages under a heading that stays at the top while they pass, such as the day they were sent. */
export function MessageGroup({ label, children, className, style, ...otherProps }: MessageGroupProps) {
  const themeVars = useThemeCssVars();
  return (
    <section aria-label={label} className={clsx(styles.group, className)} style={{ ...themeVars.style, ...style }} {...otherProps}>
      {themeVars.provide(
        <>
          <div className={styles.heading} aria-hidden="true"><span>{label}</span></div>
          {children}
        </>
      )}
    </section>
  );
}
