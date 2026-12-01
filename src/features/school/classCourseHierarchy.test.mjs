import assert from "node:assert/strict";
import test from "node:test";
import {
  buildParentOptions,
  parentAllocationStatus,
  courseOptionsWithHierarchy,
  formatCoefficient,
  groupClassCourses,
} from "./classCourseHierarchy.ts";

function course(overrides) {
  return {
    id: 0,
    courseTitle: "Course",
    parentClassCourseId: null,
    coefficient: 1,
    childCoefficientTotal: 0,
    status: true,
    ...overrides,
  };
}

test("places each component directly under its parent without duplicates", () => {
  const items = [
    course({ id: 4, courseTitle: "Reading", parentClassCourseId: 1, parentCourseTitle: "Arabic" }),
    course({ id: 1, courseTitle: "Arabic", coefficient: 60, childCoefficientTotal: 40 }),
    course({ id: 2, courseTitle: "Mathematics", coefficient: 30 }),
    course({ id: 3, courseTitle: "Grammar", parentClassCourseId: 1, parentCourseTitle: "Arabic" }),
  ];

  const rows = groupClassCourses(items);

  assert.deepEqual(
    rows.map((row) => row.item.id),
    [1, 4, 3, 2],
  );
  assert.deepEqual(
    rows.map((row) => row.depth),
    [0, 1, 1, 0],
  );
  assert.deepEqual(
    rows.map((row) => row.isParent),
    [true, false, false, false],
  );
  assert.equal(new Set(rows.map((row) => row.item.id)).size, rows.length);
});

test("keeps a filtered component visible and labels its missing parent", () => {
  const rows = groupClassCourses([
    course({
      id: 5,
      courseTitle: "Reading",
      parentClassCourseId: 99,
      parentCourseTitle: "Arabic",
    }),
  ]);

  assert.equal(rows.length, 1);
  assert.equal(rows[0].depth, 1);
  assert.equal(rows[0].parentMissing, true);
  assert.equal(rows[0].parentTitle, "Arabic");
});

test("leaves classes without hierarchy in their original order", () => {
  const items = [
    course({ id: 3, courseTitle: "Sport" }),
    course({ id: 1, courseTitle: "Arabic" }),
    course({ id: 2, courseTitle: "Mathematics" }),
  ];

  const rows = groupClassCourses(items);
  assert.deepEqual(
    rows.map((row) => row.item.id),
    [3, 1, 2],
  );
  assert.ok(rows.every((row) => row.depth === 0 && row.isParent === false));
});

test("does not count the edited component twice in parent capacity", () => {
  const parents = [
    course({ id: 1, courseTitle: "Arabic", coefficient: 60, childCoefficientTotal: 40 }),
    course({ id: 2, courseTitle: "French", coefficient: 60, childCoefficientTotal: 0 }),
    course({ id: 3, courseTitle: "Retired", coefficient: 20, status: false }),
    course({ id: 7, courseTitle: "Reading", parentClassCourseId: 1, coefficient: 20 }),
  ];

  const options = buildParentOptions(parents, {
    id: 7,
    coefficient: 20,
    parentClassCourseId: 1,
    childCoefficientTotal: 0,
  });

  assert.deepEqual(
    options.map((option) => option.id),
    [1, 2],
  );
  const arabic = options.find((option) => option.id === 1);
  assert.equal(arabic.allocated, 20);
  assert.equal(arabic.remaining, 40);
  assert.equal(arabic.isCurrentParent, true);
  assert.equal(arabic.fits, true);
});

test("allocates the parent's free capacity for a new component", () => {
  const parents = [
    course({ id: 1, courseTitle: "Arabic", coefficient: 60, childCoefficientTotal: 40 }),
    course({ id: 2, courseTitle: "French", coefficient: 60 }),
  ];

  const fits = buildParentOptions(parents, { coefficient: 15 });
  assert.deepEqual(
    fits.map((option) => [option.id, option.allocated, option.remaining, option.fits]),
    [
      [1, 40, 20, true],
      [2, 0, 60, true],
    ],
  );

  const overflows = buildParentOptions(parents, { coefficient: 25 });
  assert.equal(overflows[0].remaining, 20);
  assert.equal(overflows[0].fits, false);
});

test("excludes the row itself and never offers a component as a parent", () => {
  const items = [
    course({ id: 1, courseTitle: "Arabic", coefficient: 60 }),
    course({ id: 2, courseTitle: "French", coefficient: 60 }),
    course({ id: 3, courseTitle: "Reading", parentClassCourseId: 1 }),
  ];

  const options = buildParentOptions(items, {
    id: 2,
    coefficient: 60,
    parentClassCourseId: null,
  });
  assert.deepEqual(
    options.map((option) => option.id),
    [1],
  );
});

