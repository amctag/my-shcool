import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGradeCardRows,
  buildGradeCardTypeViews,
  formatMarkValue,
  formatScoreValue,
  gradeCardMaxTotal,
  hasIncompleteParent,
  hasAllocationIncompleteParent,
  buildGradeCardGroups,
  isCalculatedSubtotal,
  gradeTypeResult,
  resolveGradeCardLocale,
  GRADE_CARD_RESULT_LABELS,
} from "./gradeCardPresentation.ts";

/**
 * Mirrors the backend grade-card fixture from the regression brief:
 * Arabic 47/60, French 51/60, Mathematics 16/30, Life Sciences 18/20,
 * Religion 13/20, Sports 7/10. Overall max 200, marks 152, average 15.20/20.
 * The six Arabic/French components must stay visible but never count twice.
 */
function fixture() {
  return {
    coefficientsTotal: 200,
    gradeTypes: [
      {
        detailId: 1,
        gradeTypeId: 1,
        gradeTypeTitle: "Annual",
        marksSum: 152,
        scaledAverage: 15.2,
        displayAverage: "15.20",
        passed: true,
      },
    ],
    courses: [
      { classCourseId: 10, courseId: 100, courseTitle: "Arabic", parentClassCourseId: null, coefficient: 60, marksSum: 47 },
      { classCourseId: 20, courseId: 200, courseTitle: "French", parentClassCourseId: null, coefficient: 60, marksSum: 51 },
      { classCourseId: 30, courseId: 300, courseTitle: "Mathematics", parentClassCourseId: null, coefficient: 30, marksSum: 16 },
      { classCourseId: 40, courseId: 400, courseTitle: "Life Sciences", parentClassCourseId: null, coefficient: 20, marksSum: 18 },
      { classCourseId: 50, courseId: 500, courseTitle: "Religion", parentClassCourseId: null, coefficient: 20, marksSum: 13 },
      { classCourseId: 60, courseId: 600, courseTitle: "Sports", parentClassCourseId: null, coefficient: 10, marksSum: 7 },
      { classCourseId: 11, courseId: 101, courseTitle: "Reading", parentClassCourseId: 10, coefficient: 20, marksSum: 16 },
      { classCourseId: 12, courseId: 102, courseTitle: "Grammar", parentClassCourseId: 10, coefficient: 20, marksSum: 15.5 },
      { classCourseId: 13, courseId: 103, courseTitle: "Text", parentClassCourseId: 10, coefficient: 20, marksSum: 15.5 },
      { classCourseId: 21, courseId: 201, courseTitle: "Listening", parentClassCourseId: 20, coefficient: 20, marksSum: 17 },
      { classCourseId: 22, courseId: 202, courseTitle: "Speaking", parentClassCourseId: 20, coefficient: 20, marksSum: 17 },
      { classCourseId: 23, courseId: 203, courseTitle: "Writing", parentClassCourseId: 20, coefficient: 20, marksSum: 17 },
    ],
  };
}

test("lists each parent after all of its components, keeping every component visible", () => {
  const { courses } = fixture();
  const rows = buildGradeCardRows(courses);

  assert.equal(rows.length, 12);
  assert.equal(new Set(rows.map((row) => row.course.classCourseId)).size, 12);
  assert.equal(rows.filter((row) => row.depth === 0).length, 6);
  assert.equal(rows.filter((row) => row.depth === 1).length, 6);

  const ids = rows.map((row) => row.course.classCourseId);
  assert.deepEqual(ids, [11, 12, 13, 10, 21, 22, 23, 20, 30, 40, 50, 60]);

  for (const row of rows) {
    if (row.depth === 0) {
      assert.equal(row.parentTitle, null);
    } else {
      assert.ok(row.parentTitle);
      assert.equal(row.parentMissing, false);
    }
  }
});

test("uses the backend maximum and never counts component coefficients twice", () => {
  const { courses, coefficientsTotal } = fixture();
  const rows = buildGradeCardRows(courses);

  assert.equal(gradeCardMaxTotal(rows, coefficientsTotal), 200);
  // Fallback (older responses without coefficientsTotal) still excludes children.
  assert.equal(gradeCardMaxTotal(rows, undefined), 200);
  // A naive sum of every course would double count: 200 + 120 = 320.
  assert.equal(
    courses.reduce((sum, course) => sum + course.coefficient, 0),
    320,
  );
  assert.equal(
    rows
      .filter((row) => row.depth === 0)
      .reduce((sum, row) => sum + Number(row.course.marksSum), 0),
    152,
  );
});

