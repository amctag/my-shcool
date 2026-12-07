/**
 * Client-side helpers for Grade Form appreciation.
 *
 * These mirror the backend rules so the drawer can explain a problem before a
 * request is sent. They are presentation helpers only: the backend remains
 * the single source of truth for every appreciation shown on a grade card.
 */
import type { AppreciationLevel, AppreciationSummary } from "@/features/school/types";

export const APPRECIATION_PRECISION = 2;
export const APPRECIATION_MAX_LABEL_LENGTH = 100;

export type AppreciationIssue = {
  /** Index in the sorted list that the table displays. */
  index: number;
  field: "min" | "label";
  message: string;
};

export type AppreciationDistributionSegment = {
  level: AppreciationLevel;
  index: number;
  /** Inclusive lower threshold. */
  from: number;
  /** Inclusive upper threshold at two decimal places. */
  to: number;
  startPercent: number;
  widthPercent: number;
};

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;

export function roundThreshold(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

export function formatThreshold(value: number): string {
  return Number.isFinite(value) ? roundThreshold(value).toFixed(2) : "—";
}

export function formatScale(scale: number): string {
  return Number.isInteger(scale) ? String(scale) : formatThreshold(scale);
}

export function sortLevels(levels: AppreciationLevel[]): AppreciationLevel[] {
  return [...levels].sort((a, b) => a.min - b.min);
}

/**
 * Every row-level problem, in display (sorted) order. Used for inline field
 * feedback; `validateAppreciation` returns the first message for the save bar.
 */
export function appreciationIssues(
  levels: AppreciationLevel[],
  scale: number,
  enabled: boolean,
): AppreciationIssue[] {
  const sorted = sortLevels(levels);
  const issues: AppreciationIssue[] = [];
  const seen = new Map<number, number>();
  for (const level of sorted) {
    const key = roundThreshold(Number(level.min));
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }

  sorted.forEach((level, index) => {
    const min = Number(level.min);
    const label = String(level.label ?? "").trim();
    if (!Number.isFinite(min)) {
      issues.push({ index, field: "min", message: "Enter a number." });
    } else if (min < 0 || min > scale) {
      issues.push({
        index,
        field: "min",
        message: `Use a value from 0 to ${formatScale(scale)}.`,
      });
    } else if (!hasAtMostTwoDecimals(min)) {
      issues.push({
        index,
        field: "min",
        message: "Use at most two decimal places.",
      });
    }
    if (!label) {
      issues.push({ index, field: "label", message: "Add a label." });
    } else if (label.length > APPRECIATION_MAX_LABEL_LENGTH) {
      issues.push({
        index,
        field: "label",
        message: `Use at most ${APPRECIATION_MAX_LABEL_LENGTH} characters.`,
      });
    } else if (CONTROL_CHARACTERS.test(label)) {
      issues.push({
        index,
        field: "label",
        message: "Line breaks are not allowed.",
      });
    }
    if ((seen.get(roundThreshold(min)) ?? 0) > 1) {
      issues.push({
        index,
        field: "min",
        message: "This threshold is used more than once.",
      });
    }
  });

  if (enabled && sorted.length > 0 && roundThreshold(sorted[0].min) !== 0) {
    issues.push({
      index: 0,
      field: "min",
      message: "The first threshold must start at 0.",
    });
  }
  return issues;
}

/** First validation message, or null when the configuration can be saved. */
export function validateAppreciation(
  levels: AppreciationLevel[],
  scale: number,
  enabled: boolean,
): string | null {
  if (!Number.isFinite(scale) || scale <= 0) {
    return "This Grade Form has no valid average scale, so appreciation cannot be configured.";
  }
  const sorted = sortLevels(levels);
  if (enabled && sorted.length === 0) {
    return "Add at least one appreciation level before enabling custom appreciation.";
  }
  if (enabled && sorted.length > 0 && roundThreshold(sorted[0].min) !== 0) {
    return "The first threshold must start at 0.";
  }
  const [first] = appreciationIssues(sorted, scale, enabled);
  return first ? first.message : null;
}

/**
 * Highest minimum threshold that is less than or equal to the average.
 * Levels must be sorted ascending.
 */
export function appreciationForAverage(
  levels: AppreciationLevel[],
  average: number,
): string | null {
  if (!Number.isFinite(average)) {
    return null;
  }
  let match: string | null = null;
  for (const level of sortLevels(levels)) {
    if (level.min > average) {
      break;
    }
    match = level.label;
  }
  return match;
}

export function appreciationLevelIndexForAverage(
  levels: AppreciationLevel[],
  average: number,
): number | null {
  const sorted = sortLevels(levels);
  let match: number | null = null;
  sorted.forEach((level, index) => {
    if (level.min <= average) {
      match = index;
    }
  });
  return match;
}

/**
 * Inclusive upper threshold shown in the table and used for the preview:
 * the next minimum minus one hundredth, or the Grade Form scale maximum for
 * the last level. Calculation stays threshold-based (upper bound exclusive),
 * so 10.00 always belongs to the level whose minimum is 10.00.
 */
export function upperBound(
  levels: AppreciationLevel[],
  index: number,
  scale: number,
): number {
  const sorted = sortLevels(levels);
  const level = sorted[index];
  if (!level) {
    return scale;
  }
  const next = sorted[index + 1]?.min;
  return next == null
    ? scale
    : Math.max(level.min, roundThreshold(next - 0.01));
}

/** Proportional segments for the distribution bar. */
export function buildAppreciationDistribution(
  levels: AppreciationLevel[],
  scale: number,
): AppreciationDistributionSegment[] {
  const sorted = sortLevels(levels);
  if (!Number.isFinite(scale) || scale <= 0) {
    return [];
  }
  return sorted.map((level, index) => {
    const next = sorted[index + 1]?.min;
    const span = Math.max(0, (next ?? scale) - level.min);
    const start = Math.max(0, Math.min(scale, level.min));
    return {
      level,
      index,
      from: level.min,
      to: upperBound(sorted, index, scale),
      startPercent: (start / scale) * 100,
      widthPercent: (span / scale) * 100,
    };
  });
}

/** Director's example, exactly as reviewed for a 20-point scale. */
export const APPRECIATION_EXAMPLE: AppreciationLevel[] = [
  { min: 0, label: "ضعيف جدا" },
  { min: 10, label: "ضعيف" },
  { min: 11, label: "حسن" },
  { min: 14, label: "جيد" },
  { min: 16, label: "جيد جدا" },
  { min: 18, label: "ممتاز" },
];

/** The example is only offered for a 20-point scale. */
export function exampleForScale(scale: number): AppreciationLevel[] | null {
  return scale === 20 ? APPRECIATION_EXAMPLE.map((level) => ({ ...level })) : null;
}

/** Clearly fictional sample labels used by the Grade Card Settings preview. */
export const PREVIEW_APPRECIATION_LEVELS: Record<"rtl" | "ltr", AppreciationLevel[]> = {
  rtl: APPRECIATION_EXAMPLE,
  ltr: [
    { min: 0, label: "Very weak" },
    { min: 10, label: "Weak" },
    { min: 11, label: "Fair" },
    { min: 14, label: "Good" },
    { min: 16, label: "Very good" },
    { min: 18, label: "Excellent" },
  ],
};

export type AppreciationBadgeState = "unconfigured" | "configured" | "disabled" | "review";

export function appreciationBadgeState(
  summary: AppreciationSummary | null | undefined,
): AppreciationBadgeState {
  if (!summary) {
    return "unconfigured";
  }
  if (!summary.enabled) {
    return "disabled";
  }
  return summary.valid ? "configured" : "review";
}
