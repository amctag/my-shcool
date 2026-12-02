import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_GRADE_CARD_APPEARANCE,
  DEFAULT_GRADE_CARD_VISIBILITY,
  EMPTY_GRADE_CARD_LABELS,
  buildPreviewGradeCard,
  cardStyleVariables,
  defaultDraft,
  draftFromPresentation,
  draftToBody,
  isDraftDirty,
  safeImageUrl,
  validateDraft,
} from "./gradeCardSettings.ts";
import {
  CLASS_REPORT_LABELS,
  applyLabelOverrides,
  buildClassReportSheet,
  classReportLabels,
  classReportSummaryColumns,
} from "./gradeCardPresentation.ts";

const profile = { name: "Cedar Valley", logo: "https://cdn.example.test/logo.png", phone: "06", address: "Main street" };

function presentation(overrides = {}) {
  return {
    yearId: 7,
    source: "saved",
    header: defaultDraft(profile).header,
    labels: { ...EMPTY_GRADE_CARD_LABELS },
    appearance: { ...DEFAULT_GRADE_CARD_APPEARANCE },
    visibility: { ...DEFAULT_GRADE_CARD_VISIBILITY },
    footerText: "",
    ...overrides,
  };
}

function report(cardSettings) {
  return {
    school: { id: 1, name: "Cedar Valley", logo: null },
    year: { id: 7, title: "2026-2027" },
    class: { id: 1, name: "Grade 5" },
    section: { id: 1, title: "A" },
    gradeForm: { id: 1, title: "Card", direction: "rtl", gradeFormatId: 1, average: 20, minimum: 10 },
    cardSettings,
    periods: [],
    selected: { gradeTypeId: 1, title: "Term 1", periodGradeTypeId: 1, periodTitle: "Term 1" },
    courses: [
      { classCourseId: 10, courseId: 1, courseTitle: "Math", coefficient: 200, parentClassCourseId: null, isParent: false, componentAllocationIncomplete: false },
    ],
    coefficientsTotal: 200,
    students: [
      { registrationId: 1, studentId: 11, studentName: "Amal", cells: { 1: { score: 152, maxGrade: 200, display: "152.00", calculated: false, incomplete: false } }, marksSum: 152, scaledAverage: 15.2, displayAverage: "15.20", result: "passed", appreciation: null, rank: 1, hasHierarchyConflict: false },
    ],
    summary: { totalStudents: 1, passed: 1, failed: 0, incomplete: 0, passRate: 100 },
  };
}

