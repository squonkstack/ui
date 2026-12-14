"use client";

import { clsx } from "clsx";
import React from "react";
import {
  Button,
  Calendar as AriaCalendar,
  CalendarCell,
  CalendarGrid,
  DateInput,
  DatePicker as AriaDatePicker,
  DateRangePicker as AriaDateRangePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  I18nProvider,
  Label,
  Popover,
  RangeCalendar as AriaRangeCalendar,
  Text,
  type DateValue,
} from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "../../functional-primitive/icon/icon";
import { usePresentation } from "../../style/presentation/presentation";
import { Motion } from "../../animation/motion/motion";
import { fromCalendarDate, fromCalendarRange, toCalendarDate, toCalendarRange, type IsoDate, type IsoDateRange } from "./date-values";
import styles from "./date-picker.module.css";

export type { IsoDate, IsoDateRange } from "./date-values";

/** The first day of the week in a calendar. */
export type FirstDayOfWeek = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

/** Props every date input and calendar shares. */
interface DateBounds {
  /** The earliest date that can be picked, `"YYYY-MM-DD"`. Earlier days are greyed out and a typed earlier date marks the field invalid. */
  minValue?: IsoDate;
  /** The latest date that can be picked, `"YYYY-MM-DD"`. */
  maxValue?: IsoDate;
  /**
   * Days that can't be picked inside the range, such as weekends or booked
   * days: called with each day as `"YYYY-MM-DD"`. Say why in `helperText`.
   */
  isDateUnavailable?: (date: IsoDate) => boolean;
  /** The first day of the week in the calendar. Defaults to the locale's (Monday in en-NZ, Sunday in en-US). */
  firstDayOfWeek?: FirstDayOfWeek;
  /** BCP 47 locale for the order of day, month and year, month names and the first day of the week, such as `"en-NZ"`. Defaults to React Aria's locale (`I18nProvider`, else the browser's). */
  locale?: string;
}

/** Props the two date inputs share. */
interface DateFieldShared extends DateBounds {
  /** Label rendered above the input, associated with it. */
  label?: string;
  /** Helper text below the input. Replaced by `error` text when an error is set. */
  helperText?: string;
  /** Error message. When set, the field takes the error styling and `aria-invalid`. */
  error?: string;
  /** Mark the field required: `aria-required` on each part of the date. */
  required?: boolean;
  /** Disable the field. A disabled field isn't submitted. */
  disabled?: boolean;
  /** Show the date without allowing changes. */
  readOnly?: boolean;
  /** The id of the `<form>` to submit with, when the field is outside it. */
  form?: string;
  /** The field's id. */
  id?: string;
  /** Focus the first part of the date on mount. */
  autoFocus?: boolean;
  /** Stretch to the parent's width. Defaults to `false`: a date is short, so the field fits it. */
  fullWidth?: boolean;
  /** Extra class on the field's wrapper. */
  className?: string;
  /** Inline styles on the field's wrapper. */
  style?: React.CSSProperties;
  /** Accessible name when there's no visible `label`. */
  "aria-label"?: string;
  /** Ids of elements that name the field. */
  "aria-labelledby"?: string;
  /** Ids of elements that describe the field, read after `helperText` or `error`. */
  "aria-describedby"?: string;
  /** Called when focus leaves the field (not when it moves between the day, month and year). */
  onBlur?: (event: React.FocusEvent<Element>) => void;
  /** Called when the field gains focus. */
  onFocus?: (event: React.FocusEvent<Element>) => void;
}

export interface DatePickerProps extends DateFieldShared {
  /** The date as `"YYYY-MM-DD"`, or `null` when empty. Makes the field controlled. */
  value?: IsoDate | null;
  /** The starting date when uncontrolled, `"YYYY-MM-DD"`, or `null` for empty. */
  defaultValue?: IsoDate | null;
  /** Called with `"YYYY-MM-DD"` when a whole date is typed or picked, and `null` when it is cleared. */
  onChange?: (value: IsoDate | null) => void;
  /** Submit the date with a form under this name, as `"YYYY-MM-DD"` (or `""`). */
  name?: string;
}

