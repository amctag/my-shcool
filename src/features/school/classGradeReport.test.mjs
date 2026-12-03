import assert from "node:assert/strict";
import test from "node:test";
import {
  CLASS_REPORT_LABELS,
  buildClassReportSheet,
  chunkReportColumns,
  filterAndSortStudents,
  normalizeSearch,
  reportColumns,
} from "./gradeCardPresentation.ts";

const course = (classCourseId, courseId, courseTitle, coefficient, parentClassCourseId = null) => ({
  classCourseId,
  courseId,
  courseTitle,
  coefficient,
  parentClassCourseId,
  isParent: false,
  componentAllocationIncomplete: false,
});

/** Backend report fixture: Arabic and French parents plus four standalones. */
function report() {
  const courses = [
    course(10, 1, "اللغة العربية", 60),
    course(20, 2, "اللغة الفرنسية", 60),
    course(30, 3, "الرياضيات", 30),
    course(40, 4, "علوم الحياة", 20),
    course(50, 5, "التربية الدينية", 20),
    course(60, 6, "الرياضة", 10),
    course(11, 11, "قراءة", 20, 10),
    course(12, 12, "قواعد وإملاء", 20, 10),
    course(13, 13, "نص وتعبير", 20, 10),
    course(21, 21, "Lecture", 20, 20),
    course(22, 22, "Grammaire et Dictée", 20, 20),
    course(23, 23, "Expression Écrite", 20, 20),
  ].map((c) => ({ ...c, isParent: c.classCourseId === 10 || c.classCourseId === 20 }));
  const scores = { 1: 47, 2: 51, 3: 16, 4: 18, 5: 13, 6: 7, 11: 12, 12: 17, 13: 18, 21: 16, 22: 20, 23: 15 };
  const cells = (overrides = {}) =>
    Object.fromEntries(
      courses.map((c) => {
        const score = c.courseId in overrides ? overrides[c.courseId] : scores[c.courseId];
        return [String(c.courseId), { score, maxGrade: c.coefficient, display: score == null ? null : score.toFixed(2), calculated: c.courseId <= 2, incomplete: false }];
      }),
    );
  const student = (registrationId, studentName, extra) => ({
    registrationId,
    studentId: registrationId + 100,
    studentName,
    cells: cells(),
    marksSum: 152,
    scaledAverage: 15.2,
    displayAverage: "15.20",
    result: "passed",
    appreciation: null,
    rank: 1,
    hasHierarchyConflict: false,
    ...extra,
  });
  return {
    school: { id: 1, name: "مدرسة النور", logo: null },
    year: { id: 1, title: "2026-2027" },
    class: { id: 5, name: "الخامس" },
    section: { id: 9, title: "أ" },
    gradeForm: { id: 1, title: "Card", direction: "rtl", gradeFormatId: 1, average: 20, minimum: 10 },
    periods: [],
    selected: { gradeTypeId: 70, title: "الفصل الأول", periodGradeTypeId: 70, periodTitle: "الفصل الأول" },
    courses,
    coefficientsTotal: 200,
    students: [
      student(1, "أمل خليل"),
      student(2, "باسل منصور", { marksSum: 90, scaledAverage: 9, displayAverage: "9.00", result: "failed", rank: 2 }),
      student(3, "كارلا حداد", { marksSum: null, scaledAverage: null, displayAverage: null, result: "incomplete", rank: null, cells: cells({ 13: null, 1: null }) }),
      student(4, "إياد سليم", { rank: 1 }),
      student(5, "دينا عمر", { marksSum: 0, scaledAverage: 0, displayAverage: "0.00", result: "failed", rank: 3, cells: cells({ 3: 0 }) }),
    ],
    summary: { totalStudents: 5, passed: 2, failed: 2, incomplete: 1, passRate: 50 },
  };
}

test("orders columns component-first with each parent subtotal after its components", () => {
  const columns = reportColumns(report().courses);
  assert.deepEqual(
    columns.map((c) => c.course.classCourseId),
    [11, 12, 13, 10, 21, 22, 23, 20, 30, 40, 50, 60],
  );
  assert.deepEqual(columns.filter((c) => c.isParent).map((c) => c.course.classCourseId), [10, 20]);
  assert.equal(columns.find((c) => c.course.classCourseId === 11).parentTitle, "اللغة العربية");
});

test("never splits a parent group across print pages", () => {
  const pages = chunkReportColumns(report().courses, 6);
  assert.deepEqual(
    pages.map((page) => page.map((c) => c.course.classCourseId)),
    [[11, 12, 13, 10], [21, 22, 23, 20, 30, 40], [50, 60]],
  );
  // Every column appears exactly once.
  assert.equal(pages.flat().length, 12);
  assert.deepEqual(chunkReportColumns(report().courses, 50).length, 1);
  assert.deepEqual(chunkReportColumns([], 10), [[]]);
});

