/** Why a file was turned away. */
export type FileRejectionReason = "type" | "size" | "count";

/** A file the FileDropZone turned away, and why. */
export interface FileRejection {
  /** The file as it was dropped or chosen. */
  file: File;
  /** `"type"` when it isn't in `accept`, `"size"` when it's over `maxSize`, `"count"` when it would pass `maxFiles`. */
  reason: FileRejectionReason;
}

/**
 * Whether a file matches an `accept` list of MIME types (`"image/png"`),
 * MIME wildcards (`"image/*"`) and extensions (`".pdf"`), as a native file
 * input's `accept` does. An empty or missing list accepts everything.
 */
export function fileMatchesAccept(file: Pick<File, "name" | "type">, accept?: readonly string[]): boolean {
  if (!accept || accept.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (!rule) return false;
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/**
 * Sorts newly added files into accepted and rejected, given the files
 * already held. With `multiple` off, the newest acceptable file replaces
 * what's held.
 */
export function sortIncomingFiles(
  incoming: readonly File[],
  held: readonly File[],
  { accept, maxSize, maxFiles, multiple }: { accept?: readonly string[]; maxSize?: number; maxFiles?: number; multiple?: boolean }
): { files: File[]; rejected: FileRejection[] } {
  const rejected: FileRejection[] = [];
  const fitting: File[] = [];
  for (const file of incoming) {
    if (!fileMatchesAccept(file, accept)) rejected.push({ file, reason: "type" });
    else if (maxSize !== undefined && file.size > maxSize) rejected.push({ file, reason: "size" });
    else fitting.push(file);
  }
  if (!multiple) {
    const [first, ...rest] = fitting;
    for (const file of rest) rejected.push({ file, reason: "count" });
    return { files: first ? [first] : [...held], rejected };
  }
  const limit = maxFiles ?? Infinity;
  const files = [...held];
  for (const file of fitting) {
    if (files.length < limit) files.push(file);
    else rejected.push({ file, reason: "count" });
  }
  return { files, rejected };
}

/** A file size for people: `"820 byte"`, `"14 kB"`, `"2.4 MB"`, in the locale's format. Sizes use 1000, as operating systems show them. */
export function formatFileSize(bytes: number, locale?: string): string {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: units[unit],
    unitDisplay: "short",
    maximumFractionDigits: unit === 0 || value >= 10 ? 0 : 1,
  }).format(value);
}