export interface DateRangePickerProps extends DateFieldShared {
  /** The range as `{ start, end }` in `"YYYY-MM-DD"`, both days included, or `null` when empty. Makes the field controlled. */
  value?: IsoDateRange | null;
  /** The starting range when uncontrolled, or `null` for empty. */
  defaultValue?: IsoDateRange | null;
  /** Called with `{ start, end }` once both ends are set, and `null` when the range is cleared. */
  onChange?: (value: IsoDateRange | null) => void;
  /** Submit the first day under this name, as `"YYYY-MM-DD"`. */
  startName?: string;
  /** Submit the last day under this name, as `"YYYY-MM-DD"`. */
  endName?: string;
  /** Let a range span unavailable days (a stay over a closed day). Defaults to `false`: a range stops at the first unavailable day. */
  allowsNonContiguousRanges?: boolean;
}

interface CalendarShared extends DateBounds {
  /** Disable every day. */
  disabled?: boolean;
  /** Show the selection without allowing changes. */
  readOnly?: boolean;
  /** Error message shown under the calendar; marks it invalid. */
  error?: string;
  /** Accessible name. The visible heading names the month; this names what is picked, such as "Walk date". Required. */
  "aria-label"?: string;
  /** Ids of elements that name the calendar, instead of `aria-label`. */
  "aria-labelledby"?: string;
  /** Extra class on the calendar. */
  className?: string;
  /** Inline styles on the calendar. */
  style?: React.CSSProperties;
  /** Focus the selected (or today's) day on mount. */
  autoFocus?: boolean;
}

export interface CalendarProps extends CalendarShared {
  /** The picked day, `"YYYY-MM-DD"`, or `null` for none. Makes the calendar controlled. */
  value?: IsoDate | null;
  /** The day picked at first when uncontrolled. */
  defaultValue?: IsoDate | null;
  /** Called with `"YYYY-MM-DD"` when a day is picked. */
  onChange?: (value: IsoDate) => void;
}

export interface RangeCalendarProps extends CalendarShared {
  /** The picked range, or `null` for none. Makes the calendar controlled. */
  value?: IsoDateRange | null;
  /** The range picked at first when uncontrolled. */
  defaultValue?: IsoDateRange | null;
  /** Called with `{ start, end }` once the second day is picked. */
  onChange?: (value: IsoDateRange) => void;
  /** Let a range span unavailable days. Defaults to `false`. */
  allowsNonContiguousRanges?: boolean;
}

/** Wraps in an I18nProvider when a locale is given; React Aria reads it from context. */
const withLocale = (locale: string | undefined, node: React.ReactElement) =>
  locale ? <I18nProvider locale={locale}>{node}</I18nProvider> : node;

const boundsFor = ({ minValue, maxValue, isDateUnavailable }: DateBounds) => ({
  minValue: toCalendarDate(minValue) ?? undefined,
  maxValue: toCalendarDate(maxValue) ?? undefined,
  isDateUnavailable: isDateUnavailable ? (date: DateValue) => isDateUnavailable(fromCalendarDate(date) ?? "") : undefined,
});

/** The month heading, the previous and next buttons and the grid of days. */
function CalendarBody() {
  return (
    <>
      <header className={styles.calendarHeader}>
        <Button slot="previous" className={styles.navButton}>
          <ChevronLeftIcon size="control" />
        </Button>
        <Heading className={styles.heading} />
        <Button slot="next" className={styles.navButton}>
          <ChevronRightIcon size="control" />
        </Button>
      </header>
      <CalendarGrid className={styles.grid} weekdayStyle="short">
        {(date) => <CalendarCell date={date} className={styles.cell} />}
      </CalendarGrid>
    </>
  );
}

