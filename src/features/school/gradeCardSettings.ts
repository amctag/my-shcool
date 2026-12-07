/**
 * Grade card presentation settings on the client: types matching the API,
 * defaults, the label/colour adapter shared by every grade card output, and
 * clearly fictional preview data.
 *
 * Presentation only. Nothing here changes a grade, an average or a result:
 * custom "passed/failed/incomplete" labels only rename the backend result.
 * Self-contained (type-only imports) so node:test can load it directly.
 */
import type { CSSProperties } from "react";
import type { DashboardGradeCardResponse } from "./types";

export const GRADE_CARD_LABEL_KEYS = [
  "studentName",
  "studentNumber",
  "classSection",
  "academicYear",
  "exportDate",
  "courses",
  "gradeType",
  "maxGrade",
  "totalGrades",
  "average",
  "ranking",
  "appreciation",
  "result",
  "passed",
  "failed",
  "incomplete",
  "notice",
  "absenceDays",
  "schoolSignature",
  "parentSignature",
] as const;
export type GradeCardLabelKey = (typeof GRADE_CARD_LABEL_KEYS)[number];

export const GRADE_CARD_VISIBILITY_KEYS = [
  "logo",
  "schoolInfo",
  "slogan",
  "studentNameLabel",
  "studentNumber",
  "classSectionLabel",
  "academicYearLabel",
  "exportDate",
  "totalGrades",
  "average",
  "ranking",
  "appreciation",
  "result",
  "notice",
  "absenceDays",
  "schoolSignature",
  "parentSignature",
  "signatureBoxes",
] as const;
export type GradeCardVisibilityKey = (typeof GRADE_CARD_VISIBILITY_KEYS)[number];

export const GRADE_CARD_COLOR_KEYS = [
  "headerBackground",
  "headerText",
  "courseColumnBackground",
  "studentInfoBackground",
  "parentSubtotalBackground",
  "totalRowBackground",
  "alternateRowBackground",
  "textColor",
  "borderColor",
  "passedColor",
  "failedColor",
  "incompleteColor",
] as const;
export type GradeCardColorKey = (typeof GRADE_CARD_COLOR_KEYS)[number];

export type GradeCardHeaderAlignment = "split" | "center";
/** Saved layout overrides; "form" = use the class Grade Form (default). */
export type GradeCardDirectionSetting = "form" | "rtl" | "ltr";
export type GradeCardOrientationSetting = "form" | "grade_on_top" | "course_on_top";

export const GRADE_CARD_FONT_SCALE = { min: 85, max: 120, default: 100 };
export const GRADE_CARD_LOGO_SIZE = { min: 40, max: 120, default: 72 };
export const GRADE_CARD_LABEL_MAX = 100;
export const GRADE_CARD_TEXT_LIMITS = {
  schoolName: 255,
  address: 500,
  phones: 255,
  slogan: 500,
  cardTitle: 255,
  footerText: 1000,
} as const;

export type GradeCardLabels = Record<GradeCardLabelKey, string>;
export type GradeCardVisibility = Record<GradeCardVisibilityKey, boolean>;
export type GradeCardAppearance = Record<GradeCardColorKey, string | null> & {
  fontScale: number;
  logoSize: number;
  headerAlignment: GradeCardHeaderAlignment;
  direction: GradeCardDirectionSetting;
  tableOrientation: GradeCardOrientationSetting;
};

export type GradeCardHeader = {
  leftSchoolName: string;
  rightSchoolName: string;
  leftSchoolAddress: string;
  rightSchoolAddress: string;
  leftSchoolPhones: string;
  rightSchoolPhones: string;
  logoUrl: string | null;
  slogan: string;
  cardTitle: string;
};

export type GradeCardPresentation = {
  yearId: number;
  source: "saved" | "default";
  header: GradeCardHeader;
  labels: GradeCardLabels;
  appearance: GradeCardAppearance;
  visibility: GradeCardVisibility;
  footerText: string;
};

export type GradeCardSettingsYear = {
  id: number;
  title: string;
  isCurrent: boolean;
  hasSettings: boolean;
};

