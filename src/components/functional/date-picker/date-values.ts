import { parseDate, type CalendarDate, type DateValue } from "@internationalized/date";

/** A calendar date as an ISO 8601 string, `"YYYY-MM-DD"`, as a native date input gives it. */
export type IsoDate = string;

/** A span of dates, both ends included, as ISO strings. */
export interface IsoDateRange {
  /** The first day, `"YYYY-MM-DD"`. */
  start: IsoDate;
  /** The last day, `"YYYY-MM-DD"`. */
  end: IsoDate;
}

/**
 * Reads an ISO date (`"2026-12-13"`) into React Aria's `CalendarDate`.
 * `null`, `""` and anything that isn't a valid date give `null`;
 * `undefined` stays `undefined` (uncontrolled). A full timestamp keeps only
 * its date part.
 */
export function toCalendarDate(value: IsoDate | null | undefined): CalendarDate | null | undefined {
  if (value === undefined) return undefined;
  if (!value) return null;
  try {
    return parseDate(value.slice(0, 10));
  } catch {
    return null;
  }
}

/** Writes a React Aria date back as `"YYYY-MM-DD"`, or `null` when there is none. */
export function fromCalendarDate(value: DateValue | null | undefined): IsoDate | null {
  return value ? value.toString().slice(0, 10) : null;
}

/** Reads an ISO range into React Aria's range, or `null` when either end is missing or invalid. */
export function toCalendarRange(
  value: IsoDateRange | null | undefined
): { start: CalendarDate; end: CalendarDate } | null | undefined {
  if (value === undefined) return undefined;
  const start = toCalendarDate(value?.start);
  const end = toCalendarDate(value?.end);
  return start && end ? { start, end } : null;
}

/** Writes a React Aria range back as ISO strings, or `null` when there is none. */
export function fromCalendarRange(value: { start: DateValue; end: DateValue } | null | undefined): IsoDateRange | null {
  if (!value) return null;
  const start = fromCalendarDate(value.start);
  const end = fromCalendarDate(value.end);
  return start && end ? { start, end } : null;
}