/** The field box: the date's segments, then the calendar button. */
function DateFieldBox({ range }: { range?: boolean }) {
  const register = usePresentation();
  const segments = (slot?: "start" | "end") => (
    <DateInput slot={slot} className={styles.input}>
      {(segment) => <DateSegment segment={segment} className={styles.segment} />}
    </DateInput>
  );
  return (
    <Motion.Feedback field>
      <Group className={styles.group} data-register={register}>
        {range ? (
          <>
            {segments("start")}
            <span className={styles.dash} aria-hidden="true">–</span>
            {segments("end")}
          </>
        ) : (
          segments()
        )}
        <Button className={styles.action}>
          <CalendarIcon size="control" />
        </Button>
      </Group>
    </Motion.Feedback>
  );
}

function FieldMessage({ error, helperText }: { error?: string; helperText?: string }) {
  const message = error || helperText;
  return message ? (
    <Text slot={error ? "errorMessage" : "description"} className={styles.message} aria-live={error ? "polite" : undefined}>
      {message}
    </Text>
  ) : null;
}

/** The calendar popover under a date field. */
function CalendarPopover({ children }: { children: React.ReactNode }) {
  const portalVars = useThemeCssVars({ portal: true });
  return (
    <Motion.Pop>
      <Popover className={styles.popover} style={portalVars.style} placement="bottom start" offset={4}>
        <Dialog className={styles.dialog}>{portalVars.provide(children)}</Dialog>
      </Popover>
    </Motion.Pop>
  );
}

/**
 * A date input on React Aria's DatePicker: the day, month and year are
 * typed as separate parts in the locale's order, or picked from a calendar
 * that opens from the button. The value is an ISO string, `"YYYY-MM-DD"`,
 * the same as a native date input gives, so it stores and serialises as is.
 */
export function DatePicker({
  label,
  helperText,
  error,
  value,
  defaultValue,
  onChange,
  minValue,
  maxValue,
  isDateUnavailable,
  firstDayOfWeek,
  locale,
  required,
  disabled,
  readOnly,
  name,
  form,
  id,
  autoFocus,
  fullWidth = false,
  className,
  style,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  onBlur,
  onFocus,
}: DatePickerProps) {
  const themeVars = useThemeCssVars();
  const register = usePresentation();
  return withLocale(
    locale,
    <AriaDatePicker
      className={clsx(styles.root, fullWidth && styles.full, className)}
      style={{ ...themeVars.style, ...style }}
      id={id}
      value={toCalendarDate(value)}
      defaultValue={toCalendarDate(defaultValue)}
      onChange={onChange ? (next) => onChange(fromCalendarDate(next)) : undefined}
      {...boundsFor({ minValue, maxValue, isDateUnavailable })}
      firstDayOfWeek={firstDayOfWeek}
      isRequired={required}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isInvalid={error ? true : undefined}
      validationBehavior="aria"
      name={name}
      form={form}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onBlur={onBlur}
      onFocus={onFocus}
    >
      {label ? <Label className={styles.label}>{label}</Label> : null}
      <DateFieldBox />
      <FieldMessage error={error} helperText={helperText} />
      <CalendarPopover>
        <AriaCalendar className={styles.calendar} firstDayOfWeek={firstDayOfWeek} data-register={register}>
          <CalendarBody />
        </AriaCalendar>
      </CalendarPopover>
    </AriaDatePicker>
  );
}

/**
 * A pair of dates on React Aria's DateRangePicker: first and last day typed
 * in one field, or picked as a range on the calendar. The value is
 * `{ start, end }` as `"YYYY-MM-DD"` strings, both days included.
 */
