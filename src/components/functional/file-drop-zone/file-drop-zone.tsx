"use client";

import { clsx } from "clsx";
import React from "react";
import { Button as AriaButton, DropZone, FileTrigger, isFileDropItem, useLocale } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { CloseIcon, CloudUploadIcon, FileIcon } from "../../functional-primitive/icon/icon";
import { usePresentation } from "../../style/presentation/presentation";
import { Button } from "../button/button";
import { formatFileSize, sortIncomingFiles, type FileRejection } from "./file-drop-zone-rules";
import styles from "./file-drop-zone.module.css";

export type { FileRejection, FileRejectionReason } from "./file-drop-zone-rules";
export { fileMatchesAccept, formatFileSize } from "./file-drop-zone-rules";

export interface FileDropZoneProps {
  /** Label above the drop area. Names the area and the button that opens the file picker. */
  label?: string;
  /** Helper text below the area, such as the types and size allowed. Replaced by `error` text when an error is set. */
  helperText?: string;
  /** Error message below the area. When set, the area takes the error styling and the text is announced. */
  error?: string;
  /**
   * What can be added: MIME types (`"application/pdf"`), wildcards
   * (`"image/*"`) and extensions (`".csv"`). Filters the file picker and
   * turns away dropped files that don't match. Leave it out to allow any file.
   */
  accept?: readonly string[];
  /** Allow more than one file. With `false` (default), a new file replaces the one held. */
  multiple?: boolean;
  /** The most files held at once when `multiple` is set. Files past it are turned away. */
  maxFiles?: number;
  /** The largest file allowed, in bytes (`10_000_000` for 10 MB). Larger files are turned away. */
  maxSize?: number;
  /** The files held. Makes the zone controlled. */
  value?: readonly File[];
  /** The files held at first when uncontrolled. */
  defaultValue?: readonly File[];
  /** Called with the files held after files are added or removed. */
  onChange?: (files: File[]) => void;
  /**
   * Called with the files turned away from an add, and why. The zone also
   * lists them under the area until the next add, so you only need this to
   * log or explain further.
   */
  onReject?: (rejections: FileRejection[]) => void;
  /** Text inside the area beside the button. Defaults to "Drag files here, or" (or "Drag a file here, or"). */
  dropText?: string;
  /** The button's text. Defaults to "Choose files" (or "Choose a file"). */
  buttonText?: string;
  /** Offer the camera on phones: `"environment"` for the back camera, `"user"` for the front. Needs `accept` to include an image or video type. */
  camera?: "user" | "environment";
  /** Disable the zone: no drops, no picker, no removing. A disabled zone isn't submitted. */
  disabled?: boolean;
  /** Submit the files with a form under this name, as a native file input does (the form needs `encType="multipart/form-data"`). */
  name?: string;
  /** The id of the `<form>` to submit with, when the zone is outside it. */
  form?: string;
  /** The zone's id. */
  id?: string;
  /** Stretch to the parent's width. Defaults to `true`. */
  fullWidth?: boolean;
  /** Extra class on the zone's wrapper. */
  className?: string;
  /** Inline styles on the zone's wrapper. */
  style?: React.CSSProperties;
  /** Accessible name when there's no visible `label`. */
  "aria-label"?: string;
  /** Ids of elements that describe the zone, read after `helperText` or `error`. */
  "aria-describedby"?: string;
  /** Called when focus leaves the zone and its file list. */
  onBlur?: (event: React.FocusEvent<HTMLDivElement>) => void;
  /** Ref to the zone's wrapper. */
  ref?: React.Ref<HTMLDivElement>;
}

const REASONS: Record<FileRejection["reason"], (file: File, limit: string) => string> = {
  type: (file) => `${file.name} isn't a type that can be added.`,
  size: (file, limit) => `${file.name} is larger than ${limit}.`,
  count: (file) => `${file.name} wasn't added: there's no room for more files.`,
};

/**
 * Takes files by drag and drop or from the file picker, on React Aria's
 * DropZone and FileTrigger: a dashed area with a button inside, then the
 * list of files held, each with a remove button. Files that don't match
 * `accept`, are over `maxSize` or pass `maxFiles` are turned away and listed
 * with the reason. It holds files; sending them is up to you.
 */