export type GradeCardSettingsResponse = {
  year: GradeCardSettingsYear;
  saved: boolean;
  updatedAt: string | null;
  settings: GradeCardPresentation;
  schoolProfile: {
    name: string;
    logo: string | null;
    phone: string | null;
    address: string | null;
  };
  years: GradeCardSettingsYear[];
};

export type UpdateGradeCardSettingsBody = GradeCardHeader & {
  footerText: string;
  labels: GradeCardLabels;
  appearance: GradeCardAppearance;
  visibility: GradeCardVisibility;
};

export type CopyGradeCardSettingsBody = {
  sourceYearId: number;
  targetYearId: number;
  overwrite?: boolean;
};

/** The editable part of the settings (what the page edits and saves). */
export type GradeCardSettingsDraft = Omit<GradeCardPresentation, "yearId" | "source">;

export const DEFAULT_GRADE_CARD_VISIBILITY: GradeCardVisibility = {
  logo: true,
  schoolInfo: true,
  slogan: true,
  studentNameLabel: true,
  studentNumber: false,
  classSectionLabel: true,
  academicYearLabel: true,
  exportDate: true,
  totalGrades: true,
  average: true,
  ranking: false,
  appreciation: false,
  result: true,
  notice: false,
  absenceDays: false,
  schoolSignature: true,
  parentSignature: true,
  signatureBoxes: true,
};

export const DEFAULT_GRADE_CARD_APPEARANCE: GradeCardAppearance = {
  headerBackground: null,
  headerText: null,
  courseColumnBackground: null,
  studentInfoBackground: null,
  parentSubtotalBackground: null,
  totalRowBackground: null,
  alternateRowBackground: null,
  textColor: null,
  borderColor: null,
  passedColor: "#000000",
  failedColor: "#000000",
  incompleteColor: null,
  fontScale: GRADE_CARD_FONT_SCALE.default,
  logoSize: GRADE_CARD_LOGO_SIZE.default,
  headerAlignment: "split",
  direction: "form",
  tableOrientation: "form",
};

export const EMPTY_GRADE_CARD_LABELS: GradeCardLabels = Object.fromEntries(
  GRADE_CARD_LABEL_KEYS.map((key) => [key, ""]),
) as GradeCardLabels;

/**
 * Every fixed (non-data) text printed on a grade card, as shown in the Labels
 * tab. "cardTitle" is stored in the header; the rest in `labels`. Course
 * names, assessment names and student data are never labels.
 */
export const GRADE_CARD_LABEL_FIELDS: Array<{
  title: string;
  fields: Array<{ key: GradeCardLabelKey | "cardTitle"; name: string }>;
}> = [
  { title: "Card", fields: [{ key: "cardTitle", name: "Grade card title" }] },
  {
    title: "Student information",
    fields: [
      { key: "studentName", name: "Student name" },
      { key: "studentNumber", name: "Student number" },
      { key: "classSection", name: "Class & section" },
      { key: "academicYear", name: "Academic year" },
      { key: "exportDate", name: "Issue date" },
    ],
  },
  {
    title: "Grade table and summary",
    fields: [
      { key: "courses", name: "Course" },
      { key: "gradeType", name: "Assessment (courses-as-columns heading)" },
      { key: "maxGrade", name: "Max mark" },
      { key: "totalGrades", name: "Marks sum" },
      { key: "average", name: "Average" },
      { key: "result", name: "Result" },
      { key: "ranking", name: "Ranking" },
      { key: "appreciation", name: "Appreciation" },
    ],
  },
  {
    title: "Result values (display only — pass/fail is still calculated)",
    fields: [
      { key: "passed", name: "Passed" },
      { key: "failed", name: "Failed" },
      { key: "incomplete", name: "Incomplete" },
    ],
  },
  {
    title: "Footer",
    fields: [
      { key: "absenceDays", name: "Absence days" },
      { key: "notice", name: "Notice" },
      { key: "parentSignature", name: "Parent signature" },
      { key: "schoolSignature", name: "School signature" },
    ],
  },
];

