"use client";

import { useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import {
  classReportLabels,
  classReportSummaryColumns,
  resolveGradeCardLocale,
  type ClassReportLabels,
  type ClassReportSummaryColumn,
  type GradeCardLocale,
  type ReportColumn,
} from "@/features/school/gradeCardPresentation";
import {
  cardStyleVariables,
  resolveCardLayout,
} from "@/features/school/gradeCardSettings";
import { GradeCardSchoolHeader } from "./GradeCardBranding";
import type {
  ClassGradeReportResponse,
  ClassGradeReportStudent,
} from "@/features/school/types";

/** Browser language, read after hydration (empty on the server). */
function usePreferredLanguage(): string {
  return useSyncExternalStore(
    () => () => {},
    () => navigator.language ?? "",
    () => "",
  );
}

/** RTL forms are Arabic; LTR forms follow the viewer's French/English preference. */
export function useClassReportLocale(
  report: ClassGradeReportResponse | undefined,
): {
  locale: GradeCardLocale;
  labels: ClassReportLabels;
  dir: "rtl" | "ltr";
} {
  const preferred = usePreferredLanguage();
  // Saved direction override of the year, else the Grade Form. The report
  // keeps its own student-per-row table (no orientation override).
  const locale = resolveGradeCardLocale(
    report ? resolveCardLayout(report.cardSettings, report.gradeForm).direction : undefined,
    preferred,
  );
  return {
    locale,
    labels: classReportLabels(locale, report?.cardSettings),
    dir: locale === "ar" ? "rtl" : "ltr",
  };
}

/**
 * Colours from the year's saved settings only (no Grade Form fallback), so a
 * report without custom colours keeps its original palette.
 */
export function classReportStyle(report: ClassGradeReportResponse): CSSProperties {
  return report.cardSettings ? cardStyleVariables(report.cardSettings, null) : {};
}

function formatMark(value: number | null | undefined): string {
  if (value == null || Number.isNaN(Number(value))) {
    return "";
  }
  const rounded = Math.round(Number(value) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function formatScore(value: number | null | undefined): string {
  return value == null || Number.isNaN(Number(value))
    ? ""
    : Number(value).toFixed(2);
}

function columnClass(column: ReportColumn): string {
  if (column.isParent) return "class-report-col--parent";
  if (column.isComponent) return "class-report-col--component";
  return "class-report-col--standalone";
}

export function ClassReportResultBadge({
  result,
  labels,
}: {
  result: ClassGradeReportStudent["result"];
  labels: ClassReportLabels;
}) {
  return (
    <span className={`class-report-result class-report-result--${result}`}>
      {labels[result]}
    </span>
  );
}

/**
 * Students × courses table. The same markup is used on screen and in print;
 * print pages pass a subset of `columns` and show the summary columns on the
 * last page only.
 */
export function ClassGradeReportTable({
  report,
  students,
  columns,
  labels,
  showSummary = true,
  vertical = false,
  caption,
}: {
  report: ClassGradeReportResponse;
  students: ClassGradeReportStudent[];
  columns: ReportColumn[];
  labels: ClassReportLabels;
  showSummary?: boolean;
  vertical?: boolean;
  caption?: string;
}) {
  const summary: ClassReportSummaryColumn[] = showSummary
    ? classReportSummaryColumns(report)
    : [];
  const scale = report.gradeForm?.average ?? 0;
  const summaryTitle: Record<ClassReportSummaryColumn, string> = {
    total: labels.total,
    average: labels.average,
    result: labels.result,
    appreciation: labels.appreciation,
    rank: labels.rank,
  };
  // Total and Average carry a max value in the second header row.
  const hasMax = (column: ClassReportSummaryColumn) =>
    column === "total" || column === "average";

  return (
    <table
      className={`class-report-table ${vertical ? "class-report-table--vertical" : ""}`}
      style={classReportStyle(report)}
    >
      {caption ? (
        <caption className="class-report-caption">{caption}</caption>
      ) : null}
      <thead>
        <tr>
          <th rowSpan={2} className="class-report-fixed class-report-fixed--id">
            {labels.studentId}
          </th>
          <th
            rowSpan={2}
            className="class-report-fixed class-report-fixed--name"
          >
            {labels.student}
          </th>
          {columns.map((column) => (
            <th
              key={column.course.classCourseId}
              scope="col"
              className={`class-report-course ${columnClass(column)}`}
              title={
                column.isComponent && column.parentTitle
                  ? `${column.course.courseTitle} — ${column.parentTitle}`
                  : column.course.courseTitle
              }
            >
              <span className="class-report-course-title">
                {column.course.courseTitle}
              </span>
            </th>
          ))}
          {summary.map((column) => (
            <th
              key={column}
              rowSpan={hasMax(column) ? 1 : 2}
              className="class-report-summary"
            >
              {summaryTitle[column]}
            </th>
          ))}
        </tr>
        <tr className="class-report-max-row">
          {columns.map((column) => (
            <th
              key={`max-${column.course.classCourseId}`}
              className={`class-report-max ${columnClass(column)}`}
            >
              {formatMark(column.course.coefficient)}
            </th>
          ))}
          {summary.filter(hasMax).map((column) => (
            <th key={column} className="class-report-max class-report-summary">
              {column === "total"
                ? formatMark(report.coefficientsTotal)
                : scale > 0
                  ? formatMark(scale)
                  : ""}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {students.map((student) => (
          <tr key={student.registrationId}>
            <td className="class-report-fixed class-report-fixed--id">
              {student.studentId}
            </td>
            <th
              scope="row"
              className="class-report-fixed class-report-fixed--name"
            >
              {student.studentName}
            </th>
            {columns.map((column) => {
              const cell = student.cells[String(column.course.courseId)];
              return (
                <td
                  key={column.course.classCourseId}
                  className={`class-report-grade ${columnClass(column)}`}
                >
                  {cell?.incomplete ? (
                    <span
                      className="class-report-incomplete"
                      title={labels.incompleteNote}
                    >
                      *
                    </span>
                  ) : (
                    (cell?.display ?? formatScore(cell?.score))
                  )}
                </td>
              );
            })}
            {summary.map((column) => (
              <td
                key={column}
                className={`class-report-summary ${
                  column === "result" || column === "appreciation"
                    ? ""
                    : "class-report-num"
                }`}
              >
                {column === "total" ? (
                  formatScore(student.marksSum)
                ) : column === "average" ? (
                  (student.displayAverage ?? "")
                ) : column === "result" ? (
                  <ClassReportResultBadge result={student.result} labels={labels} />
                ) : column === "appreciation" ? (
                  (student.appreciation ?? "")
                ) : (
                  (student.rank ?? "—")
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Report identity block shared by screen print header and the print view. */
export function ClassGradeReportHeading({
  report,
  labels,
}: {
  report: ClassGradeReportResponse;
  labels: ClassReportLabels;
}) {
  // With grade card settings the bilingual school header replaces the plain
  // school line; the report title and details stay the same.
  const branded = report.cardSettings != null;
  return (
    <header
      className={`class-report-heading ${branded ? "class-report-heading--branded" : ""}`}
      style={classReportStyle(report)}
    >
      {branded ? (
        <GradeCardSchoolHeader settings={report.cardSettings} />
      ) : report.school.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- school-provided URL, printed as-is
        <img className="class-report-logo" src={report.school.logo} alt="" />
      ) : null}
      <div>
        {branded ? null : (
          <p className="class-report-school">{report.school.name}</p>
        )}
        <h1 className="class-report-title">{labels.title}</h1>
        <dl className="class-report-meta">
          <div>
            <dt>{labels.academicYear}</dt>
            <dd>{report.year.title}</dd>
          </div>
          <div>
            <dt>{labels.className}</dt>
            <dd>{report.class.name}</dd>
          </div>
          <div>
            <dt>{labels.section}</dt>
            <dd>{report.section.title}</dd>
          </div>
          <div>
            <dt>{labels.term}</dt>
            <dd>{report.selected?.periodTitle ?? "—"}</dd>
          </div>
          <div>
            <dt>{labels.assessment}</dt>
            <dd>{report.selected?.title ?? "—"}</dd>
          </div>
        </dl>
      </div>
    </header>
  );
}
