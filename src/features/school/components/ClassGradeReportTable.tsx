"use client";

import { useSyncExternalStore } from "react";
import {
  CLASS_REPORT_LABELS,
  hasAppreciation,
  resolveGradeCardLocale,
  type ClassReportLabels,
  type GradeCardLocale,
  type ReportColumn,
} from "@/features/school/gradeCardPresentation";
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
  const locale = resolveGradeCardLocale(
    report?.gradeForm?.direction,
    preferred,
  );
  return {
    locale,
    labels: CLASS_REPORT_LABELS[locale],
    dir: locale === "ar" ? "rtl" : "ltr",
  };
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
  const withAppreciation = showSummary && hasAppreciation(report);
  const scale = report.gradeForm?.average ?? 0;

  return (
    <table
      className={`class-report-table ${vertical ? "class-report-table--vertical" : ""}`}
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
          {showSummary ? (
            <>
              <th className="class-report-summary">{labels.total}</th>
              <th className="class-report-summary">{labels.average}</th>
              <th rowSpan={2} className="class-report-summary">
                {labels.result}
              </th>
              {withAppreciation ? (
                <th rowSpan={2} className="class-report-summary">
                  {labels.appreciation}
                </th>
              ) : null}
              <th rowSpan={2} className="class-report-summary">
                {labels.rank}
              </th>
            </>
          ) : null}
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
          {showSummary ? (
            <>
              <th className="class-report-max class-report-summary">
                {formatMark(report.coefficientsTotal)}
              </th>
              <th className="class-report-max class-report-summary">
                {scale > 0 ? formatMark(scale) : ""}
              </th>
            </>
          ) : null}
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
            {showSummary ? (
              <>
                <td className="class-report-summary class-report-num">
                  {formatScore(student.marksSum)}
                </td>
                <td className="class-report-summary class-report-num">
                  {student.displayAverage ?? ""}
                </td>
                <td className="class-report-summary">
                  <ClassReportResultBadge
                    result={student.result}
                    labels={labels}
                  />
                </td>
                {withAppreciation ? (
                  <td className="class-report-summary">
                    {student.appreciation ?? ""}
                  </td>
                ) : null}
                <td className="class-report-summary class-report-num">
                  {student.rank ?? "—"}
                </td>
              </>
            ) : null}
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
  return (
    <header className="class-report-heading">
      {report.school.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- school-provided URL, printed as-is
        <img className="class-report-logo" src={report.school.logo} alt="" />
      ) : null}
      <div>
        <p className="class-report-school">{report.school.name}</p>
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
