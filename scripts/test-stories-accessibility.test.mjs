import assert from "node:assert/strict";
import test from "node:test";
import {
  applyExceptions,
  exceptionCovers,
  validateExceptions,
} from "./test-stories-accessibility.mjs";

const violation = (rule, story, mode = "light") => ({ rule, story, mode });

test("an exception covers its rule on its story, in either mode unless it names one", () => {
  const exception = {
    rule: "color-contrast",
    story: "functional-tag--disabled",
    reason: "x",
  };
  assert.equal(
    exceptionCovers(
      exception,
      violation("color-contrast", "functional-tag--disabled", "dark")
    ),
    true
  );
  assert.equal(
    exceptionCovers(
      exception,
      violation("target-size", "functional-tag--disabled")
    ),
    false
  );
  assert.equal(
    exceptionCovers(
      exception,
      violation("color-contrast", "functional-tag--disabled-large")
    ),
    false
  );
  assert.equal(
    exceptionCovers(
      { ...exception, mode: "dark" },
      violation("color-contrast", "functional-tag--disabled", "light")
    ),
    false
  );
});

test("a star in the story stands for any run of characters and nothing else is a pattern", () => {
  const exception = { rule: "r", story: "examples-*", reason: "x" };
  assert.equal(
    exceptionCovers(
      exception,
      violation("r", "examples-account-settings--overview")
    ),
    true
  );
  assert.equal(
    exceptionCovers(exception, violation("r", "functional-examples-x")),
    false
  );
  assert.equal(
    exceptionCovers(
      { rule: "r", story: "a.b--*", reason: "x" },
      violation("r", "axb--c")
    ),
    false
  );
});

test("sorts violations into accepted and unaccepted and reports exceptions nothing used", () => {
  const exceptions = [
    { rule: "a", story: "one--*", reason: "x" },
    { rule: "b", story: "two--default", reason: "x" },
  ];
  const result = applyExceptions(
    [violation("a", "one--default"), violation("a", "three--default")],
    exceptions
  );
  assert.deepEqual(
    result.accepted.map((v) => v.story),
    ["one--default"]
  );
  assert.deepEqual(
    result.unaccepted.map((v) => v.story),
    ["three--default"]
  );
  assert.deepEqual(result.stale, [exceptions[1]]);
});

test("an exception must name a rule, a story and a reason", () => {
  assert.deepEqual(
    validateExceptions([{ rule: "a", story: "b", reason: "c" }]),
    []
  );
  assert.equal(validateExceptions([{ rule: "a", story: "b" }]).length, 1);
  assert.equal(
    validateExceptions([{ rule: "a", story: "b", reason: "c", mode: "sepia" }])
      .length,
    1
  );
  assert.equal(validateExceptions({}).length, 1);
});
