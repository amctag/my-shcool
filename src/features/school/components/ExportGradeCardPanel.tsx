"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer, Search } from "lucide-react";
import { FilterSelect } from "@/components/dashboard/FilterSelect";
import { TableLoadingRow } from "@/components/dashboard/TableLoading";
import { TablePagination } from "@/components/dashboard/TablePagination";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { selectAuthReady, selectAccessToken } from "@/features/auth/authSlice";
import { useGetClassesQuery } from "@/features/school/api/classesApi";
import { useGetRegistrationsQuery } from "@/features/school/api/registrationsApi";
import { useGetSectionsQuery } from "@/features/school/api/sectionsApi";
import { useSchoolYearFilter } from "@/features/school/useSchoolYearFilter";
import { useAppSelector } from "@/store/hooks";
import { ClassGradeReportView } from "./ClassGradeReportView";

type ExportMode = "cards" | "report";

const PAGE_SIZE = 50;

function buildOpenGradeHref(item: {
  id: number;
  yearId: number;
  classId: number;
  sectionId: number;
}) {
  const params = new URLSearchParams({
    registrationId: String(item.id),
    yearId: String(item.yearId),
    classId: String(item.classId),
    sectionId: String(item.sectionId),
  });
  return `/export-grade-card/open?${params.toString()}`;
}

function buildPrintAllHref({
  yearId,
  classId,
  sectionId,
}: {
  yearId: number;
  classId: number;
  sectionId: number;
}) {
  const params = new URLSearchParams({
    yearId: String(yearId),
    classId: String(classId),
    sectionId: String(sectionId),
  });
  return `/export-grade-card/print-all?${params.toString()}`;
}