test("colour variables accept only hex values and fall back to the grade form background", () => {
  const vars = cardStyleVariables(
    presentation({
      appearance: {
        ...DEFAULT_GRADE_CARD_APPEARANCE,
        headerBackground: "#54D994",
        borderColor: "red;background:url(x)",
        textColor: "rgb(0,0,0)",
      },
    }),
    "#808080",
  );
  assert.equal(vars["--gc-header-bg"], "#54d994");
  assert.equal(vars["--gc-course-bg"], "#808080");
  assert.equal(vars["--gc-info-bg"], "#808080");
  assert.equal(vars["--gc-border"], undefined);
  assert.equal(vars["--gc-text"], undefined);
  assert.equal(vars["--gc-passed"], "#000000");
  assert.equal(vars["--gc-failed"], "#000000");
  assert.match(vars["--gc-subtotal-bg"], /^#[0-9a-f]{6}$/);

  // No custom colours and an unsafe grade form background: built-in palette.
  const plain = cardStyleVariables(presentation(), "blue; x: y");
  assert.equal(plain["--gc-header-bg"], undefined);
  assert.equal(plain["--gc-font-scale"], "1");
  assert.equal(plain["--gc-logo-size"], "72px");
});

test("font scale and logo size stay within printable limits", () => {
  const vars = cardStyleVariables(
    presentation({ appearance: { ...DEFAULT_GRADE_CARD_APPEARANCE, fontScale: 400, logoSize: 2 } }),
  );
  assert.equal(vars["--gc-font-scale"], "1.2");
  assert.equal(vars["--gc-logo-size"], "40px");
});

test("custom labels override built-in labels; empty ones keep the card language", () => {
  const builtIn = { passed: "ناجح", failed: "راسب", average: "المعدل" };
  const labels = applyLabelOverrides(
    builtIn,
    { ...EMPTY_GRADE_CARD_LABELS, passed: "  Admis ", average: "" },
    { passed: "passed", failed: "failed", average: "average" },
  );
  assert.deepEqual(labels, { passed: "Admis", failed: "راسب", average: "المعدل" });
});

test("class report labels and summary columns follow saved settings only", () => {
  const settings = presentation({
    labels: { ...EMPTY_GRADE_CARD_LABELS, ranking: "Rang", failed: "Ajourné" },
    visibility: { ...DEFAULT_GRADE_CARD_VISIBILITY, ranking: false, average: false },
  });
  const labels = classReportLabels("fr", settings);
  assert.equal(labels.rank, "Rang");
  assert.equal(labels.failed, "Ajourné");
  assert.equal(labels.title, CLASS_REPORT_LABELS.fr.title);

  // Defaults (nothing saved): the report keeps its original columns.
  assert.deepEqual(classReportSummaryColumns(report(presentation({ source: "default" }))), [
    "total",
    "average",
    "result",
    "rank",
  ]);
  assert.deepEqual(classReportSummaryColumns(report(settings)), ["total", "result"]);
});

test("Excel sheet uses custom labels, hides hidden summary columns and keeps numbers numeric", () => {
  const settings = presentation({
    header: { ...defaultDraft(profile).header, rightSchoolName: "مدرسة وادي الأرز" },
    labels: { ...EMPTY_GRADE_CARD_LABELS, passed: "Admis", totalGrades: "Somme" },
    visibility: { ...DEFAULT_GRADE_CARD_VISIBILITY, ranking: false },
  });
  const data = report(settings);
  const labels = classReportLabels("fr", settings);
  const { rows } = buildClassReportSheet(data, data.students, labels);
  assert.equal(rows[1][0], `${labels.school}: Cedar Valley — مدرسة وادي الأرز`);
  const titleRow = rows.find((row) => row.includes("Somme"));
  assert.ok(titleRow);
  assert.ok(!titleRow.includes(labels.rank));
  const last = rows.at(-1);
  assert.deepEqual(last, [11, "Amal", 152, 152, 15.2, "Admis"]);
});

test("validation flags unsafe text, bad colours and out-of-range sizes", () => {
  const draft = defaultDraft(profile);
  assert.deepEqual(validateDraft(draft), {});
  const errors = validateDraft({
    ...draft,
    header: { ...draft.header, slogan: "<b>x</b>" },
    labels: { ...draft.labels, passed: "x".repeat(101) },
    appearance: { ...draft.appearance, passedColor: "green", fontScale: 200 },
  });
  assert.deepEqual(Object.keys(errors).sort(), [
    "appearance.fontScale",
    "appearance.passedColor",
    "labels.passed",
    "slogan",
  ]);
});

test("unsaved-change detection and save body", () => {
  const baseline = draftFromPresentation(presentation());
  const edited = { ...baseline, footerText: "Merci" };
  assert.equal(isDraftDirty(baseline, baseline), false);
  assert.equal(isDraftDirty(edited, baseline), true);
  const body = draftToBody(edited);
  assert.equal(body.footerText, "Merci");
  assert.equal(body.leftSchoolName, "Cedar Valley");
  assert.equal("yearId" in body, false);
});

test("defaults take the header from the school profile and refuse unsafe logos", () => {
  const draft = defaultDraft({ ...profile, logo: "javascript:alert(1)" });
  assert.equal(draft.header.leftSchoolName, "Cedar Valley");
  assert.equal(draft.header.logoUrl, null);
  assert.equal(safeImageUrl("https://cdn.example.test/a.png"), "https://cdn.example.test/a.png");
  assert.equal(safeImageUrl('https://x.test/a.png" onerror="1'), null);
});

test("preview card is fictional and shows 152/200 = 15.20 passed with parent after components", () => {
  const settings = presentation({
    visibility: { ...DEFAULT_GRADE_CARD_VISIBILITY, ranking: true, absenceDays: true },
  });
  const card = buildPreviewGradeCard({
    settings,
    direction: "ltr",
    tableFormat: "grade_on_top",
    yearTitle: "2026-2027",
  });
  assert.match(card.student.studentName, /preview/i);
  assert.deepEqual(
    [card.gradeTypes[0].marksSum, card.gradeTypes[0].displayAverage, card.gradeTypes[0].passed],
    [152, "15.20", true],
  );
  assert.equal(card.gradeTypes[0].rank, 3);
  assert.equal(card.absenceDays, 3);
  assert.equal(card.cardSettings, settings);
  const parent = card.courses.find((course) => course.courseId === 10);
  const children = card.courses.filter((course) => course.parentClassCourseId === 10);
  assert.equal(children.length, 2);
  assert.equal(children.reduce((sum, course) => sum + course.coefficient, 0), parent.coefficient);

  const hidden = buildPreviewGradeCard({ settings: presentation(), direction: "rtl", tableFormat: "course_on_top", yearTitle: "" });
  assert.equal(hidden.gradeTypes[0].rank, undefined);
  assert.equal(hidden.absenceDays, undefined);
});

test("every fixed card label has exactly one input in the Labels tab", async () => {
  const { GRADE_CARD_LABEL_FIELDS, GRADE_CARD_LABEL_KEYS } = await import("./gradeCardSettings.ts");
  const keys = GRADE_CARD_LABEL_FIELDS.flatMap((group) => group.fields.map((field) => field.key));
  assert.equal(new Set(keys).size, keys.length, "no duplicate inputs");
  assert.deepEqual([...keys].sort(), [...GRADE_CARD_LABEL_KEYS, "cardTitle"].sort());
  const names = GRADE_CARD_LABEL_FIELDS.flatMap((group) => group.fields.map((field) => field.name));
  for (const name of [
    "Grade card title", "Student name", "Student number", "Class & section", "Academic year",
    "Issue date", "Course", "Max mark", "Marks sum", "Average", "Result", "Passed", "Failed",
    "Incomplete", "Ranking", "Appreciation", "Absence days", "Notice", "Parent signature",
    "School signature", "Assessment (courses-as-columns heading)",
  ]) {
    assert.ok(names.includes(name), name);
  }
});

test("saved direction and orientation override the Grade Form; default keeps it", async () => {
  const { resolveCardLayout } = await import("./gradeCardSettings.ts");
  const form = { direction: "rtl", tableFormat: "course_on_top" };
  assert.deepEqual(resolveCardLayout(presentation(), form), {
    direction: "rtl",
    tableFormat: "course_on_top",
  });
  assert.deepEqual(resolveCardLayout(undefined, { direction: "ltr", tableFormat: "grade_on_top" }), {
    direction: "ltr",
    tableFormat: "grade_on_top",
  });
  const saved = presentation({
    appearance: { ...DEFAULT_GRADE_CARD_APPEARANCE, direction: "ltr", tableOrientation: "grade_on_top" },
  });
  assert.deepEqual(resolveCardLayout(saved, form), { direction: "ltr", tableFormat: "grade_on_top" });
  // Labels are independent of direction.
  const labelled = presentation({
    labels: { ...EMPTY_GRADE_CARD_LABELS, studentName: "اسم الطالب" },
    appearance: { ...DEFAULT_GRADE_CARD_APPEARANCE, direction: "ltr" },
  });
  assert.equal(resolveCardLayout(labelled, form).direction, "ltr");
  assert.equal(labelled.labels.studentName, "اسم الطالب");
  // Unknown stored values fall back to the Grade Form.
  const odd = presentation({
    appearance: { ...DEFAULT_GRADE_CARD_APPEARANCE, direction: "up", tableOrientation: "diagonal" },
  });
  assert.deepEqual(resolveCardLayout(odd, form), { direction: "rtl", tableFormat: "course_on_top" });
});

test("signature boxes are shown by default; the preview follows the saved layout", () => {
  assert.equal(DEFAULT_GRADE_CARD_VISIBILITY.parentSignature, true);
  assert.equal(DEFAULT_GRADE_CARD_VISIBILITY.schoolSignature, true);
  assert.equal(DEFAULT_GRADE_CARD_VISIBILITY.signatureBoxes, true);
  assert.equal(defaultDraft(profile).appearance.direction, "form");
  const card = buildPreviewGradeCard({
    settings: presentation(),
    direction: "ltr",
    tableFormat: "course_on_top",
    yearTitle: "2026-2027",
  });
  assert.deepEqual([card.gradeForm.direction, card.gradeForm.tableFormat], ["ltr", "course_on_top"]);
});
