import React from "react";
import { DatePicker, DateRangePicker, RangeCalendar, type DatePickerProps, type DateRangePickerProps, type RangeCalendarProps } from "./date-picker";

/**
 * Component tests can't pass a synchronous function to the browser, so
 * harnesses take the unavailable days as a list.
 */
type WithUnavailable<P> = Omit<P, "onChange" | "isDateUnavailable"> & { unavailable?: string[] };
const unavailableFrom = (days?: string[]) => (days ? (iso: string) => days.includes(iso) : undefined);

/** A DatePicker that prints the last value it reported, for component tests. */
export function DatePickerHarness({ unavailable, ...props }: WithUnavailable<DatePickerProps>) {
  const [reported, setReported] = React.useState<string | null | undefined>(undefined);
  return (
    <div>
      <DatePicker label="Walk date" {...props} isDateUnavailable={unavailableFrom(unavailable)} onChange={setReported} />
      <output data-testid="value">{reported === undefined ? "" : String(reported)}</output>
    </div>
  );
}

/** A DateRangePicker that prints the last value it reported, for component tests. */
export function DateRangePickerHarness({ unavailable, ...props }: WithUnavailable<DateRangePickerProps>) {
  const [reported, setReported] = React.useState<{ start: string; end: string } | null | undefined>(undefined);
  return (
    <div>
      <DateRangePicker label="Stay" {...props} isDateUnavailable={unavailableFrom(unavailable)} onChange={setReported} />
      <output data-testid="value">{reported === undefined ? "" : reported === null ? "null" : `${reported.start}/${reported.end}`}</output>
    </div>
  );
}

/** Weekends, as an `isDateUnavailable` for stories and tests. */
export const isWeekend = (iso: string) => {
  const day = new Date(`${iso}T12:00:00Z`).getUTCDay();
  return day === 0 || day === 6;
};

/** A RangeCalendar with unavailable days given as a list, for component tests. */
export function RangeCalendarWithUnavailable({ unavailable, ...props }: WithUnavailable<RangeCalendarProps>) {
  return <RangeCalendar {...props} isDateUnavailable={unavailableFrom(unavailable)} />;
}
