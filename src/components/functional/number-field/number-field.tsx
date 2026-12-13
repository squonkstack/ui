"use client";

import { clsx } from "clsx";
import React from "react";
import { Button, Group, I18nProvider, Input, Label, NumberField as AriaNumberField, Text } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { AddIcon, RemoveIcon } from "../../functional-primitive/icon/icon";
import { usePresentation } from "../../style/presentation/presentation";
import styles from "./number-field.module.css";
import { Motion } from "../../animation/motion/motion";

export interface NumberFieldProps {
  /** Label rendered above the input, associated with it. */
  label?: string;
  /** Helper text below the input. Replaced by `error` text when an error is set. */
  helperText?: string;
  /** Error message. When set, the field takes the error styling and `aria-invalid`. */
  error?: string;
  /**
   * The number, or `null` when the field is empty. Makes the field
   * controlled. `NaN` is read as empty.
   */
  value?: number | null;
  /** The starting number when uncontrolled, or `null` for empty. */
  defaultValue?: number | null;
  /**
   * Called when the number is committed: on blur, Enter, a stepper press or
   * an arrow-key step, not on every keystroke. Receives `null` when the field
   * is emptied.
   */
  onChange?: (value: number | null) => void;
  /** Called when the input loses focus, after the number is committed. */
  onBlur?: (event: React.FocusEvent<Element>) => void;
  /** Called when the input gains focus. */
  onFocus?: (event: React.FocusEvent<Element>) => void;
  /** Smallest number allowed; lower numbers are raised to it on commit, and the decrement button stops there. */
  minValue?: number;
  /** Largest number allowed; higher numbers are lowered to it on commit, and the increment button stops there. */
  maxValue?: number;
  /**
   * The amount the steppers and arrow keys add or take away. Defaults to `1`.
   * When set, typed numbers also snap to it on commit, so `step={0.5}` rounds
   * to the nearest half. With `formatOptions={{ style: "percent" }}` a step
   * of `0.01` is one percent.
   */
  step?: number;
  /**
   * How the number is shown and read, as `Intl.NumberFormat` options:
   * `{ style: "percent" }`, `{ style: "unit", unit: "kilogram" }`,
   * `{ maximumFractionDigits: 0 }` or `{ signDisplay: "always" }`. For money,
   * use `CurrencyField`, which rounds to the currency's places.
   */
  formatOptions?: Intl.NumberFormatOptions;
  /** BCP 47 locale for separators, grouping and units, such as `"en-NZ"`. Defaults to React Aria's locale (`I18nProvider`, else the browser's). */
  locale?: string;
  /** Hide the increment and decrement buttons. Arrow keys still step. Use it for numbers people type rather than nudge, such as a year or a reference. */
  hideStepper?: boolean;
  /** Placeholder shown while empty. A label is still required. */
  placeholder?: string;
  /** Mark the field required: `aria-required` and the native `required` attribute. */
  required?: boolean;
  /** Disable the field. A disabled field isn't submitted. */
  disabled?: boolean;
  /** Show the number without allowing changes. */
  readOnly?: boolean;
  /** Submit the number with a form under this name, as a plain decimal (`"1234.5"`, a percent as its fraction `"0.15"`), or `""` when empty. */
  name?: string;
  /** The id of the `<form>` to submit with, when the field is outside it. */
  form?: string;
  /** The input's id. */
  id?: string;
  /** Focus the input on mount. */
  autoFocus?: boolean;
  /** Stretch to the parent's width. Defaults to `true`. */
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
  /** Key handler on the input. */
  onKeyDown?: (event: React.KeyboardEvent) => void;
  /** Ref to the visible input. */
  ref?: React.Ref<HTMLInputElement>;
}

const empty = (value: number | null | undefined): value is null | undefined =>
  value === null || value === undefined || Number.isNaN(value);

/**
 * A number input on React Aria's NumberField (the WAI-ARIA spinbutton
 * pattern): it formats and parses with `Intl.NumberFormat`, so separators,
 * percentages and units follow the locale; arrow keys, Page Up/Down and
 * Home/End step it; and the increment and decrement buttons sit inside the
 * field. Wheel scrolling never changes the number.
 */
export function NumberField({
  label,
  helperText,
  error,
  value,
  defaultValue = null,
  onChange,
  onBlur,
  onFocus,
  minValue,
  maxValue,
  step,
  formatOptions,
  locale,
  hideStepper = false,
  placeholder,
  required,
  disabled,
  readOnly,
  name,
  form,
  id,
  autoFocus,
  fullWidth = true,
  className,
  style,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  onKeyDown,
  ref,
}: NumberFieldProps) {
  const register = usePresentation();
  const themeVars = useThemeCssVars();
  const message = error || helperText;

  const [uncontrolled, setUncontrolled] = React.useState<number | null>(empty(defaultValue) ? null : defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? (empty(value) ? null : value) : uncontrolled;

  const commit = (next: number | null) => {
    if (!controlled) setUncontrolled(next);
    if (!Object.is(next, current)) onChange?.(next);
  };

  const field = (
    <AriaNumberField
      className={clsx(styles.root, !fullWidth && styles.fit, className)}
      style={{ ...themeVars.style, ...style }}
      id={id}
      formatOptions={formatOptions}
      value={current ?? NaN}
      onChange={(next) => commit(Number.isNaN(next) ? null : next)}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      minValue={minValue}
      maxValue={maxValue}
      step={step}
      isWheelDisabled
      isInvalid={Boolean(error)}
      isRequired={required}
      isDisabled={disabled}
      isReadOnly={readOnly}
      autoFocus={autoFocus}
      validationBehavior="aria"
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    >
      {label ? <Label className={styles.label}>{label}</Label> : null}
      <Motion.Feedback field>
        <Group className={styles.group} data-register={register}>
          <Input ref={ref} className={styles.input} placeholder={placeholder} required={required} />
          {hideStepper || readOnly ? null : (
            <span className={styles.stepper}>
              <Button slot="decrement" className={styles.step}>
                <RemoveIcon size="control" />
              </Button>
              <Button slot="increment" className={styles.step}>
                <AddIcon size="control" />
              </Button>
            </span>
          )}
        </Group>
      </Motion.Feedback>
      {name ? (
        <input type="hidden" name={name} form={form} disabled={disabled} value={current === null ? "" : String(current)} />
      ) : null}
      {message ? (
        <Text
          slot={error ? "errorMessage" : "description"}
          className={styles.message}
          aria-live={error ? "polite" : undefined}
        >
          {message}
        </Text>
      ) : null}
    </AriaNumberField>
  );

  // NumberField reads its locale from context, so a `locale` prop provides one.
  return locale ? <I18nProvider locale={locale}>{field}</I18nProvider> : field;
}
