import React from "react";
import { Slider, type SliderProps, type SliderValue } from "./slider";

/** A Slider that prints the last values it reported, for component tests. */
export function SliderHarness<T extends SliderValue = number>(props: Omit<SliderProps<T>, "onChange" | "onChangeEnd">) {
  const [changed, setChanged] = React.useState<T | undefined>(undefined);
  const [ended, setEnded] = React.useState<T | undefined>(undefined);
  const show = (v: T | undefined) => (v === undefined ? "" : Array.isArray(v) ? v.join(",") : String(v));
  return (
    <div style={{ width: 300, padding: 16 }}>
      <Slider label="Volume" {...props} onChange={setChanged} onChangeEnd={setEnded} />
      <output data-testid="value">{show(changed)}</output>
      <output data-testid="end">{show(ended)}</output>
    </div>
  );
}
