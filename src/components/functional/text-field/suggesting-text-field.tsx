"use client";

import { clsx } from "clsx";
import React from "react";
import { Button, ComboBox, ComboBoxStateContext, Input, Label, Popover, Text, useFilter } from "react-aria-components";
import { useThemeCssVars } from "../../../theme/use-theme-css-vars";
import { usePresentation } from "../../style/presentation/presentation";
import { ChevronDownIcon } from "../../functional-primitive/icon/icon";
import { Motion } from "../../animation/motion/motion";
// The list and the box with a button in it are the searchable Select's.
import { SelectOptions } from "../select/select-options";
import styles from "../select/searchable-select.module.css";
import own from "./text-field.module.css";

import type { TextFieldProps, TextFieldSuggestion } from "./text-field";

// Internal: TextField's `suggestions` mode. TextField owns the public props.

/** Writes text into the input as typing would, so the native `onChange` fires for a picked suggestion too. */
function type(input: HTMLInputElement | null, text: string) {
  if (!input) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * The input: a click opens the whole list. Typing filters it but highlights
 * nothing, so Enter keeps what was typed. `pickedRef` is set while a pick is
 * written in, which the ComboBox would otherwise take for typing and reopen on.
 */
function OpeningInput({ pickedRef, ...props }: React.ComponentProps<typeof Input> & { pickedRef: React.RefObject<boolean> }) {
  const state = React.useContext(ComboBoxStateContext);
  React.useLayoutEffect(() => {
    if (!pickedRef.current || !state?.isOpen) return;
    pickedRef.current = false;
    state.close();
  });
  const latest = React.useRef(state);
  React.useLayoutEffect(() => {
    latest.current = state;
  });
  return (
    <Input
      {...props}
      onKeyDown={(event) => {
        // An arrow opens the closed list on its first (or last) row. A frame
        // later: with typed text standing, the ComboBox clears that highlight.
        if (!state?.isOpen && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
          const last = event.key === "ArrowUp";
          requestAnimationFrame(() => {
            const current = latest.current;
            if (!current?.isOpen || current.selectionManager.focusedKey != null) return;
            const { collection, selectionManager } = current;
            let key = last ? collection.getLastKey() : collection.getFirstKey();
            while (key != null && (collection.getItem(key)?.type !== "item" || selectionManager.isDisabled(key))) key = last ? collection.getKeyBefore(key) : collection.getKeyAfter(key);
            if (key != null) selectionManager.setFocusedKey(key);
          });
        }
        props.onKeyDown?.(event);
      }}
      onClick={(event) => {
        if (!state?.isOpen) state?.open(null, "manual");
        props.onClick?.(event);
      }}
    />
  );
}

/**
 * A free-text input with a list of suggestions, built on React Aria's ComboBox
 * with custom values allowed: the text is the value, whether typed or picked.
 * Picking a suggestion writes its value into the input and fires the native
 * `onChange`, as typing does.
 */
export function SuggestingTextField({
  suggestions,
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
  name,
  form,
  className,
  style,
  "aria-describedby": describedBy,
  "aria-labelledby": labelledBy,
  "aria-label": ariaLabel,
  ...inputProps
}: TextFieldProps & { suggestions: ReadonlyArray<string | TextFieldSuggestion> }) {
  const register = usePresentation();
  const themeVars = useThemeCssVars();
  const portalVars = useThemeCssVars({ portal: true });
  const message = error ?? helperText;
  const { contains } = useFilter({ sensitivity: "base" });
  const input = React.useRef<HTMLInputElement | null>(null);
  const pickedRef = React.useRef(false);
  const setRefs = React.useCallback(
    (node: HTMLInputElement | null) => {
      input.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as React.RefObject<HTMLInputElement | null>).current = node;
    },
    [ref]
  );
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue === undefined ? "" : String(defaultValue));
  const text = value === undefined ? uncontrolled : String(value);

  const options = React.useMemo(() => {
    const seen = new Set<string>();
    return suggestions
      .map((s) => (typeof s === "string" ? { value: s } : s))
      .filter((s) => !seen.has(s.value) && Boolean(seen.add(s.value)))
      .map((s) => ({ value: s.value, label: s.label ?? s.value, description: s.description ?? (s.label && s.label !== s.value ? s.value : undefined) }));
  }, [suggestions]);
  // React Aria filters on each row's label; match the value and description too.
  const matches = React.useCallback(
    (rowText: string, query: string) =>
      options.some((o) => o.label === rowText && [o.label, o.value, o.description].some((t) => t !== undefined && contains(t, query))),
    [options, contains]
  );

  return (
    <ComboBox
      className={clsx(styles.root, own.suggesting, !fullWidth && styles.fit, className)}
      style={{ ...themeVars.style, ...style }}
      id={id}
      allowsCustomValue
      inputValue={text}
      onInputChange={setUncontrolled}
      // Nothing stays chosen: the text is the value. A pick is written in as typing.
      selectedKey={null}
      onSelectionChange={(key) => {
        if (key == null) return;
        pickedRef.current = true;
        type(input.current, String(key));
        // Any reopening comes from the renders this pick causes, within a frame.
        requestAnimationFrame(() => {
          pickedRef.current = false;
        });
      }}
      defaultFilter={matches}
      isDisabled={disabled}
      isRequired={required}
      isReadOnly={readOnly}
      isInvalid={Boolean(error)}
      validationBehavior="aria"
      name={name}
      form={form}
      formValue="text"
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    >
      {label ? <Label className={styles.label}>{label}</Label> : null}
      <div className={styles.control}>
        <Motion.Feedback field>
          <OpeningInput pickedRef={pickedRef} ref={setRefs} className={styles.input} data-register={register} required={required} {...inputProps} />
        </Motion.Feedback>
        {options.length > 0 ? (
          <span className={styles.actions}>
            <Button className={styles.action} aria-label="Show suggestions">
              <ChevronDownIcon size="control" />
            </Button>
          </span>
        ) : null}
      </div>
      {message ? (
        <Text slot={error ? "errorMessage" : "description"} className={styles.message} aria-live={error ? "polite" : undefined}>
          {message}
        </Text>
      ) : null}
      <Motion.Pop>
        <Popover className={styles.content} style={portalVars.style} placement="bottom start" offset={4} maxHeight={320}>
          {portalVars.provide(<SelectOptions options={options} styles={styles} />)}
        </Popover>
      </Motion.Pop>
    </ComboBox>
  );
}