test("does not let a course with components become a component itself", () => {
  const items = [
    course({ id: 1, courseTitle: "Arabic", coefficient: 60 }),
    course({ id: 2, courseTitle: "French", coefficient: 60 }),
    course({ id: 3, courseTitle: "Reading", parentClassCourseId: 1 }),
  ];

  assert.deepEqual(
    buildParentOptions(items, {
      id: 1,
      coefficient: 60,
      parentClassCourseId: null,
      childCoefficientTotal: 20,
    }),
    [],
  );
});


test("keeps an inactive parent so an existing relationship still loads", () => {
  const items = [
    course({ id: 1, courseTitle: "Arabic", coefficient: 60 }),
    course({ id: 3, courseTitle: "Retired", coefficient: 20, status: false }),
    course({ id: 7, courseTitle: "Reading", parentClassCourseId: 3, coefficient: 10 }),
  ];

  const options = buildParentOptions(items, {
    id: 7,
    coefficient: 10,
    parentClassCourseId: 3,
  });
  assert.deepEqual(
    options.map((option) => [option.id, option.status]),
    [
      [1, true],
      [3, false],
    ],
  );
});

test("marks a parent whose components are on another page", () => {
  const rows = groupClassCourses([
    course({
      id: 1,
      courseTitle: "Arabic",
      coefficient: 60,
      childCoefficientTotal: 40,
      remainingCoefficient: 20,
    }),
  ]);

  assert.equal(rows[0].depth, 0);
  assert.equal(rows[0].isParent, true);
  assert.equal(rows[0].parentMissing, false);
});

test("rounds coefficient values for display", () => {
  assert.equal(formatCoefficient(60), "60");
  assert.equal(formatCoefficient(15.2), "15.2");
  assert.equal(formatCoefficient(0.1 + 0.2), "0.3");
});

test("marks component options with their parent title in flat selects", () => {
  const items = [
    course({ id: 2, courseId: 22, courseTitle: "Mathematics", coefficient: 30 }),
    course({ id: 1, courseId: 11, courseTitle: "Arabic", coefficient: 60 }),
    course({ id: 3, courseId: 33, courseTitle: "Reading", parentClassCourseId: 1, coefficient: 20 }),
  ];

  assert.deepEqual(courseOptionsWithHierarchy(items), [
    { courseId: 22, label: "Mathematics", depth: 0 },
    { courseId: 11, label: "Arabic", depth: 0 },
    { courseId: 33, label: "↳ Reading — Arabic", depth: 1 },
  ]);
});


test("subtracts the saved component coefficient, not the one being typed", () => {
  const parents = [
    course({ id: 1, courseTitle: "Arabic", coefficient: 60, childCoefficientTotal: 60 }),
    course({ id: 2, courseTitle: "French", coefficient: 60, childCoefficientTotal: 40 }),
  ];

  // Reading is saved under Arabic with 20; the admin types 25.
  const raised = buildParentOptions(parents, {
    id: 7,
    coefficient: 25,
    parentClassCourseId: 1,
    savedParentClassCourseId: 1,
    savedCoefficient: 20,
  });
  const arabic = raised.find((option) => option.id === 1);
  assert.equal(arabic.allocated, 40);
  assert.equal(arabic.remaining, 20);
  assert.equal(arabic.fits, false); // backend would reject 40 + 25 > 60

  // Moving it to French: French is not its saved parent, so nothing is freed.
  const moved = buildParentOptions(parents, {
    id: 7,
    coefficient: 20,
    parentClassCourseId: 2,
    savedParentClassCourseId: 1,
    savedCoefficient: 20,
  });
  const french = moved.find((option) => option.id === 2);
  assert.equal(french.allocated, 40);
  assert.equal(french.isCurrentParent, false);
  assert.equal(french.fits, true);
});

test("reports parent allocation as none, incomplete or complete", () => {
  assert.equal(parentAllocationStatus({ coefficient: 60, childCoefficientTotal: 0 }), "none");
  assert.equal(parentAllocationStatus({ coefficient: 60, childCoefficientTotal: 40 }), "incomplete");
  assert.equal(parentAllocationStatus({ coefficient: 60, childCoefficientTotal: 60 }), "complete");
  assert.equal(parentAllocationStatus({ coefficient: 60.5, childCoefficientTotal: 60.49 }), "incomplete");
});