/** Suggested Arabic wording, applied only when the admin chooses it. */
export const SUGGESTED_ARABIC_LABELS: GradeCardLabels & { cardTitle: string } = {
  cardTitle: "بطاقة العلامة",
  studentName: "اسم الطالب",
  studentNumber: "رقم الطالب",
  classSection: "الصف والشعبة",
  academicYear: "السنة الدراسية",
  exportDate: "التاريخ",
  courses: "المواد",
  gradeType: "نوع العلامة",
  maxGrade: "العلامة القصوى",
  totalGrades: "المجموع",
  average: "المعدل",
  ranking: "المرتبة",
  appreciation: "التقدير",
  result: "النتيجة",
  passed: "ناجح",
  failed: "راسب",
  incomplete: "غير مكتمل",
  notice: "الملاحظة",
  absenceDays: "عدد أيام الغياب",
  schoolSignature: "إمضاء المدرسة",
  parentSignature: "إمضاء الأهل",
};

/** Built-in wording for labels the existing card did not print yet. */
export const EXTRA_CARD_LABELS: Record<
  "ar" | "en" | "fr",
  Pick<
    GradeCardLabels,
    | "studentNumber"
    | "ranking"
    | "appreciation"
    | "notice"
    | "absenceDays"
    | "schoolSignature"
    | "parentSignature"
  >
> = {
  ar: {
    studentNumber: "رقم الطالب",
    ranking: "المرتبة",
    appreciation: "التقدير",
    notice: "الملاحظة",
    absenceDays: "عدد أيام الغياب",
    schoolSignature: "إمضاء المدرسة",
    parentSignature: "إمضاء الأهل",
  },
  fr: {
    studentNumber: "N° de l’élève",
    ranking: "Rang",
    appreciation: "Appréciation",
    notice: "Observation",
    absenceDays: "Jours d’absence",
    schoolSignature: "Signature de l’école",
    parentSignature: "Signature des parents",
  },
  en: {
    studentNumber: "Student number",
    ranking: "Rank",
    appreciation: "Appreciation",
    notice: "Notice",
    absenceDays: "Absence days",
    schoolSignature: "School signature",
    parentSignature: "Parent signature",
  },
};

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}

function expandHex(value: string): string {
  const hex = value.slice(1);
  return hex.length === 3
    ? hex
        .split("")
        .map((part) => part + part)
        .join("")
    : hex;
}

