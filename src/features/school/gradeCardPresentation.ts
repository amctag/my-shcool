/**
 * Pure presentation helpers for grade cards.
 *
 * The helpers only arrange backend-provided values for display. They never
 * calculate marks, coefficients, or averages: every number comes from the API
 * response (course marksSum, grade-type marksSum, coefficientsTotal). The
 * module imports only types so it can be tested with Node's strip-types runner.
 */

import type {
  ClassGradeReportCourse,
  ClassGradeReportResponse,
  ClassGradeReportResult,
  ClassGradeReportStudent,
} from "./types";
import type {
  GradeCardLabelKey,
  GradeCardLabels,
  GradeCardPresentation,
} from "./gradeCardSettings";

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
  /** Backend-calculated appreciation; null for missing/incomplete results. */
  appreciation?: string | null;
  rank?: number | null;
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
  /** Backend-calculated appreciation, shown exactly as received. */
  appreciation: string | null;
  result: GradeCardResult;
  /** Section rank from the backend; present only when ranking is shown. */
  rank: number | null;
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
    appreciation: type.appreciation ?? null,
    result: gradeTypeResult(type),
    rank: type.rank ?? null,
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
    result: "النتيجة",
    passed: "ناجح",
    failed: "راسب",
    incomplete: "غير مكتمل",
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

/* ------------------------------------------------------------------------ */
/* Class-wide grade report                                                   */
/*                                                                           */
/* Every number comes from the backend report (produced by the grade-card    */
/* service). These helpers only order, filter, label and lay out that data.  */
/* ------------------------------------------------------------------------ */

export type ReportColumn = {
  course: ClassGradeReportCourse;
  /** Parent subtotal column (shown after its components). */
  isParent: boolean;
  /** Component column (indented under its parent subtotal). */
  isComponent: boolean;
  /** Title of the parent course for a component, if known. */
  parentTitle: string | null;
};

/**
 * Course columns in grade-card order: components first, then their parent
 * subtotal, standalone courses in configured order. Reuses the grade card's
 * hierarchy ordering so the report and the card can never disagree.
 */
export function reportColumns(courses: ClassGradeReportCourse[]): ReportColumn[] {
  const byClassCourseId = new Map(courses.map((course) => [course.classCourseId, course]));
  return toRows(courses).map((row) => ({
    course: byClassCourseId.get(row.course.classCourseId)!,
    isParent: row.isParent,
    isComponent: row.depth === 1,
    parentTitle: row.parentTitle,
  }));
}

function toRows(courses: ClassGradeReportCourse[]): GradeCardCourseRow[] {
  return buildGradeCardRows(
    courses.map((course) => ({
      classCourseId: course.classCourseId,
      courseId: course.courseId,
      courseTitle: course.courseTitle,
      parentClassCourseId: course.parentClassCourseId,
      coefficient: course.coefficient,
      marksSum: null,
      componentsIncomplete: false,
      componentAllocationIncomplete: course.componentAllocationIncomplete,
    })),
  );
}

/**
 * Splits columns into print pages of at most `maxColumns` course columns
 * without separating a parent subtotal from its components.
 */
export function chunkReportColumns(
  courses: ClassGradeReportCourse[],
  maxColumns: number,
): ReportColumn[][] {
  const columns = reportColumns(courses);
  const byClassCourseId = new Map(columns.map((column) => [column.course.classCourseId, column]));
  const groups = buildGradeCardGroups(toRows(courses)).map((group) =>
    group.rows.map((row) => byClassCourseId.get(row.course.classCourseId)!),
  );
  const pages: ReportColumn[][] = [];
  let current: ReportColumn[] = [];
  for (const group of groups) {
    if (current.length > 0 && current.length + group.length > maxColumns) {
      pages.push(current);
      current = [];
    }
    current.push(...group);
  }
  if (current.length > 0 || pages.length === 0) {
    pages.push(current);
  }
  return pages;
}

export type ReportSort = "name" | "total" | "average" | "rank";
export type ReportResultFilter = "all" | ClassGradeReportResult;

/** Lower-cases and strips Arabic diacritics/tatweel for forgiving search. */
export function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();
}

/**
 * Search, result filter and sort. Totals and averages sort high to low,
 * rank low to high; missing values always sort last; ties fall back to name.
 */