test("passes backend grade-type totals and averages through unchanged", () => {
  const { gradeTypes, coefficientsTotal } = fixture();
  const views = buildGradeCardTypeViews(gradeTypes, coefficientsTotal);

  assert.deepEqual(views, [
    {
      detailId: 1,
      gradeTypeId: 1,
      title: "Annual",
      marksSum: 152,
      max: 200,
      displayAverage: "15.20",
      appreciation: null,
      result: "passed",
      rank: null,
    },
  ]);
});

test("renders each fixture course mark against its backend maximum", () => {
  const rows = buildGradeCardRows(fixture().courses);
  const value = (id) => {
    const row = rows.find((candidate) => candidate.course.classCourseId === id);
    return [
      formatScoreValue(row.course.marksSum),
      formatMarkValue(row.course.coefficient),
    ];
  };

  assert.deepEqual(value(10), ["47.00", "60"]);
  assert.deepEqual(value(20), ["51.00", "60"]);
  assert.deepEqual(value(30), ["16.00", "30"]);
  assert.deepEqual(value(40), ["18.00", "20"]);
  assert.deepEqual(value(50), ["13.00", "20"]);
  assert.deepEqual(value(60), ["7.00", "10"]);

  const reading = rows.find((row) => row.course.classCourseId === 11);
  assert.equal(reading.depth, 1);
  assert.equal(reading.parentTitle, "Arabic");
  assert.equal(reading.isParent, false);
});

test("flags an incomplete parent and never renders a missing grade as zero", () => {
  const { courses } = fixture();
  const incomplete = courses.map((course) =>
    course.classCourseId === 10 ? { ...course, marksSum: null } : course,
  );
  const rows = buildGradeCardRows(incomplete);

  const arabic = rows.find((row) => row.course.classCourseId === 10);
  assert.equal(arabic.isParent, true);
  assert.equal(arabic.incomplete, true);
  assert.equal(hasIncompleteParent(rows), true);

  assert.equal(formatScoreValue(null), "");
  assert.equal(formatScoreValue(undefined), "");
  assert.equal(formatScoreValue(0), "0.00");
  assert.equal(formatScoreValue(15.5), "15.50");
  assert.equal(formatMarkValue(60), "60");
  assert.equal(formatMarkValue(15.2), "15.20");
});

test("leaves classes without parents unchanged and never flags them incomplete", () => {
  const rows = buildGradeCardRows([
    { classCourseId: 1, courseId: 10, courseTitle: "Arabic", parentClassCourseId: null, coefficient: 60, marksSum: 47 },
    { classCourseId: 2, courseId: 20, courseTitle: "Math", parentClassCourseId: null, coefficient: 30, marksSum: 16 },
  ]);

  assert.deepEqual(
    rows.map((row) => [row.course.courseTitle, row.depth, row.isParent, row.incomplete]),
    [
      ["Arabic", 0, false, false],
      ["Math", 0, false, false],
    ],
  );
});

test("uses the backend componentsIncomplete flag instead of guessing from empty totals", () => {
  const parent = (componentsIncomplete) => ({
    classCourseId: 100,
    courseId: 1,
    courseTitle: "Arabic",
    parentClassCourseId: null,
    coefficient: 60,
    marksSum: null,
    componentsIncomplete,
  });
  const child = {
    classCourseId: 101,
    courseId: 11,
    courseTitle: "Reading",
    parentClassCourseId: 100,
    coefficient: 20,
    marksSum: null,
  };

  // Nothing entered yet: empty, not "incomplete".
  const parentRow = (flag) =>
    buildGradeCardRows([parent(flag), child]).find((row) => row.isParent);
  assert.equal(parentRow(false).incomplete, false);
  // Partially entered or unpublished components: incomplete.
  assert.equal(parentRow(true).incomplete, true);
  // Older API without the flag keeps the previous inference.
  assert.equal(parentRow(undefined).incomplete, true);
});

test("flags a partially allocated parent separately and never invents its total", () => {
  const rows = buildGradeCardRows([
    { classCourseId: 100, courseId: 1, courseTitle: "Arabic", parentClassCourseId: null, coefficient: 60, marksSum: null, componentsIncomplete: true, componentAllocationIncomplete: true },
    { classCourseId: 101, courseId: 11, courseTitle: "Reading", parentClassCourseId: 100, coefficient: 20, marksSum: 12 },
    { classCourseId: 102, courseId: 12, courseTitle: "Grammar", parentClassCourseId: 100, coefficient: 20, marksSum: 17 },
    { classCourseId: 200, courseId: 2, courseTitle: "French", parentClassCourseId: null, coefficient: 60, marksSum: 51, componentsIncomplete: false, componentAllocationIncomplete: false },
    { classCourseId: 201, courseId: 21, courseTitle: "Lecture", parentClassCourseId: 200, coefficient: 60, marksSum: 51 },
  ]);
  const arabic = rows.find((row) => row.course.courseId === 1);
  const french = rows.find((row) => row.course.courseId === 2);
  assert.equal(arabic.allocationIncomplete, true);
  assert.equal(arabic.incomplete, true);
  assert.equal(arabic.course.marksSum, null);
  assert.equal(french.allocationIncomplete, false);
  assert.equal(hasAllocationIncompleteParent(rows), true);
  assert.equal(hasAllocationIncompleteParent([french]), false);
});