export function DateRangePicker({
  label,
  helperText,
  error,
  value,
  defaultValue,
  onChange,
  minValue,
  maxValue,
  isDateUnavailable,
  allowsNonContiguousRanges,
  firstDayOfWeek,
  locale,
  required,
  disabled,
  readOnly,
  startName,
  endName,
  form,
  id,
  autoFocus,
  fullWidth = false,
  className,
  style,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  onBlur,
  onFocus,
}: DateRangePickerProps) {
  const themeVars = useThemeCssVars();
  const register = usePresentation();
  return withLocale(
    locale,
    <AriaDateRangePicker
      className={clsx(styles.root, fullWidth && styles.full, className)}
      style={{ ...themeVars.style, ...style }}
      id={id}
      value={toCalendarRange(value)}
      defaultValue={toCalendarRange(defaultValue)}
      onChange={onChange ? (next) => onChange(fromCalendarRange(next)) : undefined}
      {...boundsFor({ minValue, maxValue, isDateUnavailable })}
      allowsNonContiguousRanges={allowsNonContiguousRanges}
      firstDayOfWeek={firstDayOfWeek}
      isRequired={required}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isInvalid={error ? true : undefined}
      validationBehavior="aria"
      startName={startName}
      endName={endName}
      form={form}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onBlur={onBlur}
      onFocus={onFocus}
    >
      {label ? <Label className={styles.label}>{label}</Label> : null}
      <DateFieldBox range />
      <FieldMessage error={error} helperText={helperText} />
      <CalendarPopover>
        <AriaRangeCalendar className={styles.calendar} firstDayOfWeek={firstDayOfWeek} data-register={register}>
          <CalendarBody />
        </AriaRangeCalendar>
      </CalendarPopover>
    </AriaDateRangePicker>
  );
}

/**
 * A month of days to pick one from, on React Aria's Calendar, shown in the
 * page rather than in a popover: for a booking page or a sidebar filter.
 * Arrow keys move by day and week, Page Up and Page Down by month.
 */
export function Calendar({ value, defaultValue, onChange, minValue, maxValue, isDateUnavailable, firstDayOfWeek, locale, disabled, readOnly, error, className, style, autoFocus, "aria-label": ariaLabel, "aria-labelledby": labelledBy }: CalendarProps) {
  const themeVars = useThemeCssVars();
  const register = usePresentation();
  return withLocale(
    locale,
    <AriaCalendar
      className={clsx(styles.calendar, styles.standalone, className)}
      style={{ ...themeVars.style, ...style }}
      data-register={register}
      value={toCalendarDate(value)}
      defaultValue={toCalendarDate(defaultValue)}
      onChange={onChange ? (next) => { const iso = fromCalendarDate(next); if (iso) onChange(iso); } : undefined}
      {...boundsFor({ minValue, maxValue, isDateUnavailable })}
      firstDayOfWeek={firstDayOfWeek}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isInvalid={error ? true : undefined}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
    >
      <CalendarBody />
      {error ? <Text slot="errorMessage" className={clsx(styles.message, styles.calendarError)}>{error}</Text> : null}
    </AriaCalendar>
  );
}

/**
 * A month of days to pick a range from, on React Aria's RangeCalendar,
 * shown in the page: the first press picks the start, the second the end.
 */
export function RangeCalendar({ value, defaultValue, onChange, minValue, maxValue, isDateUnavailable, allowsNonContiguousRanges, firstDayOfWeek, locale, disabled, readOnly, error, className, style, autoFocus, "aria-label": ariaLabel, "aria-labelledby": labelledBy }: RangeCalendarProps) {
  const themeVars = useThemeCssVars();
  const register = usePresentation();
  return withLocale(
    locale,
    <AriaRangeCalendar
      className={clsx(styles.calendar, styles.standalone, className)}
      style={{ ...themeVars.style, ...style }}
      data-register={register}
      value={toCalendarRange(value)}
      defaultValue={toCalendarRange(defaultValue)}
      onChange={onChange ? (next) => { const range = fromCalendarRange(next); if (range) onChange(range); } : undefined}
      {...boundsFor({ minValue, maxValue, isDateUnavailable })}
      allowsNonContiguousRanges={allowsNonContiguousRanges}
      firstDayOfWeek={firstDayOfWeek}
      isDisabled={disabled}
      isReadOnly={readOnly}
      isInvalid={error ? true : undefined}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
    >
      <CalendarBody />
      {error ? <Text slot="errorMessage" className={clsx(styles.message, styles.calendarError)}>{error}</Text> : null}
    </AriaRangeCalendar>
  );
}
