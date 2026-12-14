"use client";

import { clsx } from "clsx";
import React from "react";
import {
  I18nProvider,
  Label,
  Slider as AriaSlider,
  SliderOutput,
  SliderThumb,
  SliderTrack,
} from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { usePresentation } from "../../style/presentation/presentation";
import styles from "./slider.module.css";

/** A Slider's value: one number, or a `[start, end]` pair for a range. */
export type SliderValue = number | readonly [number, number];

export interface SliderProps<T extends SliderValue = number> {
  /** Label rendered above the track. Names the thumb, or both thumbs of a range. */
  label?: string;
  /** Helper text below the track, read as the thumbs' description. Replaced by `error` text when an error is set. */
  helperText?: string;
  /** Error message below the track. When set, the thumbs take `aria-invalid` and the text is announced. */
  error?: string;
  /**
   * The value: a number, or `[start, end]` for a range with two thumbs.
   * Makes the slider controlled. Its shape (number or pair) also picks one
   * thumb or two.
   */
  value?: T;
  /** The starting value when uncontrolled: a number, or `[start, end]` for a range. Defaults to `minValue`. */
  defaultValue?: T;
  /** Called as the value changes, on every step of a drag or key press. */
  onChange?: (value: T) => void;
  /** Called once when people let go of a thumb or finish a key press: the place to save or fetch. */
  onChangeEnd?: (value: T) => void;
  /** The low end of the scale. Defaults to `0`. */
  minValue?: number;
  /** The high end of the scale. Defaults to `100`. */
  maxValue?: number;
  /** The amount a key press moves a thumb, and the values a drag snaps to. Defaults to `1`. */
  step?: number;
  /**
   * How the value is shown beside the label, as `Intl.NumberFormat` options:
   * `{ style: "percent" }` (the value is then a fraction, so set
   * `maxValue={1}` and `step={0.01}`), `{ style: "unit", unit: "kilometer" }`
   * or `{ style: "currency", currency: "NZD" }`.
   */
  formatOptions?: Intl.NumberFormatOptions;
  /** BCP 47 locale for the shown value, such as `"en-NZ"`. Defaults to React Aria's locale. */
  locale?: string;
  /** Show the formatted value beside the label. Defaults to `true`. Hide it only when the value is shown elsewhere. */
  showValue?: boolean;
  /** Names for a range's two thumbs, read after the label. Defaults to `["Minimum", "Maximum"]`. */
  thumbLabels?: readonly [string, string];
  /** Lay the track out across (`"horizontal"`, default) or up and down (`"vertical"`). A vertical slider takes its height from its parent. */
  orientation?: "horizontal" | "vertical";
  /** Disable the slider. A disabled slider isn't submitted. */
  disabled?: boolean;
  /**
   * Submit the value with a form under this name. A range submits two
   * values under the same name, start then end (`formData.getAll(name)`).
   */
  name?: string;
  /** The id of the `<form>` to submit with, when the slider is outside it. */
  form?: string;
  /** The slider's id. */
  id?: string;
  /** Stretch to the parent's width. Defaults to `true`. With `false`, the track is a comfortable fixed length. */
  fullWidth?: boolean;
  /** Extra class on the slider's wrapper. */
  className?: string;
  /** Inline styles on the slider's wrapper. */
  style?: React.CSSProperties;
  /** Accessible name when there's no visible `label`. */
  "aria-label"?: string;
  /** Ids of elements that name the slider. */
  "aria-labelledby"?: string;
  /** Ids of elements that describe the slider, read after `helperText` or `error`. */
  "aria-describedby"?: string;
  /** Called when a thumb loses focus. */
  onBlur?: (event: React.FocusEvent<Element>) => void;
  /** Ref to the slider's wrapper. */
  ref?: React.Ref<HTMLDivElement>;
}

const DEFAULT_THUMB_LABELS = ["Minimum", "Maximum"] as const;

/**
 * A slider on React Aria's Slider: one thumb for a value, two for a range,
 * on a track between `minValue` and `maxValue`. Arrow keys move a thumb by
 * `step`, Page Up and Page Down by a tenth of the scale, Home and End to the
 * ends; each thumb is a native range input underneath, so screen readers
 * announce it as a slider with its formatted value.
 */
export function Slider<T extends SliderValue = number>({
  label,
  helperText,
  error,
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  minValue = 0,
  maxValue = 100,
  step = 1,
  formatOptions,
  locale,
  showValue = true,
  thumbLabels = DEFAULT_THUMB_LABELS,
  orientation = "horizontal",
  disabled,
  name,
  form,
  id,
  fullWidth = true,
  className,
  style,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  onBlur,
  ref,
}: SliderProps<T>) {
  const register = usePresentation();
  const themeVars = useThemeCssVars();
  const messageId = React.useId();
  const message = error || helperText;
  const isRange = Array.isArray(value ?? defaultValue);
  const toAria = (v: T | undefined) => (v === undefined ? undefined : Array.isArray(v) ? [...v] : (v as number));
  const fromAria = (v: number | number[]) => (Array.isArray(v) ? ([v[0], v[1]] as const) : v) as T;
  const thumbDescribedBy = clsx(message && messageId, describedBy) || undefined;

  const slider = (
    <AriaSlider
      ref={ref}
      className={clsx(styles.root, !fullWidth && styles.fit, className)}
      style={{ ...themeVars.style, ...style }}
      id={id}
      value={toAria(value)}
      defaultValue={toAria(defaultValue) ?? (isRange ? [minValue, maxValue] : minValue)}
      onChange={onChange ? (v) => onChange(fromAria(v)) : undefined}
      onChangeEnd={onChangeEnd ? (v) => onChangeEnd(fromAria(v)) : undefined}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      formatOptions={formatOptions}
      orientation={orientation}
      isDisabled={disabled}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      data-register={register}
      data-invalid={error ? true : undefined}
    >
      {label || showValue ? (
        <div className={styles.labelRow}>
          {label ? <Label className={styles.label}>{label}</Label> : <span />}
          {showValue ? <SliderOutput className={styles.output} /> : null}
        </div>
      ) : null}
      <SliderTrack className={styles.track}>
        {({ state }) => {
          const ends = state.values.length > 1 ? [state.getThumbPercent(0), state.getThumbPercent(1)] : [0, state.getThumbPercent(0)];
          return (
            <>
              <div
                className={styles.fill}
                style={{ "--slider-start": `${ends[0] * 100}%`, "--slider-end": `${ends[1] * 100}%` } as React.CSSProperties}
              />
              {state.values.map((_, index) => (
                <SliderThumb
                  key={index}
                  index={index}
                  className={styles.thumb}
                  name={name}
                  form={form}
                  aria-label={state.values.length > 1 ? thumbLabels[index] : undefined}
                  aria-describedby={thumbDescribedBy}
                  isInvalid={Boolean(error)}
                  onBlur={onBlur}
                />
              ))}
            </>
          );
        }}
      </SliderTrack>
      {message ? (
        <span id={messageId} className={clsx(styles.message, error && styles.error)} aria-live={error ? "polite" : undefined}>
          {message}
        </span>
      ) : null}
    </AriaSlider>
  );

  // Slider formats with the context locale, so a `locale` prop provides one.
  return locale ? <I18nProvider locale={locale}>{slider}</I18nProvider> : slider;
}
