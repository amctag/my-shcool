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
 * Orders courses so parents are immediately followed by their components and
 * marks incomplete parents. A course is never emitted twice.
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
    const isParent = (childrenByParent.get(course.classCourseId)?.length ?? 0) > 0;
    rows.push({
      course,
      depth,
      isParent,
      parentTitle:
        course.parentClassCourseId == null
          ? null
          : byId.get(course.parentClassCourseId)?.courseTitle ?? null,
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
        depth === 0 && isParent && course.componentAllocationIncomplete === true,
    });
  };

  for (const course of courses) {
    if (course.parentClassCourseId != null) {
      continue;
    }
    emit(course, 0);
    for (const child of childrenByParent.get(course.classCourseId) ?? []) {
      emit(child, 1);
    }
  }

  for (const course of courses) {
    if (course.parentClassCourseId == null || emitted.has(course.classCourseId)) {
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
export function hasAllocationIncompleteParent(rows: GradeCardCourseRow[]): boolean {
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
  }));
}
