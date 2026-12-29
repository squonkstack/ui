"use client";

import { clsx } from "clsx";
import React from "react";
import { Button as AriaButton, Link as AriaLink } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { Motion } from "../../animation/motion/motion";
import { CloseIcon, FileIcon, RefreshIcon, type IconProps } from "../../functional-primitive/icon/icon";
import { Presentation } from "../../style/presentation/presentation";
import { IconButton } from "../icon-button/icon-button";
import styles from "./attachment.module.css";

export type AttachmentVariant = "line" | "card" | "picture";

export interface AttachmentProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The file's name. It's cut short in the middle of a tight space, and shown whole in a tooltip. */
  name: string;
  /** Beside or under the name: its size or kind, such as "2.4 MB". */
  detail?: React.ReactNode;
  /** `line` (default) is one line, for a file sent in a message. `card` has a
   *  small picture and two lines, for a file being added. `picture` shows the
   *  image itself; it needs `preview`. */
  variant?: AttachmentVariant;
  /** The kind of file, such as `<ImageIcon />`. Defaults to a plain file. */
  icon?: React.ReactElement<IconProps>;
  /** Address of a small picture of it. */
  preview?: string;
  /** How far the upload has got, from 0 to 1. Leave it out once the file is in. */
  progress?: number;
  /** Why it didn't go in. Replaces `detail`, and is announced. */
  error?: string;
  /** Called to open it. Makes the file a button. */
  onOpen?: () => void;
  /** Where it opens instead. Makes the file a link. */
  href?: string;
  /** Called to try a failed upload again. The button shows only with an `error`. */
  onRetry?: () => void;
  /** Called to take it out. Shows a remove button. */
  onRemove?: () => void;
}

/**
 * A file that goes with something: sent in a message, listed on a record, or
 * waiting in a message box while it uploads. It shows what the file is and
 * how it's doing; adding and sending files is up to you (`FileDropZone`,
 * `MessageComposer`).
 */
export function Attachment({
  name,
  detail,
  variant = "line",
  icon = <FileIcon />,
  preview,
  progress,
  error,
  onOpen,
  href,
  onRetry,
  onRemove,
  className,
  style,
  ...otherProps
}: AttachmentProps) {
  const themeVars = useThemeCssVars();
  const percent = progress === undefined ? undefined : Math.round(Math.min(1, Math.max(0, progress)) * 100);
  const says = error ?? detail ?? (percent === undefined ? undefined : `${percent}%`);
  const content = variant === "picture" && preview ? (
    <img src={preview} alt={name} className={styles.image} loading="lazy" />
  ) : (
    <>
      <span className={styles.mark} aria-hidden="true">
        {preview && variant === "card" ? <img src={preview} alt="" /> : React.cloneElement(icon, { size: icon.props.size ?? "control" })}
      </span>
      <span className={styles.words}>
        <span className={styles.name}>{name}</span>
        {says != null ? <span className={styles.detail} role={error ? "alert" : undefined}>{says}</span> : null}
      </span>
    </>
  );

  return (
    <div
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      data-variant={variant}
      data-failed={error ? "" : undefined}
      title={error ?? name}
      {...otherProps}
    >
      {themeVars.provide(
        <>
          {href !== undefined ? (
            <Motion.Feedback><AriaLink className={styles.main} href={href} target="_blank" rel="noreferrer">{content}</AriaLink></Motion.Feedback>
          ) : onOpen ? (
            <Motion.Feedback><AriaButton className={styles.main} onPress={onOpen}>{content}</AriaButton></Motion.Feedback>
          ) : (
            <span className={styles.main}>{content}</span>
          )}
          {(error && onRetry) || onRemove ? (
            <Presentation register="compact">
              <span className={styles.actions}>
                {error && onRetry ? <IconButton icon={<RefreshIcon />} label={`Try ${name} again`} onClick={onRetry} /> : null}
                {onRemove ? <IconButton icon={<CloseIcon />} label={`Remove ${name}`} onClick={onRemove} /> : null}
              </span>
            </Presentation>
          ) : null}
          {percent !== undefined && !error ? (
            <span className={styles.track} role="progressbar" aria-label={`Adding ${name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
              <Motion.Shift><span className={styles.bar} style={{ width: `${Math.max(4, percent)}%` }} /></Motion.Shift>
            </span>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface AttachmentGroupProps extends React.ComponentProps<"div"> {
  /** Names the files together, such as "Files to send". */
  label: string;
  /** `end` lines them up with the end edge, as in your own messages. Defaults to `start`. */
  align?: "start" | "end";
  /** `Attachment`s. */
  children?: React.ReactNode;
}

/** Files side by side, wrapping as they need. More than one picture makes each smaller. */
export function AttachmentGroup({ label, align = "start", children, className, style, ...otherProps }: AttachmentGroupProps) {
  const themeVars = useThemeCssVars();
  const each = React.Children.toArray(children);
  return (
    <div
      role="list"
      aria-label={label}
      className={clsx(styles.group, className)}
      style={{ ...themeVars.style, ...style }}
      data-align={align}
      data-many={each.length > 1 ? "" : undefined}
      {...otherProps}
    >
      {themeVars.provide(each.map((child, i) => (
        <div key={React.isValidElement(child) && child.key !== null ? child.key : i} role="listitem" className={styles.member}>{child}</div>
      )))}
    </div>
  );
}