test("groups components with their parent subtotal for print, standalones alone", () => {
  const groups = buildGradeCardGroups(buildGradeCardRows(fixture().courses));
  assert.deepEqual(
    groups.map((group) => group.rows.map((row) => row.course.classCourseId)),
    [[11, 12, 13, 10], [21, 22, 23, 20], [30], [40], [50], [60]],
  );
  assert.deepEqual(groups.map((group) => group.isParentGroup), [true, true, false, false, false, false]);
  // Each course appears exactly once across groups.
  assert.equal(groups.flatMap((group) => group.rows).length, 12);
});

test("marks only component-calculated parent values as subtotals", () => {
  const rows = buildGradeCardRows(fixture().courses);
  const arabic = rows.find((row) => row.course.classCourseId === 10);
  const reading = rows.find((row) => row.course.classCourseId === 11);
  const calculated = { "100-1": { score: 47, calculated: true } };
  const direct = { "100-1": { score: 50 } };
  assert.equal(isCalculatedSubtotal(arabic, calculated, [1]), true);
  assert.equal(isCalculatedSubtotal(arabic, direct, [1]), false);
  assert.equal(isCalculatedSubtotal(reading, calculated, [1]), false);
});

test("derives Passed / Failed / Incomplete from the backend comparison", () => {
  // 15.20 against minimum 10 -> backend passed=true; against 16 -> false.
  assert.equal(gradeTypeResult({ passed: true, scaledAverage: 15.2 }), "passed");
  assert.equal(gradeTypeResult({ passed: false, scaledAverage: 15.2 }), "failed");
  assert.equal(gradeTypeResult({ passed: false, scaledAverage: 0 }), "failed");
  assert.equal(gradeTypeResult({ passed: null, scaledAverage: null }), "incomplete");
  assert.equal(gradeTypeResult({ passed: true, scaledAverage: null }), "incomplete");
  assert.equal(gradeTypeResult({}), "incomplete");
});

test("provides Arabic, English and French result labels", () => {
  assert.equal(resolveGradeCardLocale("rtl", "fr-FR"), "ar");
  assert.equal(resolveGradeCardLocale("ltr", "fr-FR"), "fr");
  assert.equal(resolveGradeCardLocale("ltr", "en-US"), "en");
  assert.equal(resolveGradeCardLocale(null, undefined), "en");
  for (const locale of ["ar", "en", "fr"]) {
    const labels = GRADE_CARD_RESULT_LABELS[locale];
    assert.ok(labels.result && labels.passed && labels.failed && labels.incomplete);
  }
});

test("keeps several independent parent groups and standalone courses in configured order", () => {
  const rows = buildGradeCardRows([
    { classCourseId: 1, courseId: 1, courseTitle: "Math", parentClassCourseId: null, coefficient: 30, marksSum: 0 },
    { classCourseId: 2, courseId: 2, courseTitle: "Science", parentClassCourseId: null, coefficient: 40, marksSum: null },
    { classCourseId: 3, courseId: 3, courseTitle: "Art", parentClassCourseId: null, coefficient: 10, marksSum: 9 },
    { classCourseId: 4, courseId: 4, courseTitle: "History", parentClassCourseId: null, coefficient: 20, marksSum: 14 },
    { classCourseId: 21, courseId: 21, courseTitle: "Physics", parentClassCourseId: 2, coefficient: 20, marksSum: 0 },
    { classCourseId: 22, courseId: 22, courseTitle: "Biology", parentClassCourseId: 2, coefficient: 20, marksSum: 12 },
    { classCourseId: 41, courseId: 41, courseTitle: "Geography", parentClassCourseId: 4, coefficient: 20, marksSum: 14 },
  ]);
  assert.deepEqual(
    rows.map((row) => row.course.courseTitle),
    ["Math", "Physics", "Biology", "Science", "Art", "Geography", "History"],
  );
  // Saved zero stays a real value, never blank.
  assert.equal(rows[0].course.marksSum, 0);
  assert.equal(formatScoreValue(0), "0.00");
});