/** Mixes two hex colours; ratio 0 = first, 1 = second. */
export function mixHex(first: string, second: string, ratio: number): string {
  const a = expandHex(first);
  const b = expandHex(second);
  const channel = (index: number) => {
    const from = parseInt(a.slice(index, index + 2), 16);
    const to = parseInt(b.slice(index, index + 2), 16);
    return Math.round(from + (to - from) * ratio)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(2)}${channel(4)}`;
}

/** Only absolute http(s) URLs reach an <img src>. */
export function safeImageUrl(value: string | null | undefined): string | null {
  const url = value?.trim() ?? "";
  if (!url || /[\s<>"']/.test(url)) {
    return null;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

/**
 * CSS custom properties for one card or report. Each colour is re-checked as
 * a plain hex value (anything else is dropped), so settings can never inject
 * CSS. Unset colours fall back to the class's Grade Form background, then to
 * the stylesheet's built-in palette.
 */
export function cardStyleVariables(
  settings: GradeCardPresentation | null | undefined,
  gradeBackground?: string | null,
): CSSProperties {
  const appearance = settings?.appearance ?? DEFAULT_GRADE_CARD_APPEARANCE;
  const vars: Record<string, string> = {};
  const set = (name: string, value: string | null | undefined) => {
    if (isHexColor(value)) {
      vars[name] = value.toLowerCase();
    }
  };
  const base = isHexColor(gradeBackground) ? gradeBackground.toLowerCase() : null;

  set("--gc-header-bg", appearance.headerBackground ?? base);
  set("--gc-course-bg", appearance.courseColumnBackground ?? base);
  set("--gc-info-bg", appearance.studentInfoBackground ?? base);
  set(
    "--gc-subtotal-bg",
    appearance.parentSubtotalBackground ?? (base ? mixHex(base, "#ffffff", 0.55) : null),
  );
  set(
    "--gc-total-bg",
    appearance.totalRowBackground ?? (base ? mixHex(base, "#000000", 0.15) : null),
  );
  set("--gc-alt-bg", appearance.alternateRowBackground);
  set("--gc-header-text", appearance.headerText);
  set("--gc-text", appearance.textColor);
  set("--gc-border", appearance.borderColor);
  set("--gc-passed", appearance.passedColor);
  set("--gc-failed", appearance.failedColor);
  set("--gc-incomplete", appearance.incompleteColor);

  const scale = Number.isInteger(appearance.fontScale)
    ? Math.min(GRADE_CARD_FONT_SCALE.max, Math.max(GRADE_CARD_FONT_SCALE.min, appearance.fontScale))
    : GRADE_CARD_FONT_SCALE.default;
  const logo = Number.isInteger(appearance.logoSize)
    ? Math.min(GRADE_CARD_LOGO_SIZE.max, Math.max(GRADE_CARD_LOGO_SIZE.min, appearance.logoSize))
    : GRADE_CARD_LOGO_SIZE.default;
  vars["--gc-font-scale"] = String(scale / 100);
  vars["--gc-logo-size"] = `${logo}px`;
  return vars as CSSProperties;
}

/**
 * Direction and table format a real card is drawn with: the year's saved
 * override when set, otherwise the class Grade Form (unchanged behaviour).
 * The live preview and every card output call this same function.
 */
export function resolveCardLayout(
  settings: GradeCardPresentation | null | undefined,
  gradeForm: { direction?: string | null; tableFormat?: string | null } | null | undefined,
): { direction: "rtl" | "ltr"; tableFormat: "grade_on_top" | "course_on_top" } {
  const appearance = settings?.appearance;
  const formDirection = gradeForm?.direction === "rtl" ? "rtl" : "ltr";
  const formTable =
    gradeForm?.tableFormat === "course_on_top" ? "course_on_top" : "grade_on_top";
  return {
    direction:
      appearance?.direction === "rtl" || appearance?.direction === "ltr"
        ? appearance.direction
        : formDirection,
    tableFormat:
      appearance?.tableOrientation === "grade_on_top" ||
      appearance?.tableOrientation === "course_on_top"
        ? appearance.tableOrientation
        : formTable,
  };
}

export function visibilityOf(
  settings: GradeCardPresentation | null | undefined,
): GradeCardVisibility {
  return settings?.visibility ?? DEFAULT_GRADE_CARD_VISIBILITY;
}

export function draftFromPresentation(
  settings: GradeCardPresentation,
): GradeCardSettingsDraft {
  return {
    header: { ...settings.header },
    labels: { ...EMPTY_GRADE_CARD_LABELS, ...settings.labels },
    appearance: { ...DEFAULT_GRADE_CARD_APPEARANCE, ...settings.appearance },
    visibility: { ...DEFAULT_GRADE_CARD_VISIBILITY, ...settings.visibility },
    footerText: settings.footerText ?? "",
  };
}

/** Factory defaults; the header is taken from the current school profile. */
export function defaultDraft(profile: GradeCardSettingsResponse["schoolProfile"]): GradeCardSettingsDraft {
  return {
    header: {
      leftSchoolName: profile.name ?? "",
      rightSchoolName: "",
      leftSchoolAddress: profile.address ?? "",
      rightSchoolAddress: "",
      leftSchoolPhones: profile.phone ?? "",
      rightSchoolPhones: "",
      logoUrl: safeImageUrl(profile.logo),
      slogan: "",
      cardTitle: "",
    },
    labels: { ...EMPTY_GRADE_CARD_LABELS },
    appearance: { ...DEFAULT_GRADE_CARD_APPEARANCE },
    visibility: { ...DEFAULT_GRADE_CARD_VISIBILITY },
    footerText: "",
  };
}

export function draftToBody(draft: GradeCardSettingsDraft): UpdateGradeCardSettingsBody {
  return {
    ...draft.header,
    footerText: draft.footerText,
    labels: draft.labels,
    appearance: draft.appearance,
    visibility: draft.visibility,
  };
}

export function draftToPresentation(
  draft: GradeCardSettingsDraft,
  yearId: number,
): GradeCardPresentation {
  return { ...draft, yearId, source: "saved" };
}

export function isDraftDirty(
  current: GradeCardSettingsDraft,
  baseline: GradeCardSettingsDraft | null,
): boolean {
  return baseline != null && JSON.stringify(current) !== JSON.stringify(baseline);
}

/** Client-side check matching the API rules, shown next to each field. */
export function validateDraft(draft: GradeCardSettingsDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  const unsafe = /[<>\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
  const text = (key: string, value: string, max: number) => {
    if (value.length > max) {
      errors[key] = `Use at most ${max} characters.`;
    } else if (unsafe.test(value)) {
      errors[key] = "Remove the < and > characters.";
    }
  };
  const header = draft.header;
  text("leftSchoolName", header.leftSchoolName, GRADE_CARD_TEXT_LIMITS.schoolName);
  text("rightSchoolName", header.rightSchoolName, GRADE_CARD_TEXT_LIMITS.schoolName);
  text("leftSchoolAddress", header.leftSchoolAddress, GRADE_CARD_TEXT_LIMITS.address);
  text("rightSchoolAddress", header.rightSchoolAddress, GRADE_CARD_TEXT_LIMITS.address);
  text("leftSchoolPhones", header.leftSchoolPhones, GRADE_CARD_TEXT_LIMITS.phones);
  text("rightSchoolPhones", header.rightSchoolPhones, GRADE_CARD_TEXT_LIMITS.phones);
  text("slogan", header.slogan, GRADE_CARD_TEXT_LIMITS.slogan);
  text("cardTitle", header.cardTitle, GRADE_CARD_TEXT_LIMITS.cardTitle);
  text("footerText", draft.footerText, GRADE_CARD_TEXT_LIMITS.footerText);
  for (const key of GRADE_CARD_LABEL_KEYS) {
    text(`labels.${key}`, draft.labels[key] ?? "", GRADE_CARD_LABEL_MAX);
  }
  for (const key of GRADE_CARD_COLOR_KEYS) {
    const value = draft.appearance[key];
    if (value != null && !isHexColor(value)) {
      errors[`appearance.${key}`] = "Use a hex colour such as #1a7f5a.";
    }
  }
  const { fontScale, logoSize } = draft.appearance;
  if (
    !Number.isInteger(fontScale) ||
    fontScale < GRADE_CARD_FONT_SCALE.min ||
    fontScale > GRADE_CARD_FONT_SCALE.max
  ) {
    errors["appearance.fontScale"] =
      `Choose ${GRADE_CARD_FONT_SCALE.min}–${GRADE_CARD_FONT_SCALE.max}%.`;
  }
  if (
    !Number.isInteger(logoSize) ||
    logoSize < GRADE_CARD_LOGO_SIZE.min ||
    logoSize > GRADE_CARD_LOGO_SIZE.max
  ) {
    errors["appearance.logoSize"] =
      `Choose ${GRADE_CARD_LOGO_SIZE.min}–${GRADE_CARD_LOGO_SIZE.max} px.`;
  }
  return errors;
}

/**
 * Fictional card for the live preview: a clearly labelled sample student,
 * a parent course with two components (children first, parent subtotal
 * last), standalone courses and two assessments. 152/200 → 15.20 → passed.
 * Never sent to the API and never mixed with real grades.
 */
export function buildPreviewGradeCard(options: {
  settings: GradeCardPresentation;
  direction: "rtl" | "ltr";
  tableFormat: "grade_on_top" | "course_on_top";
  yearTitle: string;
}): DashboardGradeCardResponse {
  const arabic = options.direction === "rtl";
  const titles = arabic
    ? {
        student: "طالب تجريبي (معاينة)",
        className: "الصف الخامس",
        language: "اللغة العربية",
        reading: "قراءة",
        grammar: "قواعد",
        french: "اللغة الفرنسية",
        math: "رياضيات",
        science: "علوم",
        term1: "الفصل الأول",
        term2: "الفصل الثاني",
      }
    : {
        student: "Sample Student (preview)",
        className: "Grade 5",
        language: "Language",
        reading: "Reading",
        grammar: "Grammar",
        french: "French",
        math: "Mathematics",
        science: "Science",
        term1: "Term 1",
        term2: "Term 2",
      };
  const course = (
    classCourseId: number,
    courseTitle: string,
    coefficient: number,
    parentClassCourseId: number | null = null,
  ) => ({
    classCourseId,
    courseId: classCourseId,
    courseTitle,
    parentClassCourseId,
    componentsIncomplete: false,
    componentAllocationIncomplete: false,
    coefficient,
    marksSum: null,
    scaledAverage: null,
    passed: null,
    displayAverage: null,
    yearlyAverage: null,
  });
  const cell = (score: number, maxGrade: number, calculated = false) => ({
    score,
    maxGrade,
    comment: null,
    display: score.toFixed(2),
    ...(calculated ? { calculated: true } : {}),
  });
  const T1 = 1;
  const T2 = 2;
  // Fictional labels from the reviewed 20-point example, whose levels start
  // at 0/10/11/14/16/18. A 15.20 average is "جيد", a 9.90 average is "ضعيف".
  const termOneAppreciation = arabic ? "جيد" : "Good";
  const termTwoAppreciation = arabic ? "ضعيف" : "Weak";
  // Term 1: Reading 26 + Grammar 30 → Language 56/60; French 32/40;
  // Math 38/50; Science 26/50 → 152/200 = 15.20 / 20.
  const cells = {
    [`11-${T1}`]: cell(26, 30),
    [`12-${T1}`]: cell(30, 30),
    [`10-${T1}`]: cell(56, 60, true),
    [`20-${T1}`]: cell(32, 40),
    [`30-${T1}`]: cell(38, 50),
    [`40-${T1}`]: cell(26, 50),
    [`11-${T2}`]: cell(24, 30),
    [`12-${T2}`]: cell(21, 30),
    [`10-${T2}`]: cell(45, 60, true),
    [`20-${T2}`]: cell(20, 40),
    [`30-${T2}`]: cell(20, 50),
    [`40-${T2}`]: cell(14, 50),
  };
  const ranking = options.settings.visibility.ranking;
  return {
    gradesAvailable: true,
    conflictWarnings: [],
    student: {
      registrationId: 0,
      studentId: 1024,
      studentName: titles.student,
      classId: 0,
      className: titles.className,
      sectionId: 0,
      sectionTitle: "A",
      yearId: options.settings.yearId,
      yearTitle: options.yearTitle,
    },
    gradeForm: {
      id: 0,
      title: "Preview",
      direction: options.direction,
      tableFormat: options.tableFormat,
      gradeFormatId: 1,
      average: 20,
      minimum: 10,
      gradeBackground: null,
    },
    courses: [
      course(10, titles.language, 60),
      course(20, titles.french, 40),
      course(30, titles.math, 50),
      course(40, titles.science, 50),
      course(11, titles.reading, 30, 10),
      course(12, titles.grammar, 30, 10),
    ],
    gradeTypes: [
      {
        detailId: 1,
        gradeTypeId: T1,
        gradeTypeTitle: titles.term1,
        position: 1,
        percentage: null,
        marksSum: 152,
        scaledAverage: 15.2,
        passed: true,
        displayAverage: "15.20",
        appreciation: termOneAppreciation,
        ...(ranking ? { rank: 3, rankedCount: 24 } : {}),
      },
      {
        detailId: 2,
        gradeTypeId: T2,
        gradeTypeTitle: titles.term2,
        position: 2,
        percentage: null,
        marksSum: 99,
        scaledAverage: 9.9,
        passed: false,
        displayAverage: "9.90",
        appreciation: termTwoAppreciation,
        ...(ranking ? { rank: 18, rankedCount: 24 } : {}),
      },
    ],
    cells,
    coefficientsTotal: 200,
    cardSettings: options.settings,
    absenceDays: options.settings.visibility.absenceDays ? 3 : undefined,
  };
}
