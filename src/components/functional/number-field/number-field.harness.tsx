import React from "react";
import { NumberField, type NumberFieldProps } from "./number-field";

/** An uncontrolled NumberField that prints the last value it reported, for component tests. */
export function NumberFieldHarness(props: Omit<NumberFieldProps, "label" | "onChange">) {
  const [reported, setReported] = React.useState<number | null | undefined>(undefined);
  return (
    <div>
      <NumberField label="Quantity" {...props} onChange={setReported} />
      <output data-testid="value">{reported === undefined ? "" : String(reported)}</output>
    </div>
  );
}
