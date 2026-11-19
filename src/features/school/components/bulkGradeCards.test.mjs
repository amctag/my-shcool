import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchAllFilteredRegistrations,
  loadGradeCards,
} from "./bulkGradeCards.ts";

function registration(id) {
  return {
    id,
    studentId: id + 100,
    studentName: `Student ${id}`,
    classId: 6,
    className: "Grade 6",
    classLevel: 6,
    sectionId: 1,
    sectionTitle: "Section 1",
    yearId: 2026,
    yearTitle: "2026/2027",
    createdAt: "2026-09-01T00:00:00.000Z",
  };
}

function page(items, currentPage, totalPages, total) {
  return {
    items,
    pagination: {
      page: currentPage,
      limit: 100,
      total,
      totalPages,
    },
  };
}

function gradeCard(item) {
  return {
    student: {
      registrationId: item.id,
      studentId: item.studentId,
      studentName: item.studentName,
      classId: item.classId,
      className: item.className,
      sectionId: item.sectionId,
      sectionTitle: item.sectionTitle,
      yearId: item.yearId,
      yearTitle: item.yearTitle,
    },
    gradeForm: null,
    courses: [],
    gradeTypes: [],
    cells: {},
  };
}

test("fetches every registration page and removes duplicate boundary records", async () => {
  const requestedPages = [];
  const result = await fetchAllFilteredRegistrations(async (pageNumber) => {
    requestedPages.push(pageNumber);
    return pageNumber === 1
      ? page([registration(1), registration(2)], 1, 2, 3)
      : page([registration(2), registration(3)], 2, 2, 3);
  });

  assert.deepEqual(requestedPages, [1, 2]);
  assert.deepEqual(
    result.map((item) => item.id),
    [1, 2, 3],
  );
});

test("rejects a registration list whose unique count differs from the filtered total", async () => {
  await assert.rejects(
    fetchAllFilteredRegistrations(async () =>
      page([registration(1), registration(1)], 1, 1, 2),
    ),
    /Expected 2 filtered students but received 1 unique students/,
  );
});

test("loads cards with bounded concurrency and preserves named failures", async () => {
  const items = [1, 2, 3, 4, 5].map(registration);
  let active = 0;
  let maximumActive = 0;

  const result = await loadGradeCards(
    items,
    async (item) => {
      active += 1;
      maximumActive = Math.max(maximumActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      if (item.id === 3) {
        throw new Error("Grade service unavailable");
      }
      return gradeCard(item);
    },
    2,
  );

  assert.equal(maximumActive, 2);
  assert.deepEqual([...result.loaded.keys()], [1, 2, 4, 5]);
  assert.equal(result.failed.length, 1);
  assert.equal(result.failed[0]?.registration.studentName, "Student 3");
  assert.equal(result.failed[0]?.message, "Grade service unavailable");
});

test("loads only the registrations supplied for a targeted retry", async () => {
  const attempted = [];
  const failedOnly = [registration(2), registration(4)];

  const result = await loadGradeCards(failedOnly, async (item) => {
    attempted.push(item.id);
    return gradeCard(item);
  });

  assert.deepEqual(attempted, [2, 4]);
  assert.deepEqual([...result.loaded.keys()], [2, 4]);
  assert.deepEqual(result.failed, []);
});