export function filterAndSortStudents(
  students: ClassGradeReportStudent[],
  options: { search: string; result: ReportResultFilter; sort: ReportSort },
): ClassGradeReportStudent[] {
  const query = normalizeSearch(options.search);
  const byName = (a: ClassGradeReportStudent, b: ClassGradeReportStudent) =>
    a.studentName.localeCompare(b.studentName, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  const numeric = (
    pick: (student: ClassGradeReportStudent) => number | null,
    direction: 1 | -1,
  ) => (a: ClassGradeReportStudent, b: ClassGradeReportStudent) => {
    const x = pick(a);
    const y = pick(b);
    if (x == null && y == null) return byName(a, b);
    if (x == null) return 1;
    if (y == null) return -1;
    return x === y ? byName(a, b) : (x - y) * direction;
  };
  const comparator =
    options.sort === "total"
      ? numeric((s) => s.marksSum, -1)
      : options.sort === "average"
        ? numeric((s) => s.scaledAverage, -1)
        : options.sort === "rank"
          ? numeric((s) => s.rank, 1)
          : byName;
  return students
    .filter((student) => options.result === "all" || student.result === options.result)
    .filter(
      (student) =>
        query.length === 0 ||
        normalizeSearch(student.studentName).includes(query) ||
        String(student.studentId).includes(query) ||
        String(student.registrationId).includes(query),
    )
    .slice()
    .sort(comparator);
}

export const CLASS_REPORT_LABELS: Record<
  GradeCardLocale,
  {
    title: string;
    school: string;
    academicYear: string;
    className: string;
    section: string;
    term: string;
    assessment: string;
    studentId: string;
    student: string;
    maxMark: string;
    total: string;
    average: string;
    appreciation: string;
    rank: string;
    students: string;
    passRate: string;
    search: string;
    allResults: string;
    sortBy: string;
    sortName: string;
    sortTotal: string;
    sortAverage: string;
    sortRank: string;
    print: string;
    pdf: string;
    excel: string;
    empty: string;
    noMatches: string;
    noForm: string;
    noPeriods: string;
    loading: string;
    incompleteNote: string;
    rankNote: string;
    continued: string;
  } & (typeof GRADE_CARD_RESULT_LABELS)["en"]
> = {
  en: {
    ...GRADE_CARD_RESULT_LABELS.en,
    title: "Class Grade Report",
    school: "School",
    academicYear: "Academic year",
    className: "Class",
    section: "Section",
    term: "Term",
    assessment: "Assessment",
    studentId: "ID",
    student: "Student",
    maxMark: "Max",
    total: "Total",
    average: "Average",
    appreciation: "Appreciation",
    rank: "Rank",
    students: "Students",
    passRate: "Pass rate",
    search: "Search student",
    allResults: "All results",
    sortBy: "Sort by",
    sortName: "Name",
    sortTotal: "Total marks",
    sortAverage: "Average",
    sortRank: "Rank",
    print: "Print",
    pdf: "Export PDF",
    excel: "Export Excel",
    empty: "No students are registered in this section.",
    noMatches: "No students match the current filters.",
    noForm: "No grade form is assigned to this class for the selected year.",
    noPeriods: "This grade form has no visible assessments yet.",
    loading: "Loading class report",
    incompleteNote: "Incomplete: a parent total is withheld because component grades are missing or not fully allocated.",
    rankNote: "Rank by average among complete results; equal averages share a rank and the next average takes the next rank (1, 1, 2, 3). Incomplete results are not ranked.",
    continued: "continued",
  },
  ar: {
    ...GRADE_CARD_RESULT_LABELS.ar,
    title: "كشف علامات الصف",
    school: "المدرسة",
    academicYear: "العام الدراسي",
    className: "الصف",
    section: "الشعبة",
    term: "الفصل",
    assessment: "التقييم",
    studentId: "الرقم",
    student: "التلميذ",
    maxMark: "القصوى",
    total: "المجموع",
    average: "المعدل",
    appreciation: "التقدير",
    rank: "الترتيب",
    students: "التلاميذ",
    passRate: "نسبة النجاح",
    search: "البحث عن تلميذ",
    allResults: "كل النتائج",
    sortBy: "الترتيب حسب",
    sortName: "الاسم",
    sortTotal: "المجموع",
    sortAverage: "المعدل",
    sortRank: "الترتيب",
    print: "طباعة",
    pdf: "تصدير PDF",
    excel: "تصدير Excel",
    empty: "لا يوجد تلاميذ مسجلون في هذه الشعبة.",
    noMatches: "لا يوجد تلاميذ يطابقون عوامل التصفية الحالية.",
    noForm: "لا يوجد نموذج علامات مرتبط بهذا الصف للعام المحدد.",
    noPeriods: "لا توجد تقييمات ظاهرة في نموذج العلامات بعد.",
    loading: "جارٍ تحميل كشف الصف",
    incompleteNote: "غير مكتمل: لم تُحتسب علامة المادة الرئيسية لأن علامات بعض المواد الفرعية ناقصة أو أن المعامل غير موزع بالكامل.",
    rankNote: "الترتيب حسب المعدل للنتائج المكتملة فقط؛ المعدلات المتساوية تتشارك الترتيب ويأخذ المعدل التالي الترتيب الذي يليه مباشرة (1، 1، 2، 3). النتائج غير المكتملة لا تُرتَّب.",
    continued: "تابع",
  },
  fr: {
    ...GRADE_CARD_RESULT_LABELS.fr,
    title: "Relevé des notes de la classe",
    school: "École",
    academicYear: "Année scolaire",
    className: "Classe",
    section: "Section",
    term: "Période",
    assessment: "Évaluation",
    studentId: "N°",
    student: "Élève",
    maxMark: "Max",
    total: "Total",
    average: "Moyenne",
    appreciation: "Appréciation",
    rank: "Rang",
    students: "Élèves",
    passRate: "Taux de réussite",
    search: "Rechercher un élève",
    allResults: "Tous les résultats",
    sortBy: "Trier par",
    sortName: "Nom",
    sortTotal: "Total des notes",
    sortAverage: "Moyenne",
    sortRank: "Rang",
    print: "Imprimer",
    pdf: "Exporter en PDF",
    excel: "Exporter en Excel",
    empty: "Aucun élève n’est inscrit dans cette section.",
    noMatches: "Aucun élève ne correspond aux filtres actuels.",
    noForm: "Aucun modèle de bulletin n’est associé à cette classe pour l’année choisie.",
    noPeriods: "Ce modèle de bulletin n’a pas encore d’évaluations visibles.",
    loading: "Chargement du relevé de la classe",
    incompleteNote: "Incomplet : le total d’une matière principale n’est pas affiché car des notes de sous-matières manquent ou le coefficient n’est pas entièrement réparti.",
    rankNote: "Rang selon la moyenne parmi les résultats complets ; les moyennes égales partagent le même rang et la moyenne suivante prend le rang suivant (1, 1, 2, 3). Les résultats incomplets ne sont pas classés.",
    continued: "suite",
  },
};

/**
 * Applies custom labels over a renderer's built-in labels. `mapping` names
 * which setting replaces which built-in key; empty settings keep the
 * built-in (language-specific) wording.
 */
export function applyLabelOverrides<T extends Record<string, string>>(
  builtIn: T,
  labels: Partial<GradeCardLabels> | null | undefined,
  mapping: Partial<Record<keyof T, GradeCardLabelKey>>,
): T {
  if (!labels) {
    return builtIn;
  }
  const result: Record<string, string> = { ...builtIn };
  for (const [target, source] of Object.entries(mapping) as Array<
    [string, GradeCardLabelKey]
  >) {
    const custom = labels[source]?.trim();
    if (custom) {
      result[target] = custom;
    }
  }
  return result as T;
}

export type ClassReportLabels = (typeof CLASS_REPORT_LABELS)["en"];

/** Class report labels in the report language, with the year's custom labels. */
export function classReportLabels(
  locale: GradeCardLocale,
  settings: GradeCardPresentation | null | undefined,
): ClassReportLabels {
  return applyLabelOverrides(CLASS_REPORT_LABELS[locale], settings?.labels, {
    studentId: "studentNumber",
    student: "studentName",
    academicYear: "academicYear",
    maxMark: "maxGrade",
    total: "totalGrades",
    average: "average",
    result: "result",
    appreciation: "appreciation",
    rank: "ranking",
    passed: "passed",
    failed: "failed",
    incomplete: "incomplete",
  });
}

export function hasAppreciation(report: ClassGradeReportResponse): boolean {
  return report.students.some((student) => student.appreciation != null);
}

export type ClassReportSummaryColumn =
  | "total"
  | "average"
  | "result"
  | "appreciation"
  | "rank";

/**
 * Summary columns of the class report. Until settings are saved for the
 * year the report keeps its original columns (rank always, appreciation only
 * for letter-grade forms); saved settings decide which ones are shown, so a
 * custom numeric appreciation appears only when its visibility is enabled.
 * Hiding a column never changes how the values are calculated.
 */
export function classReportSummaryColumns(
  report: ClassGradeReportResponse,
): ClassReportSummaryColumn[] {
  const appreciation = hasAppreciation(report);
  const settings = report.cardSettings;
  if (!settings || settings.source !== "saved") {
    const letterFormat = report.gradeForm?.gradeFormatId === 2;
    return [
      "total",
      "average",
      "result",
      ...(appreciation && letterFormat ? (["appreciation"] as const) : []),
      "rank",
    ];
  }
  const visible = settings.visibility;
  const columns: ClassReportSummaryColumn[] = [];
  if (visible.totalGrades) columns.push("total");
  if (visible.average) columns.push("average");
  if (visible.result) columns.push("result");
  if (visible.appreciation && appreciation) columns.push("appreciation");
  if (visible.ranking) columns.push("rank");
  return columns;
}

export type SheetCell = string | number | null;
export type SheetMerge = { s: { r: number; c: number }; e: { r: number; c: number } };

/**
 * Spreadsheet layout shared by the Excel export: identity lines, a
 * three-level header (parent group / course / max mark) and one row per
 * student. Scores, totals, averages and ranks stay numeric; missing values are
 * empty cells (never 0); saved zeros stay 0.
 */
export function buildClassReportSheet(
  report: ClassGradeReportResponse,
  students: ClassGradeReportStudent[],
  labels: ClassReportLabels,
): { rows: SheetCell[][]; merges: SheetMerge[] } {
  const columns = reportColumns(report.courses);
  const summary = classReportSummaryColumns(report);
  const rows: SheetCell[][] = [];
  const merges: SheetMerge[] = [];
  const header = report.cardSettings?.header;
  const showSchool = report.cardSettings?.visibility.schoolInfo ?? true;
  const schoolNames = showSchool
    ? [header?.leftSchoolName, header?.rightSchoolName]
        .map((name) => name?.trim())
        .filter((name): name is string => Boolean(name))
    : [];

  rows.push([labels.title]);
  rows.push([
    `${labels.school}: ${schoolNames.length > 0 ? schoolNames.join(" — ") : report.school.name}`,
  ]);
  rows.push([
    `${labels.academicYear}: ${report.year.title}`,
    `${labels.className}: ${report.class.name}`,
    `${labels.section}: ${report.section.title}`,
  ]);
  rows.push([
    `${labels.term}: ${report.selected?.periodTitle ?? ""}`,
    `${labels.assessment}: ${report.selected?.title ?? ""}`,
  ]);
  rows.push([]);

  const top = rows.length;
  const fixed = [labels.studentId, labels.student];
  const summaryTitle: Record<ClassReportSummaryColumn, string> = {
    total: labels.total,
    average: labels.average,
    result: labels.result,
    appreciation: labels.appreciation,
    rank: labels.rank,
  };
  const tail = summary.map((column) => summaryTitle[column]);
  const groupRow: SheetCell[] = [...fixed];
  const titleRow: SheetCell[] = [...fixed];
  const maxRow: SheetCell[] = [null, labels.maxMark];
  columns.forEach((column) => {
    const groupTitle = column.isComponent
      ? (column.parentTitle ?? "")
      : column.isParent
        ? column.course.courseTitle
        : column.course.courseTitle;
    groupRow.push(groupTitle);
    titleRow.push(column.course.courseTitle);
    maxRow.push(column.course.coefficient);
  });
  groupRow.push(...tail);
  titleRow.push(...tail);
  maxRow.push(
    ...summary.map((column) =>
      column === "total"
        ? report.coefficientsTotal
        : column === "average"
          ? (report.gradeForm?.average ?? null)
          : null,
    ),
  );
  rows.push(groupRow, titleRow, maxRow);

  const firstCourse = fixed.length;
  // Fixed and summary columns span the group + title rows.
  for (let c = 0; c < fixed.length; c += 1) {
    merges.push({ s: { r: top, c }, e: { r: top + 1, c } });
  }
  const tailStart = firstCourse + columns.length;
  for (let c = tailStart; c < tailStart + tail.length; c += 1) {
    merges.push({ s: { r: top, c }, e: { r: top + 1, c } });
  }
  // Group label spans components + parent; standalone spans two header rows.
  let index = 0;
  while (index < columns.length) {
    const column = columns[index];
    if (column.isComponent && !column.isParent) {
      let end = index;
      while (end + 1 < columns.length && columns[end + 1].isComponent) end += 1;
      if (end + 1 < columns.length && columns[end + 1].isParent) end += 1;
      merges.push({ s: { r: top, c: firstCourse + index }, e: { r: top, c: firstCourse + end } });
      index = end + 1;
      continue;
    }
    merges.push({
      s: { r: top, c: firstCourse + index },
      e: { r: top + 1, c: firstCourse + index },
    });
    index += 1;
  }

  for (const student of students) {
    rows.push([
      student.studentId,
      student.studentName,
      ...columns.map((column) => {
        const cell = student.cells[String(column.course.courseId)];
        return cell?.score ?? null;
      }),
      ...summary.map((column): SheetCell => {
        switch (column) {
          case "total":
            return student.marksSum;
          case "average":
            return student.scaledAverage;
          case "result":
            return labels[student.result];
          case "appreciation":
            return student.appreciation;
          case "rank":
            return student.rank;
        }
      }),
    ]);
  }
  return { rows, merges };
}