export function ExportGradeCardPanel() {
  const ready = useAppSelector(selectAuthReady);
  const accessToken = useAppSelector(selectAccessToken);
  const canFetch = ready && Boolean(accessToken);
  const { yearId } = useSchoolYearFilter(canFetch);

  const [draftClassId, setDraftClassId] = useState(0);
  const [draftSectionId, setDraftSectionId] = useState(0);
  const [appliedClassId, setAppliedClassId] = useState(0);
  const [appliedSectionId, setAppliedSectionId] = useState(0);
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [yearId]);

  const [filtersApplied, setFiltersApplied] = useState(false);
  const [mode, setMode] = useState<ExportMode>("cards");

  const canLoadStudents =
    filtersApplied &&
    Boolean(yearId) &&
    appliedClassId > 0 &&
    appliedSectionId > 0;

  const { data: classesData } = useGetClassesQuery(
    { page: 1, limit: 20, sortOrder: "asc" },
    { skip: !canFetch },
  );
  const classes = classesData?.items ?? [];

  const { data: sectionsData, isSuccess: sectionsReady } = useGetSectionsQuery(
    {
      page: 1,
      limit: 20,
      classId: draftClassId > 0 ? draftClassId : undefined,
      yearId: yearId ?? undefined,
      sortBy: "section",
      sortOrder: "asc",
    },
    { skip: !canFetch || !yearId || draftClassId <= 0 },
  );
  const sections = sectionsData?.items ?? [];

  const { data, error, isLoading, isFetching } = useGetRegistrationsQuery(
    {
      page,
      limit: PAGE_SIZE,
      yearId: yearId ?? undefined,
      classId: appliedClassId,
      sectionId: appliedSectionId,
      sortBy: "student",
      sortOrder: "asc",
    },
    { skip: !canFetch || !canLoadStudents },
  );

  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 0;
  const studentCount = pagination?.total ?? 0;
  const draftMatchesApplied =
    draftClassId === appliedClassId && draftSectionId === appliedSectionId;
  const canPrintAll =
    canLoadStudents &&
    draftMatchesApplied &&
    !isLoading &&
    !isFetching &&
    !error &&
    studentCount > 0;

  useEffect(() => {
    if (!draftClassId || !sectionsReady) {
      return;
    }
    const stillValid = sections.some(
      (section) => section.id === draftSectionId,
    );
    if (!stillValid) {
      setDraftSectionId(0);
    }
  }, [draftClassId, draftSectionId, sections, sectionsReady]);

  useEffect(() => {
    setDraftSectionId(0);
  }, [draftClassId, yearId]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const yearId = Number(params.get("yearId"));
    const classId = Number(params.get("classId"));
    const sectionId = Number(params.get("sectionId"));
    if (!yearId || !classId || !sectionId) {
      return;
    }
    setDraftClassId(classId);
    setDraftSectionId(sectionId);
    setAppliedClassId(classId);
    setAppliedSectionId(sectionId);
    setFiltersApplied(true);
  }, []);

  function applyFilters() {
    if (!yearId || draftClassId <= 0 || draftSectionId <= 0) {
      return;
    }
    setPage(1);
    setAppliedClassId(draftClassId);
    setAppliedSectionId(draftSectionId);
    setFiltersApplied(true);
  }

  const selectedSection = sections.find(
    (section) => section.id === draftSectionId,
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-white p-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <FilterSelect
              label="Class"
              value={draftClassId}
              options={[
                { value: 0, label: "Class" },
                ...classes.map((item) => ({
                  value: item.id,
                  label: item.className,
                })),
              ]}
              onChange={setDraftClassId}
            />
            <FilterSelect
              label="Section"
              value={draftSectionId}
              options={[
                { value: 0, label: "Section" },
                ...sections.map((item) => ({
                  value: item.id,
                  label: item.sectionTitle,
                })),
              ]}
              onChange={setDraftSectionId}
              disabled={draftClassId <= 0 || !yearId}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={applyFilters}
              disabled={!yearId || draftClassId <= 0 || draftSectionId <= 0}
              className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Search aria-hidden className="h-4 w-4" />
              Search
            </button>
            {canPrintAll && yearId ? (
              <Link
                href={buildPrintAllHref({
                  yearId,
                  classId: appliedClassId,
                  sectionId: appliedSectionId,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-primary bg-white px-4 text-sm font-medium text-primary hover:bg-primary-soft"
              >
                <Printer aria-hidden className="h-4 w-4" />
                Print All Grade Cards
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title="Search for students before printing"
                className="inline-flex h-11 shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-primary bg-white px-4 text-sm font-medium text-primary opacity-50"
              >
                <Printer aria-hidden className="h-4 w-4" />
                Print All Grade Cards
              </button>
            )}
          </div>
        </div>
        {selectedSection ? (
          <p className="mt-3 text-sm text-muted">
            {selectedSection.className} · {selectedSection.sectionTitle} ·{" "}
            {selectedSection.yearTitle}
            {canLoadStudents && draftMatchesApplied && pagination
              ? ` · ${studentCount} ${studentCount === 1 ? "student" : "students"}`
              : ""}
          </p>
        ) : null}
      </div>

      <div
        role="tablist"
        aria-label="Export mode"
        className="inline-flex rounded-xl border border-border bg-white p-1"
      >
        {(
          [
            ["cards", "Grade cards"],
            ["report", "Class Grade Report"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium ${
              mode === value
                ? "bg-primary text-on-primary"
                : "text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "report" ? (
        canLoadStudents && yearId ? (
          <ClassGradeReportView
            key={`${yearId}-${appliedClassId}-${appliedSectionId}`}
            yearId={yearId}
            classId={appliedClassId}
            sectionId={appliedSectionId}
          />
        ) : (
          <p className="rounded-2xl border border-border bg-white p-8 text-center text-sm text-muted">
            Select a class and section, then search to open the class grade
            report.
          </p>
        )
      ) : (
        <article className="overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-stone-100 bg-stone-50/80">
                <tr>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    #
                  </th>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    Student
                  </th>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    Class
                  </th>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    Section
                  </th>
                  <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    Year
                  </th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {!filtersApplied ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-sm text-muted"
                    >
                      Select class and section, then click Search.
                    </td>
                  </tr>
                ) : isLoading ? (
                  <TableLoadingRow colSpan={6} label="Loading students" />
                ) : error ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-sm text-red-600"
                      role="alert"
                    >
                      {getApiErrorMessage(error, "Could not load students")}
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-sm text-muted"
                    >
                      No students found for this section.
                    </td>
                  </tr>
                ) : (
                  items.map((item, index) => (
                    <tr
                      key={item.id}
                      className={`border-b border-stone-100 last:border-b-0 odd:bg-white even:bg-primary-soft/50 ${isFetching ? "opacity-70" : ""}`}
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-foreground">
                        {(page - 1) * PAGE_SIZE + index + 1}
                      </td>
                      <td className="px-5 py-4 font-medium text-foreground">
                        {item.studentName}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-foreground">
                        {item.className}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-foreground">
                        {item.sectionTitle}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-foreground">
                        {item.yearTitle}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end">
                          <Link
                            href={buildOpenGradeHref(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover"
                          >
                            Open grade
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {canLoadStudents && pagination && totalPages > 0 ? (
            <TablePagination
              page={page}
              totalPages={totalPages}
              total={pagination.total}
              label="students"
              disabled={isFetching}
              onPageChange={(next) => setPage(next)}
            />
          ) : null}
        </article>
      )}
    </div>
  );
}
