/**
 * Options of the grade form Expression dropdown. The API returns every grade
 * type of the form (except the edited one) in form order; nothing is
 * paginated or truncated here. Options that cannot be chosen stay visible,
 * disabled, with the reason, instead of disappearing.
 *
 * Self-contained (type-only imports) so node:test can load it directly.
 */
import type { DashboardGradeFormExpressionTypeOption } from "./types";

export type ExpressionChoice = {
  value: number;
  label: string;
  hint?: string;
  disabled: boolean;
  reason?: string;
};

export const EXPRESSION_REASON = {
  added: "Already in this expression",
  circular: "Would create a circular dependency",
  noFormula: "Calculated type not on this form",
} as const;

/** Where the type lives, shown next to its name. */
export const EXPRESSION_HINT = {
  calculated: "Calculated",
  hiddenRow: "Hidden on this form",
  notOnForm: "Not on this form",
} as const;

/**
 * One choice per grade type, in the API (grade form) order. `inExpression`
 * is the current draft, so a type removed from the draft becomes selectable
 * again and a type just added becomes disabled.
 */
export function buildExpressionChoices(
  items: DashboardGradeFormExpressionTypeOption[],
  inExpression: Set<number>,
): ExpressionChoice[] {
  return items.map((item) => {
    const added = inExpression.has(item.id);
    const circular = item.circular === true;
    const noFormula = item.calculatedOutsideForm === true;
    // Older API responses have no inForm flag: treat them as form rows.
    const inForm = item.inForm !== false;
    const hint = item.isCalculated
      ? EXPRESSION_HINT.calculated
      : !inForm
        ? EXPRESSION_HINT.notOnForm
        : item.visibleColumn === false
          ? EXPRESSION_HINT.hiddenRow
          : undefined;
    return {
      value: item.id,
      label: item.title,
      hint,
      disabled: added || circular || noFormula,
      reason: added
        ? EXPRESSION_REASON.added
        : circular
          ? EXPRESSION_REASON.circular
          : noFormula
            ? EXPRESSION_REASON.noFormula
            : undefined,
    };
  });
}
