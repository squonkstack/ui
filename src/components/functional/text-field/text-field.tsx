"use client";

import { clsx } from "clsx";
import React from "react";
import { Input, Label, Text, TextField as AriaTextField } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { usePresentation } from "../../style/presentation/presentation";
import styles from "./text-field.module.css";
import { Motion } from "../../animation/motion/motion";
import { SuggestingTextField } from "./suggesting-text-field";

/** A suggestion offered under a TextField. */
export interface TextFieldSuggestion {
  /** What picking it writes into the field. Must be unique among the suggestions. */
  value: string;
  /** Shown in the list instead of `value`, which is then shown under it. Typing matches either. */
  label?: string;
  /** A second line in the list. Typing matches it too. */
  description?: string;
}

export interface TextFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Label rendered above the input, associated with it by `for`/`id`. */
  label?: string;
  /** Helper text below the input. Replaced by `error` text when an error is set. */
  helperText?: string;
  /** Error message. When set, the input takes the error styling and `aria-invalid`. */
  error?: string;
  /** Stretch to the parent's width. Defaults to `true`. */
  fullWidth?: boolean;
  /** Ref to the native input. */
  ref?: React.Ref<HTMLInputElement>;
  /**
   * Values to suggest while keeping the text free: a list opens from the
   * field (on click, on typing, or from its button) and filters as people
   * type, and anything typed still stands. Picking one writes its value in
   * and fires `onChange` as typing does. For a server's list, pass `[]` while
   * it loads rather than leaving the prop out, so the input keeps its focus
   * when the list arrives. To allow only listed values, use `Select searchable`.
   */
  suggestions?: ReadonlyArray<string | TextFieldSuggestion>;
}

/**
 * React Aria's TextField wires the label, the input and the helper or error
 * text (ids, aria-invalid, required/disabled/read-only). Native input
 * attributes and the native `onChange` event pass straight to the input;
 * `required` stays a native attribute so plain forms validate as before.
 * With `suggestions` it is React Aria's ComboBox with custom values allowed:
 * the same props and `onChange`, plus a list of values to pick from.
 */
export function TextField(props: TextFieldProps) {
  const { suggestions, ...rest } = props;
  return suggestions ? <SuggestingTextField suggestions={suggestions} {...rest} /> : <PlainTextField {...rest} />;
}

function PlainTextField({
  label,
  helperText,
  error,
  fullWidth = true,
  ref,
  id,
  required,
  disabled,
  readOnly,
  value,
  defaultValue,
  className,
  style,
  "aria-describedby": describedBy,
  "aria-labelledby": labelledBy,
  "aria-label": ariaLabel,
  ...inputProps
}: Omit<TextFieldProps, "suggestions">) {
  const register = usePresentation();
  const themeVars = useThemeCssVars();
  const message = error ?? helperText;

  return (
    <AriaTextField
      className={clsx(styles.root, !fullWidth && styles.fit, className)}
      style={{ ...themeVars.style, ...style }}
      id={id}
      value={value === undefined ? undefined : String(value)}
      defaultValue={defaultValue === undefined ? undefined : String(defaultValue)}
      isInvalid={Boolean(error)}
      isRequired={required}
      isDisabled={disabled}
      isReadOnly={readOnly}
      validationBehavior="aria"
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    >
      {label ? <Label className={styles.label}>{label}</Label> : null}
      <Motion.Feedback field>
        <Input ref={ref} className={styles.input} data-register={register} required={required} {...inputProps} />
      </Motion.Feedback>
      {message ? (
        <Text
          slot={error ? "errorMessage" : "description"}
          className={styles.message}
          aria-live={error ? "polite" : undefined}
        >
          {message}
        </Text>
      ) : null}
    </AriaTextField>
  );
}
