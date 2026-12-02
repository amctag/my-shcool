"use client";

import { useEffect, useMemo, useRef } from "react";
import { Printer } from "lucide-react";
import { BackLink } from "@/components/dashboard/BackLink";
import { LoadingDots } from "@/components/dashboard/TableLoading";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { selectAuthReady } from "@/features/auth/authSlice";
import { useGetClassGradeReportQuery } from "@/features/school/api/gradesApi";
import {
  chunkReportColumns,
  filterAndSortStudents,
} from "@/features/school/gradeCardPresentation";
import { useAppSelector } from "@/store/hooks";
import {
  ClassGradeReportHeading,
  ClassGradeReportTable,
  useClassReportLocale,
} from "./ClassGradeReportTable";
import "./class-grade-report.css";

/**
 * Course columns per printed page at a readable size on A4 landscape (with
 * vertical course headers). Wider classes continue on further pages that
 * repeat the student columns; parent groups are never split.
 */
const PRINT_COURSE_COLUMNS = 16;

export function ClassGradeReportPrint({
  yearId,
  classId,
  sectionId,
  gradeTypeId,
  autoprint = false,
}: {
  yearId: number;
  classId: number;
  sectionId: number;
  gradeTypeId: number;
  autoprint?: boolean;
}) {
  const authReady = useAppSelector(selectAuthReady);
  const { data, error, isLoading } = useGetClassGradeReportQuery(
    { classId, sectionId, yearId, gradeTypeId },
    { skip: !authReady },
  );
  const { labels, dir, locale } = useClassReportLocale(data);
  const pages = useMemo(
    () => chunkReportColumns(data?.courses ?? [], PRINT_COURSE_COLUMNS),
    [data?.courses],
  );
  const students = useMemo(
    () =>
      filterAndSortStudents(data?.students ?? [], {
        search: "",
        result: "all",
        sort: "name",
      }),
    [data?.students],
  );
  const printed = useRef(false);

  useEffect(() => {
    if (autoprint && data && !printed.current) {
      printed.current = true;
      // Let fonts and layout settle before opening the print dialog.
      const timer = window.setTimeout(() => window.print(), 300);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [autoprint, data]);

  const backHref = `/export-grade-card?yearId=${yearId}&classId=${classId}&sectionId=${sectionId}`;

  return (
    <div className="class-report-print-page">
      <div className="class-report-print-toolbar">
        <BackLink href={backHref}>Back</BackLink>
        <button type="button" onClick={() => window.print()} disabled={!data}>
          <Printer aria-hidden className="h-4 w-4" />
          Print / PDF
        </button>
      </div>
      {isLoading || !authReady ? (
        <div className="p-8">
          <LoadingDots label={labels.loading} />
        </div>
      ) : error ? (
        <p role="alert" className="p-8 text-sm text-red-700">
          {getApiErrorMessage(error, "Could not load the class report")}
        </p>
      ) : data ? (
        <article
          dir={dir}
          lang={locale}
          className="class-report class-report-print"
        >
          {pages.map((pageColumns, index) => {
            const last = index === pages.length - 1;
            return (
              <section
                key={index}
                className={`class-report-print-section ${index > 0 ? "class-report-print-section--continued" : ""}`}
              >
                <ClassGradeReportHeading report={data} labels={labels} />
                {data.students.length === 0 ? (
                  <p className="class-report-print-empty">{labels.empty}</p>
                ) : (
                  <ClassGradeReportTable
                    report={data}
                    students={students}
                    columns={pageColumns}
                    labels={labels}
                    showSummary={last}
                    vertical
                    caption={
                      pages.length > 1
                        ? `${index + 1} / ${pages.length}${index > 0 ? ` · ${labels.continued}` : ""}`
                        : undefined
                    }
                  />
                )}
                {last ? (
                  <p className="class-report-print-notes">
                    {labels.rankNote} {labels.incompleteNote}
                  </p>
                ) : null}
              </section>
            );
          })}
        </article>
      ) : null}
    </div>
  );
}