export function FileDropZone({
  label,
  helperText,
  error,
  accept,
  multiple = false,
  maxFiles,
  maxSize,
  value,
  defaultValue,
  onChange,
  onReject,
  dropText,
  buttonText,
  camera,
  disabled = false,
  name,
  form,
  id,
  fullWidth = true,
  className,
  style,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  onBlur,
  ref,
}: FileDropZoneProps) {
  const register = usePresentation();
  const themeVars = useThemeCssVars();
  const { locale } = useLocale();
  const labelId = React.useId();
  const messageId = React.useId();
  const rejectedId = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [uncontrolled, setUncontrolled] = React.useState<readonly File[]>(defaultValue ?? []);
  const held = value ?? uncontrolled;
  const [rejected, setRejected] = React.useState<FileRejection[]>([]);
  const message = error || helperText;
  const limit = maxSize === undefined ? "" : formatFileSize(maxSize, locale);

  const update = (next: File[]) => {
    if (value === undefined) setUncontrolled(next);
    onChange?.(next);
  };

  const add = (incoming: File[]) => {
    if (disabled || incoming.length === 0) return;
    const result = sortIncomingFiles(incoming, held, { accept, maxSize, maxFiles, multiple });
    setRejected(result.rejected);
    if (result.rejected.length) onReject?.(result.rejected);
    if (result.files.length !== held.length || result.files.some((file, i) => file !== held[i])) update(result.files);
  };

  const remove = (index: number) => {
    setRejected([]);
    update(held.filter((_, i) => i !== index));
  };

  // A native file input carries the files to a plain form submit.
  React.useEffect(() => {
    const input = inputRef.current;
    if (!input || typeof DataTransfer === "undefined") return;
    const transfer = new DataTransfer();
    held.forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
  }, [held]);

  const describedByIds = clsx(message && messageId, rejected.length > 0 && rejectedId, describedBy) || undefined;

  return (
    <div
      ref={ref}
      id={id}
      className={clsx(styles.root, !fullWidth && styles.fit, className)}
      style={{ ...themeVars.style, ...style }}
      onBlur={onBlur ? (event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onBlur(event); } : undefined}
    >
      {label ? <span id={labelId} className={styles.label}>{label}</span> : null}
      <DropZone
        className={styles.zone}
        data-register={register}
        data-invalid={error ? true : undefined}
        isDisabled={disabled}
        // React Aria names its keyboard drop button from these: "Paste or drop files into Evidence".
        aria-label={label || !ariaLabel ? `Paste or drop ${multiple ? "files" : "a file"}${label ? " into" : ""}` : `Paste or drop ${multiple ? "files" : "a file"} into ${ariaLabel}`}
        aria-labelledby={label ? labelId : undefined}
        getDropOperation={() => (disabled ? "cancel" : "copy")}
        onDrop={async (event) => {
          const files = await Promise.all(event.items.filter(isFileDropItem).map((item) => item.getFile()));
          add(files);
        }}
      >
        <span className={styles.prompt}>
          <CloudUploadIcon size="md" />
          <span>{dropText ?? (multiple ? "Drag files here, or" : "Drag a file here, or")}</span>
        </span>
        <FileTrigger
          acceptedFileTypes={accept}
          allowsMultiple={multiple}
          defaultCamera={camera}
          onSelect={(list) => add(list ? Array.from(list) : [])}
        >
          <Button
            variant="secondary"
            disabled={disabled}
            aria-labelledby={label ? `${labelId} ${labelId}-button` : undefined}
            aria-describedby={describedByIds}
            id={label ? `${labelId}-button` : undefined}
          >
            {buttonText ?? (multiple ? "Choose files" : "Choose a file")}
          </Button>
        </FileTrigger>
      </DropZone>
      {name ? (
        <input ref={inputRef} type="file" name={name} form={form} multiple={multiple} disabled={disabled} hidden tabIndex={-1} aria-hidden="true" />
      ) : null}
      {held.length > 0 ? (
        <ul className={styles.files} aria-label={label ? `${label}: files added` : "Files added"}>
          {held.map((file, index) => (
            <li key={`${file.name}-${file.size}-${file.lastModified}-${index}`} className={styles.file}>
              <FileIcon size="md" />
              <span className={styles.fileName}>{file.name}</span>
              <span className={styles.fileSize}>{formatFileSize(file.size, locale)}</span>
              <AriaButton
                className={styles.remove}
                aria-label={`Remove ${file.name}`}
                isDisabled={disabled}
                onPress={() => remove(index)}
              >
                <CloseIcon size="control" />
              </AriaButton>
            </li>
          ))}
        </ul>
      ) : null}
      {/* Always present, so the reasons are announced when they appear. */}
      <div id={rejectedId} className={styles.rejected} aria-live="polite">
        {rejected.length > 0 ? (
          <ul className={styles.rejectedList}>
            {rejected.map(({ file, reason }, index) => (
              <li key={`${file.name}-${index}`}>{REASONS[reason](file, limit)}</li>
            ))}
          </ul>
        ) : null}
      </div>
      {message ? (
        <span id={messageId} className={clsx(styles.message, error && styles.error)} aria-live={error ? "polite" : undefined}>
          {message}
        </span>
      ) : null}
    </div>
  );
}
