"use client";

import { clsx } from "clsx";
import React from "react";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { AttachIcon } from "../../functional-primitive/icon/icon";
import styles from "./file-drop-area.module.css";

export interface FileDropAreaProps extends Omit<React.ComponentProps<"div">, "onDrop"> {
  /** Called with the files dropped. Folders are left out. */
  onFiles: (files: File[]) => void;
  /** What it says while files are over it. Defaults to "Drop to attach". */
  label?: string;
  /** Take no files for now. */
  disabled?: boolean;
  /** The part of the page that takes files, such as a whole conversation. */
  children?: React.ReactNode;
}

const carriesFiles = (event: DragEvent | React.DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;

/**
 * Lets files be dropped anywhere on a part of the page, which looks as it
 * always does until files are dragged over it. While it's on the page, a
 * file dropped beside it does nothing, instead of taking the browser away
 * from the page.
 *
 * Dropping needs a mouse, so always give another way to add files, such as
 * the attach button of a `MessageComposer`. For an area whose whole purpose
 * is taking files, use `FileDropZone`.
 */
export function FileDropArea({ onFiles, label = "Drop to attach", disabled = false, children, className, style, ...otherProps }: FileDropAreaProps) {
  const themeVars = useThemeCssVars();
  const [over, setOver] = React.useState(false);
  // Moving onto a child leaves the parent, so count the way in and out.
  const depth = React.useRef(0);
  const reset = () => { depth.current = 0; setOver(false); };

  React.useEffect(() => {
    if (disabled) return;
    const guard = (event: DragEvent) => {
      if (!carriesFiles(event) || event.defaultPrevented) return;
      event.preventDefault();
      if (event.type === "dragover" && event.dataTransfer) event.dataTransfer.dropEffect = "none";
    };
    window.addEventListener("dragover", guard);
    window.addEventListener("drop", guard);
    window.addEventListener("dragend", reset);
    return () => {
      window.removeEventListener("dragover", guard);
      window.removeEventListener("drop", guard);
      window.removeEventListener("dragend", reset);
      reset();
    };
  }, [disabled]);

  const takes = (event: React.DragEvent) => {
    if (disabled || !carriesFiles(event)) return false;
    event.preventDefault();
    return true;
  };

  return (
    <div
      className={clsx(styles.root, className)}
      style={{ ...themeVars.style, ...style }}
      data-drop-target={over ? "" : undefined}
      {...otherProps}
      onDragEnter={(event) => { if (takes(event)) { depth.current++; setOver(true); } }}
      onDragOver={(event) => { if (takes(event)) event.dataTransfer.dropEffect = "copy"; }}
      onDragLeave={(event) => { if (!disabled && carriesFiles(event) && --depth.current <= 0) reset(); }}
      onDrop={(event) => {
        if (!takes(event)) return;
        reset();
        const files = [...event.dataTransfer.items].flatMap((item) => {
          const file = item.kind === "file" && !item.webkitGetAsEntry?.()?.isDirectory ? item.getAsFile() : null;
          return file ? [file] : [];
        });
        if (files.length) onFiles(files);
      }}
    >
      {themeVars.provide(
        <>
          {children}
          {over ? <div className={styles.over}><span><AttachIcon /> {label}</span></div> : null}
        </>
      )}
    </div>
  );
}
