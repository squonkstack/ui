import { describe, expect, it } from "vitest";
import { fromCalendarDate, fromCalendarRange, toCalendarDate, toCalendarRange } from "./date-values";

describe("toCalendarDate", () => {
  it("reads an ISO date", () => {
    const date = toCalendarDate("2026-12-13");
    expect(date?.year).toBe(2026);
    expect(date?.month).toBe(12);
    expect(date?.day).toBe(13);
  });

  it("keeps undefined for uncontrolled, and reads empty or invalid as null", () => {
    expect(toCalendarDate(undefined)).toBeUndefined();
    expect(toCalendarDate(null)).toBeNull();
    expect(toCalendarDate("")).toBeNull();
    expect(toCalendarDate("13/12/2026")).toBeNull();
    expect(toCalendarDate("2026-02-30")).toBeNull();
  });

  it("keeps only the date of a timestamp", () => {
    expect(toCalendarDate("2026-12-13T23:30:00Z")?.toString()).toBe("2026-12-13");
  });
});

describe("fromCalendarDate", () => {
  it("round-trips", () => {
    expect(fromCalendarDate(toCalendarDate("2026-01-05"))).toBe("2026-01-05");
    expect(fromCalendarDate(null)).toBeNull();
  });
});

describe("ranges", () => {
  it("round-trips a range, and a range missing an end is null", () => {
    expect(fromCalendarRange(toCalendarRange({ start: "2026-12-01", end: "2026-12-24" }))).toEqual({ start: "2026-12-01", end: "2026-12-24" });
    expect(toCalendarRange({ start: "2026-12-01", end: "" })).toBeNull();
    expect(toCalendarRange(null)).toBeNull();
    expect(toCalendarRange(undefined)).toBeUndefined();
    expect(fromCalendarRange(null)).toBeNull();
  });
});
