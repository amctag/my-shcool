/**
 * Pure presentation helpers for grade cards.
 *
 * The helpers only arrange backend-provided values for display. They never
 * calculate marks, coefficients, or averages: every number comes from the API
 * response (course marksSum, grade-type marksSum, coefficientsTotal). The
 * module imports only types so it can be tested with Node's strip-types runner.
 */

export type GradeCardCourseLike = {
  classCourseId: number;
  courseId: number;
  courseTitle: string;
  parentClassCourseId: number | null;
  coefficient: number;
  marksSum: number | null;
  scaledAverage?: number | null;
  displayAverage?: string | null;
  /** Backend flag: partially entered/unpublished components; totals withheld. */
  componentsIncomplete?: boolean;
  /** Backend flag: component coefficients do not yet cover the parent. */
  componentAllocationIncomplete?: boolean;
};

export type GradeCardGradeTypeLike = {
  passed?: boolean | null;
  detailId: number;
  gradeTypeId: number;
  gradeTypeTitle: string;
  marksSum?: number | null;
  scaledAverage?: number | null;
  displayAverage?: string | null;
};

export type GradeCardCourseRow = {
  course: GradeCardCourseLike;
  /** 0 = top-level course, 1 = component course. */
  depth: 0 | 1;
  /** True when this top-level course has visible components. */
  isParent: boolean;
  parentTitle: string | null;
  parentMissing: boolean;
  /**
   * True when the course is a parent but the backend could not produce a
   * complete total (at least one component has no saved score).
   */
  incomplete: boolean;
  /** Parent whose component coefficients do not yet cover its coefficient. */
  allocationIncomplete: boolean;
};

/**
 * Orders courses so each parent's components come first and the parent
 * follows immediately as a subtotal row. Groups and standalone courses keep
 * the server's configured order (a group sits where its parent is ordered).
 * A course is never emitted twice and nothing is recalculated.
 */
export function buildGradeCardRows(
  courses: GradeCardCourseLike[],
): GradeCardCourseRow[] {
  const byId = new Map<number, GradeCardCourseLike>();
  for (const course of courses) {
    byId.set(course.classCourseId, course);
  }

  const childrenByParent = new Map<number, GradeCardCourseLike[]>();
  for (const course of courses) {
    if (course.parentClassCourseId == null) {
      continue;
    }
    const children = childrenByParent.get(course.parentClassCourseId) ?? [];
    children.push(course);
    childrenByParent.set(course.parentClassCourseId, children);
  }

  const rows: GradeCardCourseRow[] = [];
  const emitted = new Set<number>();

  const emit = (course: GradeCardCourseLike, depth: 0 | 1) => {
    if (emitted.has(course.classCourseId)) {
      return;
    }
    emitted.add(course.classCourseId);
    const isParent =
      (childrenByParent.get(course.classCourseId)?.length ?? 0) > 0;
    rows.push({
      course,
      depth,
      isParent,
      parentTitle:
        course.parentClassCourseId == null
          ? null
          : (byId.get(course.parentClassCourseId)?.courseTitle ?? null),
      parentMissing:
        course.parentClassCourseId != null &&
        !byId.has(course.parentClassCourseId),
      // Backend is authoritative; a parent with no grades at all is simply
      // empty, not incomplete. Older APIs without the flag fall back.
      incomplete:
        depth === 0 &&
        isParent &&
        (course.componentsIncomplete ?? course.marksSum == null),
      allocationIncomplete:
        depth === 0 &&
        isParent &&
        course.componentAllocationIncomplete === true,
    });
  };

  for (const course of courses) {
    if (course.parentClassCourseId != null) {
      continue;
    }
    for (const child of childrenByParent.get(course.classCourseId) ?? []) {
      emit(child, 1);
    }
    emit(course, 0);
  }

  for (const course of courses) {
    if (
      course.parentClassCourseId == null ||
      emitted.has(course.classCourseId)
    ) {
      continue;
    }
    emit(course, 1);
  }

  return rows;
}

/** Formats a backend score; missing values stay blank, never "0". */
export function formatScoreValue(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) {
    return "";
  }
  return Number(value).toFixed(2);
}

