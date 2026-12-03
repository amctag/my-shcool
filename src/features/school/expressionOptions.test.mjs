import assert from "node:assert/strict";
import test from "node:test";
import { EXPRESSION_HINT, EXPRESSION_REASON, buildExpressionChoices } from "./expressionOptions.ts";
import { filterChoices, normalizeOptionText } from "../../lib/optionSearch.ts";

function formTypes(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: 1000 + index,
    title: [`Contrôle ${index}`, `اختبار ${index}`, `Quiz ${index}`, `Évaluation ${index}`][index % 4],
    used: false,
    position: index + 1,
    isCalculated: index < 3,
    circular: false,
  }));
}

for (const count of [5, 20, 21, 50, 100]) {
  test(`every one of ${count} form grade types is offered, in form order`, () => {
    const items = formTypes(count);
    const choices = buildExpressionChoices(items, new Set());
    assert.equal(choices.length, count);
    assert.deepEqual(choices.map((c) => c.value), items.map((item) => item.id));
    assert.equal(choices.filter((c) => c.disabled).length, 0);
    // Items beyond any "first page" (20/25) are present and selectable.
    assert.ok(choices.at(-1).value === 1000 + count - 1 && !choices.at(-1).disabled);
  });
}

test("added and circular types stay visible but disabled, with the reason", () => {
  const items = formTypes(6);
  items[4].circular = true;
  const choices = buildExpressionChoices(items, new Set([1001]));
  assert.equal(choices.length, 6);
  assert.deepEqual(
    choices.filter((c) => c.disabled).map((c) => [c.value, c.reason]),
    [
      [1001, EXPRESSION_REASON.added],
      [1004, EXPRESSION_REASON.circular],
    ],
  );
  assert.equal(choices[0].hint, EXPRESSION_HINT.calculated);
  // Removing a type from the draft makes it selectable again.
  assert.equal(buildExpressionChoices(items, new Set()).find((c) => c.value === 1001).disabled, false);
});

test("search works in Arabic, French and English, ignoring accents and diacritics", () => {
  const choices = buildExpressionChoices(formTypes(100), new Set());
  assert.equal(filterChoices(choices, "").length, 100);
  assert.equal(filterChoices(choices, "evaluation").length, 25);
  assert.equal(filterChoices(choices, "ÉVALUATION 99").length, 1);
  assert.equal(filterChoices(choices, "اختبار").length, 25);
  assert.equal(filterChoices(choices, "إختبار 97").length, 1);
  assert.equal(filterChoices(choices, "quiz").length, 25);
  assert.deepEqual(filterChoices(choices, "QUIZ 98").map((c) => c.label), ["Quiz 98"]);
  assert.equal(normalizeOptionText("  Évaluation   مُذاكَرة  "), "evaluation مذاكره");
  assert.equal(filterChoices(choices, "nothing like this").length, 0);
});

test("catalogue types outside the form are offered; calculated ones without a formula are not", () => {
  const items = [
    { id: 1, title: "Term 2", used: false, isCalculated: true, circular: false, inForm: true, visibleColumn: true, calculatedOutsideForm: false },
    { id: 2, title: "Quiz (hidden row)", used: false, isCalculated: false, circular: false, inForm: true, visibleColumn: false, calculatedOutsideForm: false },
    { id: 3, title: "Oral test", used: false, isCalculated: false, circular: false, inForm: false, visibleColumn: false, calculatedOutsideForm: false },
    { id: 4, title: "Other form term", used: false, isCalculated: true, circular: false, inForm: false, visibleColumn: false, calculatedOutsideForm: true },
  ];
  const choices = buildExpressionChoices(items, new Set());
  assert.deepEqual(
    choices.map((c) => [c.value, c.hint ?? null, c.disabled, c.reason ?? null]),
    [
      [1, EXPRESSION_HINT.calculated, false, null],
      [2, EXPRESSION_HINT.hiddenRow, false, null],
      [3, EXPRESSION_HINT.notOnForm, false, null],
      [4, EXPRESSION_HINT.calculated, true, EXPRESSION_REASON.noFormula],
    ],
  );
});
