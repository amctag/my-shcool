/**
 * Pure hierarchy helpers for Class Courses.
 *
 * These functions only shape backend data for display; they never invent
 * coefficients or grades. The backend remains authoritative for validation and
 * totals. The module deliberately imports only types so it can be exercised by
 * `node --experimental-strip-types` without Next.js aliases.
 */

export type ClassCourseHierarchyItem = {
  id: number;
  courseId?: number;
  courseTitle: string;
  parentClassCourseId: number | null;
  parentCourseTitle?: string | null;
  coefficient: number;
  childCoefficientTotal?: number;
  remainingCoefficient?: number;
  status?: boolean;
};

export type ClassCourseHierarchyRow<T extends ClassCourseHierarchyItem> = {
  item: T;
  /** 0 = top-level course, 1 = component course. */
  depth: 0 | 1;
  /** True when this top-level course currently has component courses. */
  isParent: boolean;
  /** Parent course title for a component, when known. */
  parentTitle: string | null;
  /** True when a component's parent is not present in the current result set. */
  parentMissing: boolean;
};

/**
 * Orders class courses so every parent is immediately followed by its
 * components, without duplicating rows. Roots keep their incoming (server)
 * order; components keep the order they were returned in.
 */
export function groupClassCourses<T extends ClassCourseHierarchyItem>(
  items: T[],
): ClassCourseHierarchyRow<T>[] {
  const byId = new Map<number, T>();
  for (const item of items) {
    byId.set(item.id, item);
  }

  const childrenByParent = new Map<number, T[]>();
  for (const item of items) {
    if (item.parentClassCourseId == null) {
      continue;
    }
    const children = childrenByParent.get(item.parentClassCourseId) ?? [];
    children.push(item);
    childrenByParent.set(item.parentClassCourseId, children);
  }

  const rows: ClassCourseHierarchyRow<T>[] = [];
  const emitted = new Set<number>();

  const emit = (item: T, depth: 0 | 1, parentMissing: boolean) => {
    if (emitted.has(item.id)) {
      return;
    }
    emitted.add(item.id);
    const parentTitle =
      item.parentClassCourseId == null
        ? null
        : byId.get(item.parentClassCourseId)?.courseTitle ??
          item.parentCourseTitle ??
          null;
    rows.push({
      item,
      depth,
      isParent:
        (childrenByParent.get(item.id)?.length ?? 0) > 0 ||
        (item.childCoefficientTotal ?? 0) > 0,
      parentTitle,
      parentMissing,
    });
  };

  for (const item of items) {
    if (item.parentClassCourseId != null) {
      continue;
    }
    emit(item, 0, false);
    for (const child of childrenByParent.get(item.id) ?? []) {
      emit(child, 1, false);
    }
  }

  // Components whose parent was filtered out or sits on another page. They are
  // still shown once, clearly labelled, rather than silently dropped.
  for (const item of items) {
    if (item.parentClassCourseId == null || emitted.has(item.id)) {
      continue;
    }
    emit(item, 1, !byId.has(item.parentClassCourseId));
  }

  return rows;
}

export type ParentCourseOption = {
  id: number;
  courseTitle: string;
  coefficient: number;
  /** Coefficient already used by components, excluding the course being edited. */
  allocated: number;
  /** Space left on the parent after `allocated`. */
  remaining: number;
  /** True when the current component is already attached to this parent. */
  isCurrentParent: boolean;
  /** True when the prospective component coefficient fits in `remaining`. */
  fits: boolean;
  status: boolean;
};

export type ParentSelectionContext = {
  id?: number;
  coefficient: number;
  parentClassCourseId?: number | null;
  childCoefficientTotal?: number;
  /** Parent stored on the server for the row being edited. */
  savedParentClassCourseId?: number | null;
  /** Coefficient stored on the server for the row being edited. */
  savedCoefficient?: number;
};

/**
 * Builds the Parent Course dropdown options.
 *
 * Eligibility mirrors the backend rules: same class/year (already enforced by
 * the query), a top-level assignment, not the row being edited, and not a
 * component of something else. Inactive courses are only kept when they are
 * the row's existing parent so an old relationship still loads.
 */
export function buildParentOptions(
  items: ClassCourseHierarchyItem[],
  current: ParentSelectionContext | null,
): ParentCourseOption[] {
  const hasComponents = (current?.childCoefficientTotal ?? 0) > 0;
  if (hasComponents) {
    // A parent with components cannot become a component itself; that would
    // create a second hierarchy level the backend does not support.
    return [];
  }

  const prospectiveCoefficient = Math.max(0, Number(current?.coefficient ?? 0));
  // The allocation the server already counts for this row lives under its
  // SAVED parent with its SAVED coefficient, not the values being typed.
  const savedParentId =
    current?.savedParentClassCourseId !== undefined
      ? current.savedParentClassCourseId
      : current?.parentClassCourseId;
  const savedCoefficient = Math.max(
    0,
    Number(current?.savedCoefficient ?? current?.coefficient ?? 0),
  );

  return items
    .filter((item) => item.parentClassCourseId == null)
    .filter((item) => item.id !== current?.id)
    .filter(
      (item) =>
        item.status !== false ||
        item.id === current?.parentClassCourseId ||
        item.id === savedParentId,
    )
    .map((item) => {
      const isCurrentParent = item.id === savedParentId;
      const childTotal = Math.max(
        0,
        Number(item.childCoefficientTotal ?? 0),
      );
      // Editing an existing component must not count its own coefficient twice.
      const allocated = isCurrentParent
        ? Math.max(0, childTotal - savedCoefficient)
        : childTotal;
      const remaining = Math.max(0, Number(item.coefficient) - allocated);
      return {
        id: item.id,
        courseTitle: item.courseTitle,
        coefficient: Number(item.coefficient),
        allocated,
        remaining,
        isCurrentParent,
        fits: remaining + 1e-9 >= prospectiveCoefficient,
        status: item.status !== false,
      };
    });
}

/** Labels a flat course option list with hierarchy markers. */
export function courseOptionsWithHierarchy<
  T extends ClassCourseHierarchyItem & { courseId: number },
>(items: T[]): Array<{ courseId: number; label: string; depth: 0 | 1 }> {
  return groupClassCourses(items).map((row) => ({
    courseId: row.item.courseId,
    label:
      row.depth === 1
        ? `↳ ${row.item.courseTitle}${
            row.parentTitle ? ` — ${row.parentTitle}` : ""
          }`
        : row.item.courseTitle,
    depth: row.depth,
  }));
}

/**
 * Allocation state of a parent course. Components may be added progressively,
 * so a parent can be partially allocated (e.g. 40 of 60); grade cards then
 * withhold its component-based total until the allocation is complete.
 */
export function parentAllocationStatus(item: {
  coefficient: number;
  childCoefficientTotal?: number;
}): "none" | "incomplete" | "complete" {
  const allocated = Math.round(Number(item.childCoefficientTotal ?? 0) * 100);
  if (allocated <= 0) {
    return "none";
  }
  return allocated < Math.round(Number(item.coefficient) * 100)
    ? "incomplete"
    : "complete";
}

/** Rounds coefficient values for display without exposing float noise. */
export function formatCoefficient(value: number): string {
  const rounded = Math.round(Number(value) * 100) / 100;
  return String(rounded);
}
