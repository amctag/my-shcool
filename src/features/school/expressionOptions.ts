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
    return {
      value: item.id,
      label: item.title,
      hint: item.isCalculated ? "Calculated" : undefined,
      disabled: added || circular,
      reason: added
        ? EXPRESSION_REASON.added
        : circular
          ? EXPRESSION_REASON.circular
          : undefined,
    };
  });
}
