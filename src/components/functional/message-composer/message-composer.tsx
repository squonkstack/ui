"use client";

import { clsx } from "clsx";
import React from "react";
import { FileTrigger, TextArea as AriaTextArea } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { ArrowUpIcon, AttachIcon, StopIcon } from "../../functional-primitive/icon/icon";
import { Motion } from "../../animation/motion/motion";
import { usePresentation } from "../../style/presentation/presentation";
import { IconButton } from "../icon-button/icon-button";
import { fitHeight, useRefitOnWidth } from "../textarea/fit-height";
import styles from "./message-composer.module.css";

export interface MessageComposerProps extends Omit<React.ComponentProps<"form">, "children" | "onChange" | "onSubmit"> {
  /** Names the box: "Message Aroha". Also its placeholder, unless you give one. */
  label: string;
  /** The words so far. */
  value: string;
  /** Called with the words as they change. */
  onChange: (value: string) => void;
  /** Called to send, by the button or by `Enter`. Only when there is something to send and nothing in the way. */
  onSend: () => void;
  /** What the empty box says. Defaults to `label`. */
  placeholder?: string;
  /** Names the send button. Defaults to "Send". */
  sendLabel?: string;
  /** The message is on its way. The box stays open for the next one. */
  sending?: boolean;
  /** Why it can't be sent yet, such as "Wait for the photo to finish". Trying to send says so. */
  blocked?: string;
  /** What went wrong with the last one. Shown over the box and announced. */
  error?: string;
  /** Files going with it: an `<AttachmentGroup>` of `variant="card"`. With any here, a message needs no words. */
  attachments?: React.ReactNode;
  /** Called with files chosen or pasted. Shows the attach button. To take
   *  files dropped anywhere on the conversation, wrap it in a `FileDropArea`. */
  onFiles?: (files: File[]) => void;
  /** The kinds of file the picker offers, as in `FileDropZone`. Pasted files are yours to check. */
  accept?: readonly string[];
  /** Over the words, inside the box: who it goes to, or what it's about. */
  header?: React.ReactNode;
  /** Beside the attach button: more things to add. */
  start?: React.ReactNode;
  /** Before the send button. */
  end?: React.ReactNode;
  /** Takes the send button's place while the box is empty, such as a microphone to talk instead. */
  idleAction?: React.ReactNode;
  /** Called to stop the work under way. Shows a stop button; writing on stays possible. */
  onStop?: () => void;
  /** It has been asked to stop. */
  stopping?: boolean;
  /** The most characters it takes. The number left shows as it runs out. */
  maxLength?: number;
  /** When `Enter` sends (`Shift`+`Enter` starts a new line). `auto` (default)
   *  leaves it as a new line on a touch keyboard, where the button sends. */
  sendOnEnter?: "auto" | "always" | "never";
  /** Can't be used at all. */
  disabled?: boolean;
  /** Ref to the text box, to focus it. */
  inputRef?: React.Ref<HTMLTextAreaElement>;
}

const usesTouch = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * Where a message is written: one box with its files, the words and the
 * buttons. It grows with the words up to a limit, then scrolls. You hold
 * the words and the files; it decides when they may go.
 */
export function MessageComposer({
  label,
  value,
  onChange,
  onSend,
  placeholder = label,
  sendLabel = "Send",
  sending = false,
  blocked,
  error,
  attachments,
  onFiles,
  accept,
  header,
  start,
  end,
  idleAction,
  onStop,
  stopping = false,
  maxLength,
  sendOnEnter = "auto",
  disabled = false,
  inputRef,
  className,
  style,
  ...otherProps
}: MessageComposerProps) {
  const themeVars = useThemeCssVars();
  const register = usePresentation();
  const box = React.useRef<HTMLTextAreaElement>(null);
  React.useImperativeHandle(inputRef, () => box.current!, []);
  const hintId = React.useId();
  const [tried, setTried] = React.useState(false);
  const hasFiles = attachments != null && attachments !== false;
  const empty = value.trim() === "" && !hasFiles;
  // Said once someone tries, and gone as soon as the reason is.
  const why = tried && blocked && !empty ? blocked : undefined;
  if (tried && (!blocked || empty)) setTried(false);
  const left = maxLength === undefined ? undefined : maxLength - value.length;
  const showLeft = left !== undefined && left <= Math.min(500, maxLength! / 10);

  React.useLayoutEffect(() => {
    if (box.current) fitHeight(box.current);
  }, [value, register]);
  useRefitOnWidth(box);

  const send = () => {
    if (empty || sending || disabled) return;
    if (blocked) return setTried(true);
    onSend();
  };
  const add = (files: File[]) => {
    if (files.length) onFiles?.(files);
    box.current?.focus({ preventScroll: true });
  };

  return (
    <form
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      {...otherProps}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {themeVars.provide(
        <>
          {error ? <p role="alert" className={styles.error}>{error}</p> : null}
          <Motion.Feedback field>
            <div
              className={styles.box}
              data-register={register}
              data-disabled={disabled ? "" : undefined}
              onPointerDown={(event) => {
                // A press on the box's own padding goes to the words.
                if (event.target !== event.currentTarget) return;
                event.preventDefault();
                box.current?.focus();
              }}
            >
              {header != null ? <div className={styles.header}>{header}</div> : null}
              {hasFiles ? <div className={styles.files}>{attachments}</div> : null}
              <div className={styles.row}>
                {onFiles ? (
                  <FileTrigger allowsMultiple acceptedFileTypes={accept} onSelect={(list) => add([...(list ?? [])])}>
                    <IconButton icon={<AttachIcon />} label="Attach files" disabled={disabled} />
                  </FileTrigger>
                ) : null}
                {start}
                <AriaTextArea
                  ref={box}
                  className={styles.input}
                  aria-label={label}
                  aria-describedby={hintId}
                  placeholder={placeholder}
                  rows={1}
                  value={value}
                  maxLength={maxLength}
                  disabled={disabled}
                  onChange={(event) => onChange(event.target.value)}
                  onPaste={(event) => {
                    const files = [...event.clipboardData.files];
                    // A copied spreadsheet also carries a picture of itself; its words are what was meant.
                    if (!onFiles || !files.length || event.clipboardData.getData("text/plain")) return;
                    event.preventDefault();
                    add(files);
                  }}
                  onKeyDown={(event) => {
                    // Enter may be choosing a word in Japanese or Chinese.
                    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
                    if (sendOnEnter === "never" || (sendOnEnter === "auto" && usesTouch())) return;
                    event.preventDefault();
                    send();
                  }}
                />
                {showLeft ? <span className={styles.left} aria-hidden="true">{left}</span> : null}
                {end}
                {onStop ? <IconButton icon={<StopIcon />} label="Stop" className={styles.stop} disabled={stopping} onClick={onStop} /> : null}
                {idleAction != null && empty && !sending ? idleAction : (
                  <IconButton
                    type="submit"
                    icon={<ArrowUpIcon />}
                    label={sendLabel}
                    variant="primary"
                    lift={false}
                    pending={sending}
                    disabled={disabled || empty}
                    className={styles.send}
                    data-blocked={blocked ? "" : undefined}
                  />
                )}
              </div>
            </div>
          </Motion.Feedback>
          {why ? <p role="status" className={styles.why}>{why}</p> : null}
          <span id={hintId} className={styles.spoken}>
            {sendOnEnter === "never" ? "" : "Enter sends and Shift Enter starts a new line. "}
            {onFiles ? "Paste files to attach them. " : ""}
            {showLeft ? `${left} characters left.` : ""}
          </span>
        </>
      )}
    </form>
  );
}