test("searches names forgivingly and filters by result", () => {
  const students = report().students;
  assert.equal(normalizeSearch("أمَل"), normalizeSearch("امل"));
  const found = filterAndSortStudents(students, { search: "امل", result: "all", sort: "name" });
  assert.deepEqual(found.map((s) => s.registrationId), [1]);
  const failed = filterAndSortStudents(students, { search: "", result: "failed", sort: "name" });
  assert.deepEqual(failed.map((s) => s.registrationId).sort(), [2, 5]);
  const byId = filterAndSortStudents(students, { search: "103", result: "all", sort: "name" });
  assert.deepEqual(byId.map((s) => s.registrationId), [3]);
});

test("sorts by rank, average and total with missing values last", () => {
  const students = report().students;
  const rank = filterAndSortStudents(students, { search: "", result: "all", sort: "rank" });
  assert.deepEqual(rank.map((s) => s.rank), [1, 1, 2, 3, null]);
  const average = filterAndSortStudents(students, { search: "", result: "all", sort: "average" });
  assert.deepEqual(average.map((s) => s.scaledAverage), [15.2, 15.2, 9, 0, null]);
  const total = filterAndSortStudents(students, { search: "", result: "all", sort: "total" });
  assert.equal(total.at(-1).marksSum, null);
  assert.equal(total.at(-2).marksSum, 0); // saved zero is a value, not missing
});

test("search, result filter and sort never change a student's rank", () => {
  const students = report().students;
  const rankOf = new Map(students.map((s) => [s.registrationId, s.rank]));
  const views = [
    { search: "", result: "failed", sort: "name" },
    { search: "امل", result: "all", sort: "rank" },
    { search: "105", result: "all", sort: "average" },
    { search: "", result: "passed", sort: "total" },
    { search: "", result: "incomplete", sort: "rank" },
  ];
  for (const view of views) {
    const shown = filterAndSortStudents(students, view);
    assert.ok(shown.length < students.length, `${JSON.stringify(view)} should narrow the list`);
    for (const student of shown) {
      assert.equal(student.rank, rankOf.get(student.registrationId));
    }
  }
  // A failed student filtered on their own keeps their class-wide rank.
  const [failedLast] = filterAndSortStudents(students, { search: "105", result: "all", sort: "name" });
  assert.equal(failedLast.rank, 3);
});

test("builds an Excel sheet with numeric grades, hierarchy headers, results and ranks", () => {
  const data = report();
  const { rows, merges } = buildClassReportSheet(data, data.students, CLASS_REPORT_LABELS.ar);
  const header = rows.findIndex((row) => row[0] === CLASS_REPORT_LABELS.ar.studentId);
  const [groupRow, titleRow, maxRow] = rows.slice(header, header + 3);
  // Component columns sit under their parent group; the parent column follows.
  assert.deepEqual(titleRow.slice(2, 6), ["قراءة", "قواعد وإملاء", "نص وتعبير", "اللغة العربية"]);
  assert.deepEqual(groupRow.slice(2, 6), ["اللغة العربية", "اللغة العربية", "اللغة العربية", "اللغة العربية"]);
  assert.ok(merges.some((m) => m.s.r === header && m.s.c === 2 && m.e.c === 5));
  assert.deepEqual(maxRow.slice(2, 6), [20, 20, 20, 60]);
  assert.equal(maxRow[14], 200);
  const amal = rows[header + 3];
  assert.deepEqual(amal.slice(0, 2), [101, "أمل خليل"]);
  assert.equal(typeof amal[2], "number");
  assert.equal(amal[5], 47);
  assert.equal(amal[9], 51);
  assert.deepEqual(amal.slice(14), [152, 15.2, "ناجح", 1]);
  const carla = rows[header + 5];
  assert.equal(carla[5], null); // withheld parent total stays empty, never 0
  assert.equal(carla[16], "غير مكتمل");
  const dina = rows[header + 7];
  assert.equal(dina[14], 0);
  assert.equal(dina[10], 0); // saved zero exported as 0
  // No columns are lost.
  assert.equal(titleRow.length, 2 + 12 + 4);
});

test("labels exist for Arabic, English and French", () => {
  for (const locale of ["ar", "en", "fr"]) {
    const labels = CLASS_REPORT_LABELS[locale];
    for (const key of ["title", "passed", "failed", "incomplete", "rank", "average"]) {
      assert.ok(labels[key], `${locale}.${key}`);
    }
  }
  assert.equal(CLASS_REPORT_LABELS.ar.title, "كشف علامات الصف");
  assert.equal(CLASS_REPORT_LABELS.fr.title, "Relevé des notes de la classe");
  assert.equal(CLASS_REPORT_LABELS.en.title, "Class Grade Report");
});

test("sorts names naturally so numbered names stay in order", () => {
  const base = report().students[0];
  const students = ["طالب 10", "طالب 2", "طالب 1"].map((studentName, i) => ({ ...base, registrationId: i + 1, studentName }));
  assert.deepEqual(
    filterAndSortStudents(students, { search: "", result: "all", sort: "name" }).map((s) => s.studentName),
    ["طالب 1", "طالب 2", "طالب 10"],
  );
});
