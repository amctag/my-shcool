import assert from "node:assert/strict";
import test from "node:test";
import {
  APPRECIATION_EXAMPLE,
  appreciationBadgeState,
  appreciationForAverage,
  appreciationIssues,
  appreciationLevelIndexForAverage,
  buildAppreciationDistribution,
  exampleForScale,
  formatScale,
  formatThreshold,
  hasAtMostTwoDecimals,
  roundThreshold,
  sortLevels,
  upperBound,
  validateAppreciation,
} from "./appreciation.ts";

const example = [
  { min: 0, label: "ضعيف جدا" },
  { min: 10, label: "ضعيف" },
  { min: 11, label: "حسن" },
  { min: 14, label: "جيد" },
  { min: 16, label: "جيد جدا" },
  { min: 18, label: "ممتاز" },
];

test("accepts the reviewed 20-point example", () => {
  assert.equal(validateAppreciation(example, 20, true), null);
  assert.equal(validateAppreciation([], 20, false), null);
});

test("computes the inclusive upper bound from the next threshold", () => {
  assert.equal(upperBound(example, 0, 20), 9.99);
  assert.equal(upperBound(example, 1, 20), 10.99);
  assert.equal(upperBound(example, 5, 20), 20);
  // Two-decimal thresholds never lose their own row to a floating point step.
  const decimal = [
    { min: 0, label: "أ" },
    { min: 0.01, label: "ب" },
  ];
  assert.equal(upperBound(decimal, 0, 20), 0);
  assert.equal(upperBound(decimal, 1, 20), 20);
});

test("selects the highest minimum at or below the average, including zero", () => {
  assert.equal(appreciationForAverage(example, 0), "ضعيف جدا");
  assert.equal(appreciationForAverage(example, 9.999), "ضعيف جدا");
  assert.equal(appreciationForAverage(example, 10), "ضعيف");
  assert.equal(appreciationForAverage(example, 10.99), "ضعيف");
  assert.equal(appreciationForAverage(example, 11), "حسن");
  assert.equal(appreciationForAverage(example, 14), "جيد");
  assert.equal(appreciationForAverage(example, 20), "ممتاز");
  assert.equal(appreciationForAverage(example, Number.NaN), null);
  assert.equal(appreciationLevelIndexForAverage(example, 15.2), 3);
  assert.equal(appreciationLevelIndexForAverage(example, 0), 0);
});

test("builds distribution segments that cover the whole scale exactly once", () => {
  const segments = buildAppreciationDistribution(example, 20);
  assert.equal(segments.length, 6);
  assert.equal(segments[0].startPercent, 0);
  assert.equal(segments[0].widthPercent, 50);
  assert.equal(segments[5].startPercent, 90);
  assert.equal(segments[5].widthPercent, 10);
  assert.equal(segments[5].to, 20);
  assert.equal(
    Math.round(segments.reduce((sum, segment) => sum + segment.widthPercent, 0)),
    100,
  );
  assert.equal(segments[3].from, 14);
  assert.equal(segments[3].to, 15.99);
  assert.deepEqual(buildAppreciationDistribution(example, 0), []);
});

test("reports row-level issues for every invalid field", () => {
  const issues = appreciationIssues(
    [
      { min: 0.01, label: "" },
      { min: 21, label: "بعيد" },
      { min: 21, label: "مكرر" },
      { min: 10.123, label: "كسور" },
      { min: 0.02, label: "سطر\nثان" },
    ],
    20,
    true,
  );
  const messages = issues.map((issue) => issue.message);
  assert.ok(messages.includes("The first threshold must start at 0."));
  assert.ok(messages.includes("Add a label."));
  assert.ok(messages.includes("Use a value from 0 to 20."));
  assert.ok(messages.includes("This threshold is used more than once."));
  assert.ok(messages.includes("Use at most two decimal places."));
  assert.ok(messages.includes("Line breaks are not allowed."));
});

test("enforces the first zero, uniqueness, labels and scale before saving", () => {
  assert.equal(
    validateAppreciation([{ min: 0.01, label: "بداية" }], 20, true),
    "The first threshold must start at 0.",
  );
  assert.equal(
    validateAppreciation(
      [
        { min: 0, label: "أ" },
        { min: 10, label: "ب" },
        { min: 10, label: "ج" },
      ],
      20,
      true,
    ),
    "This threshold is used more than once.",
  );
  assert.equal(
    validateAppreciation([{ min: 0, label: "" }], 20, true),
    "Add a label.",
  );
  assert.equal(
    validateAppreciation([{ min: 0, label: "أ" }, { min: 21, label: "ب" }], 20, true),
    "Use a value from 0 to 20.",
  );
  assert.equal(
    validateAppreciation([{ min: 0, label: "أ" }, { min: 10.123, label: "ب" }], 20, true),
    "Use at most two decimal places.",
  );
  assert.equal(
    validateAppreciation([], 20, true),
    "Add at least one appreciation level before enabling custom appreciation.",
  );
  assert.equal(validateAppreciation(example, 0, true), "This Grade Form has no valid average scale, so appreciation cannot be configured.");
});

test("disabled configurations keep their levels without requiring a zero start", () => {
  const levels = [{ min: 2, label: "بداية مؤقتة" }];
  assert.equal(validateAppreciation(levels, 20, false), null);
  assert.equal(validateAppreciation([], 20, false), null);
});

test("offers the example only on the 20-point scale and copies the rows", () => {
  assert.equal(exampleForScale(10), null);
  const loaded = exampleForScale(20);
  assert.deepEqual(loaded, APPRECIATION_EXAMPLE);
  assert.notEqual(loaded, APPRECIATION_EXAMPLE);
  loaded[0].label = "تغيير";
  assert.equal(APPRECIATION_EXAMPLE[0].label, "ضعيف جدا");
});

test("describes the list badge state", () => {
  assert.equal(appreciationBadgeState(null), "unconfigured");
  assert.equal(appreciationBadgeState(undefined), "unconfigured");
  assert.equal(
    appreciationBadgeState({ enabled: false, levelCount: 6, valid: true }),
    "disabled",
  );
  assert.equal(
    appreciationBadgeState({ enabled: true, levelCount: 6, valid: true }),
    "configured",
  );
  assert.equal(
    appreciationBadgeState({ enabled: true, levelCount: 6, valid: false }),
    "review",
  );
});

test("formats thresholds and scales for display", () => {
  assert.equal(roundThreshold(10.005), 10.01);
  assert.equal(roundThreshold(10.004), 10);
  assert.equal(hasAtMostTwoDecimals(10.12), true);
  assert.equal(hasAtMostTwoDecimals(10.123), false);
  assert.equal(formatThreshold(10), "10.00");
  assert.equal(formatThreshold(Number.NaN), "—");
  assert.equal(formatScale(20), "20");
  assert.equal(formatScale(20.5), "20.50");
  assert.deepEqual(
    sortLevels([
      { min: 14, label: "جيد" },
      { min: 0, label: "صفر" },
    ]).map((level) => level.min),
    [0, 14],
  );
});
