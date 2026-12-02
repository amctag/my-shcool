"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, FileText, Printer } from "lucide-react";
import { LoadingDots } from "@/components/dashboard/TableLoading";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { useGetClassGradeReportQuery } from "@/features/school/api/gradesApi";
import {
  filterAndSortStudents,
  reportColumns,
  type ReportResultFilter,
  type ReportSort,
} from "@/features/school/gradeCardPresentation";
import { exportClassGradeReportToExcel } from "@/features/school/exportClassGradeReport";
import {
  ClassGradeReportTable,
  useClassReportLocale,
} from "./ClassGradeReportTable";
import "./class-grade-report.css";

/** Columns above which course headers are set vertically on screen. */
const VERTICAL_HEADER_THRESHOLD = 10;

export function buildClassReportPrintHref(params: {
  yearId: number;
  classId: number;
  sectionId: number;
  gradeTypeId: number;
  autoprint?: boolean;
}) {
  const query = new URLSearchParams({
    yearId: String(params.yearId),
    classId: String(params.classId),
    sectionId: String(params.sectionId),
    gradeTypeId: String(params.gradeTypeId),
    ...(params.autoprint ? { autoprint: "1" } : {}),
  });
  return `/export-grade-card/class-report?${query.toString()}`;
}

export function ClassGradeReportView({
  yearId,
  classId,
  sectionId,
}: {
  yearId: number;
  classId: number;
  sectionId: number;
}) {
  const [gradeTypeId, setGradeTypeId] = useState<number | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [resultFilter, setResultFilter] = useState<ReportResultFilter>("all");
  const [sort, setSort] = useState<ReportSort>("name");

  const { data, error, isFetching, isLoading } = useGetClassGradeReportQuery({
    classId,
    sectionId,
    yearId,
    gradeTypeId,
  });
  const { labels, dir } = useClassReportLocale(data);
  const columns = useMemo(
    () => reportColumns(data?.courses ?? []),
    [data?.courses],
  );
  const students = useMemo(
    () =>
      filterAndSortStudents(data?.students ?? [], {
        search,
        result: resultFilter,
        sort,
      }),
    [data?.students, search, resultFilter, sort],
  );

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6">
        <LoadingDots label={labels.loading} />
      </div>
    );
  }
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
      >
        {getApiErrorMessage(error, "Could not load the class report")}
      </p>
    );
  }
  if (!data) {
    return null;
  }

  const selected = data.selected;
  const activePeriod = data.periods.find(
    (period) => period.gradeTypeId === selected?.periodGradeTypeId,
  );
  const printParams = selected
    ? { yearId, classId, sectionId, gradeTypeId: selected.gradeTypeId }
    : null;
  const { summary } = data;

  return (
    <section
      dir={dir}
      lang={dir === "rtl" ? "ar" : undefined}
      className="class-report space-y-4"
    >
      {!data.gradeForm ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {labels.noForm}
        </p>
      ) : data.periods.length === 0 ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {labels.noPeriods}
        </p>
      ) : (
        <div className="rounded-2xl border border-border bg-white p-3 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div
            role="tablist"
            aria-label={labels.term}
            className="class-report-tabs"
          >
            {data.periods.map((period) => {
              const active = period.gradeTypeId === selected?.periodGradeTypeId;
              return (
                <button
                  key={period.gradeTypeId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`class-report-tab ${active ? "class-report-tab--active" : ""}`}
                  onClick={() => setGradeTypeId(period.gradeTypeId)}
                >
                  {period.title}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              {activePeriod && activePeriod.assessments.length > 1 ? (
                <label className="class-report-field">
                  <span>{labels.assessment}</span>
                  <select
                    value={selected?.gradeTypeId ?? ""}
                    onChange={(event) =>
                      setGradeTypeId(Number(event.target.value))
                    }
                  >
                    {activePeriod.assessments.map((assessment) => (
                      <option
                        key={assessment.gradeTypeId}
                        value={assessment.gradeTypeId}
                      >
                        {assessment.title}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              <label className="class-report-field">
                <span>{labels.search}</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={labels.search}
                />
              </label>
              <label className="class-report-field">
                <span>{labels.result}</span>
                <select
                  value={resultFilter}
                  onChange={(event) =>
                    setResultFilter(event.target.value as ReportResultFilter)
                  }
                >
                  <option value="all">{labels.allResults}</option>
                  <option value="passed">{labels.passed}</option>
                  <option value="failed">{labels.failed}</option>
                  <option value="incomplete">{labels.incomplete}</option>
                </select>
              </label>
              <label className="class-report-field">
                <span>{labels.sortBy}</span>
                <select
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as ReportSort)
                  }
                >
                  <option value="name">{labels.sortName}</option>
                  <option value="total">{labels.sortTotal}</option>
                  <option value="average">{labels.sortAverage}</option>
                  <option value="rank">{labels.sortRank}</option>
                </select>
              </label>
            </div>
            {printParams ? (
              <div className="flex flex-wrap gap-2">
                <a
                  className="class-report-action"
                  href={buildClassReportPrintHref({
                    ...printParams,
                    autoprint: true,
                  })}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Printer aria-hidden className="h-4 w-4" />
                  {labels.print}
                </a>
                <a
                  className="class-report-action"
                  href={buildClassReportPrintHref({
                    ...printParams,
                    autoprint: true,
                  })}
                  target="_blank"
                  rel="noreferrer"
                  title="Opens the A4 landscape print view; choose “Save as PDF” as the destination."
                >
                  <FileText aria-hidden className="h-4 w-4" />
                  {labels.pdf}
                </a>
                <button
                  type="button"
                  className="class-report-action"
                  disabled={data.students.length === 0}
                  onClick={() =>
                    // Whole term report (all students), current sort order.
                    exportClassGradeReportToExcel(
                      data,
                      filterAndSortStudents(data.students, {
                        search: "",
                        result: "all",
                        sort,
                      }),
                      labels,
                      dir === "rtl",
                    )
                  }
                >
                  <FileSpreadsheet aria-hidden className="h-4 w-4" />
                  {labels.excel}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <SummaryCard label={labels.students} value={summary.totalStudents} />
        <SummaryCard
          label={labels.passed}
          value={summary.passed}
          tone="passed"
        />
        <SummaryCard
          label={labels.failed}
          value={summary.failed}
          tone="failed"
        />
        <SummaryCard
          label={labels.incomplete}
          value={summary.incomplete}
          tone="incomplete"
        />
        <SummaryCard
          label={labels.passRate}
          value={summary.passRate == null ? "—" : `${summary.passRate}%`}
        />
      </div>

      {data.students.length === 0 ? (
        <p className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted">
          {labels.empty}
        </p>
      ) : (
        <div
          className={`class-report-scroll ${isFetching ? "opacity-60" : ""}`}
          aria-busy={isFetching}
        >
          {students.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">
              {labels.noMatches}
            </p>
          ) : (
            <ClassGradeReportTable
              report={data}
              students={students}
              columns={columns}
              labels={labels}
              vertical={columns.length > VERTICAL_HEADER_THRESHOLD}
            />
          )}
        </div>
      )}
      <p className="text-xs text-muted">
        {labels.rankNote} {labels.incompleteNote}
      </p>
    </section>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "passed" | "failed" | "incomplete";
}) {
  return (
    <article className="rounded-2xl border border-border bg-white p-4">
      <p className="text-sm text-muted">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold ${tone ? `class-report-tone--${tone}` : "text-foreground"}`}
      >
        {value}
      </p>
    </article>
  );
}