/** Formats a coefficient/max mark without trailing ".00". */
export function formatMarkValue(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/**
 * Maximum for the matrix total. Uses the backend `coefficientsTotal` when the
 * API supplies it; the fallback only sums top-level rows so components are
 * never counted twice.
 */
export function gradeCardMaxTotal(
  rows: GradeCardCourseRow[],
  coefficientsTotal: number | null | undefined,
): number {
  if (
    coefficientsTotal != null &&
    Number.isFinite(Number(coefficientsTotal)) &&
    Number(coefficientsTotal) > 0
  ) {
    return Number(coefficientsTotal);
  }
  return rows
    .filter((row) => row.depth === 0)
    .reduce((sum, row) => sum + Number(row.course.coefficient), 0);
}

/** True when any parent's component coefficients are only partly allocated. */
export function hasAllocationIncompleteParent(
  rows: GradeCardCourseRow[],
): boolean {
  return rows.some((row) => row.allocationIncomplete);
}

/** True when any parent row is missing a complete component total. */
export function hasIncompleteParent(rows: GradeCardCourseRow[]): boolean {
  return rows.some((row) => row.incomplete);
}

export type GradeCardTypeView = {
  detailId: number;
  gradeTypeId: number;
  title: string;
  marksSum: number | null;
  max: number;
  displayAverage: string | null;
  result: GradeCardResult;
};

/**
 * Pass-through view of backend grade-type totals for the matrix summary row.
 * Values are copied; nothing is added up in the browser.
 */
export function buildGradeCardTypeViews(
  gradeTypes: GradeCardGradeTypeLike[],
  coefficientsTotal: number | null | undefined,
): GradeCardTypeView[] {
  const max = Number(coefficientsTotal ?? 0);
  return gradeTypes.map((type) => ({
    detailId: type.detailId,
    gradeTypeId: type.gradeTypeId,
    title: type.gradeTypeTitle,
    marksSum: type.marksSum == null ? null : Number(type.marksSum),
    max,
    displayAverage: type.displayAverage ?? null,
    result: gradeTypeResult(type),
  }));
}

export type GradeCardRowGroup = {
  key: string;
  /** Components followed by their parent subtotal, or one standalone row. */
  rows: GradeCardCourseRow[];
  isParentGroup: boolean;
};

/**
 * Splits ordered rows into print-safe groups: each parent with its preceding
 * components, every other course on its own. Renderers place each group in its
 * own <tbody> so a group is not split across printed pages when it fits.
 */
export function buildGradeCardGroups(
  rows: GradeCardCourseRow[],
): GradeCardRowGroup[] {
  const groups: GradeCardRowGroup[] = [];
  let pending: GradeCardCourseRow[] = [];
  for (const row of rows) {
    if (row.depth === 1 && !row.parentMissing) {
      pending.push(row);
      continue;
    }
    if (row.isParent) {
      groups.push({
        key: `group-${row.course.classCourseId}`,
        rows: [...pending, row],
        isParentGroup: true,
      });
      pending = [];
      continue;
    }
    for (const orphan of pending) {
      groups.push({
        key: `row-${orphan.course.classCourseId}`,
        rows: [orphan],
        isParentGroup: false,
      });
    }
    pending = [];
    groups.push({
      key: `row-${row.course.classCourseId}`,
      rows: [row],
      isParentGroup: false,
    });
  }
  for (const orphan of pending) {
    groups.push({
      key: `row-${orphan.course.classCourseId}`,
      rows: [orphan],
      isParentGroup: false,
    });
  }
  return groups;
}

/**
 * True when a parent row shows at least one value the backend calculated from
 * its components. Directly entered parent grades are never marked as sums.
 */
export function isCalculatedSubtotal(
  row: GradeCardCourseRow,
  cells: Record<string, { calculated?: boolean } | undefined>,
  gradeTypeIds: number[],
): boolean {
  return (
    row.isParent &&
    gradeTypeIds.some(
      (gradeTypeId) =>
        cells[`${row.course.courseId}-${gradeTypeId}`]?.calculated === true,
    )
  );
}

export type GradeCardResult = "passed" | "failed" | "incomplete";

/**
 * Result for one assessment column, from the backend's comparison of the
 * student's average with the grade form minimum. A missing or withheld
 * average is "incomplete", never a pass or a fail.
 */
export function gradeTypeResult(gradeType: {
  passed?: boolean | null;
  scaledAverage?: number | null;
}): GradeCardResult {
  if (gradeType.passed == null || gradeType.scaledAverage == null) {
    return "incomplete";
  }
  return gradeType.passed ? "passed" : "failed";
}

export type GradeCardLocale = "ar" | "en" | "fr";

export const GRADE_CARD_RESULT_LABELS: Record<
  GradeCardLocale,
  { result: string; passed: string; failed: string; incomplete: string }
> = {
  ar: {
    result: "النتيجة",
    passed: "ناجح",
    failed: "راسب",
    incomplete: "غير مكتمل",
  },
  en: {
    result: "Result",
    passed: "Passed",
    failed: "Failed",
    incomplete: "Incomplete",
  },
  fr: {
    result: "Résultat",
    passed: "Admis",
    failed: "Non admis",
    incomplete: "Incomplet",
  },
};

/** RTL forms are Arabic; LTR forms follow the viewer's French/English preference. */
export function resolveGradeCardLocale(
  direction: string | null | undefined,
  preferredLanguage?: string | null,
): GradeCardLocale {
  if (direction === "rtl") {
    return "ar";
  }
  return preferredLanguage?.toLowerCase().startsWith("fr") ? "fr" : "en";
}
