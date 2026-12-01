"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { ConfirmDeleteDialog } from "@/components/dashboard/ConfirmDeleteDialog";
import { FilterSelect } from "@/components/dashboard/FilterSelect";
import { TableLoadingRow } from "@/components/dashboard/TableLoading";
import { TablePagination } from "@/components/dashboard/TablePagination";
import { TableSearchBar } from "@/components/dashboard/TableSearchBar";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { useGetClassesQuery } from "@/features/school/api/classesApi";
import {
  useDeleteClassCourseMutation,
  useUpdateClassCourseMutation,
  useGetClassCoursesQuery,
  useGetCoursesQuery,
} from "@/features/school/api/coursesApi";
import { useSchoolYearFilter } from "@/features/school/useSchoolYearFilter";
import {
  groupClassCourses,
  formatCoefficient,
  parentAllocationStatus,
} from "@/features/school/classCourseHierarchy";
import { selectAuthReady, selectAccessToken } from "@/features/auth/authSlice";
import { useAppSelector } from "@/store/hooks";
import type {
  ClassCoursesSortBy,
  ClassCoursesSortOrder,
  DashboardClassCoursesQuery,
} from "@/features/school/types";

type ClassCourseStatusFilter = "all" | "active" | "inactive";

type ClassCourseFilters = {
  classId: number;
  courseId: number;
  status: ClassCourseStatusFilter;
};

const emptyFilters: ClassCourseFilters = {
  classId: 0,
  courseId: 0,
  status: "all",
};

function filtersEqual(
  left: ClassCourseFilters,
  right: ClassCourseFilters,
): boolean {
  return (
    left.classId === right.classId &&
    left.courseId === right.courseId &&
    left.status === right.status
  );
}

function buildQuery(
  page: number,
  limit: number,
  sortBy: ClassCoursesSortBy,
  sortOrder: ClassCoursesSortOrder,
  yearId: number | null | undefined,
  filters: ClassCourseFilters,
): DashboardClassCoursesQuery {
  const query: DashboardClassCoursesQuery = { page, limit, sortBy, sortOrder };
  if (yearId) {
    query.yearId = yearId;
  }
  if (filters.classId) {
    query.classId = filters.classId;
  }
  if (filters.courseId) {
    query.courseId = filters.courseId;
  }
  if (filters.status !== "all") {
    query.status = filters.status;
  }
  return query;
}

function SortHeader({
  label,
  column,
  sortBy,
  sortOrder,
  onSort,
}: {
  label: string;
  column: ClassCoursesSortBy;
  sortBy: ClassCoursesSortBy;
  sortOrder: ClassCoursesSortOrder;
  onSort: (column: ClassCoursesSortBy) => void;
}) {
  const active = sortBy === column;
  return (
    <th className="px-5 py-3.5">
      <button
        type="button"
        onClick={() => onSort(column)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted hover:text-foreground"
      >
        {label}
        <span className="inline-flex flex-col -space-y-1" aria-hidden>
          <ChevronUp
            className={`h-3 w-3 ${active && sortOrder === "asc" ? "text-primary" : "text-muted/40"}`}
          />
          <ChevronDown
            className={`h-3 w-3 ${active && sortOrder === "desc" ? "text-primary" : "text-muted/40"}`}
          />
        </span>
      </button>
    </th>
  );
}

export function ClassCoursesTable() {
  const ready = useAppSelector(selectAuthReady);
  const accessToken = useAppSelector(selectAccessToken);
  const [draftFilters, setDraftFilters] = useState<ClassCourseFilters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] =
    useState<ClassCourseFilters>(emptyFilters);
  const [page, setPage] = useState(1);

  const [sortBy, setSortBy] = useState<ClassCoursesSortBy>("id");
  const [sortOrder, setSortOrder] = useState<ClassCoursesSortOrder>("asc");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [positionError, setPositionError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: number;
    label: string;
  } | null>(null);
  // Per-row position editing state, keyed by ClassCourse ID
  const [positionDrafts, setPositionDrafts] = useState<Record<number, string>>({});
  const [savingPosition, setSavingPosition] = useState<Record<number, boolean>>({});
  const savingPositionRef = useRef<Set<number>>(new Set());
  const savedPositionsRef = useRef<Record<number, number>>({});
  const limit = 100;
  const canFetch = ready && Boolean(accessToken);
  const { yearId } = useSchoolYearFilter(canFetch);
  useEffect(() => {
    setPage(1);
  }, [yearId]);

  async function savePosition(id: number, newPosition: number) {
    if (savingPositionRef.current.has(id)) return;
    const item = items.find((i) => i.id === id);
    if (!item) return;
    savingPositionRef.current.add(id);
    setPositionError(null);
    setSavingPosition((current) => ({ ...current, [id]: true }));
    try {
      const body = {
        classId: item.classId,
        courseId: item.courseId,
        position: newPosition,
      };
      const saved = await updateClassCourseMutation({ id, body }).unwrap();
      savedPositionsRef.current[id] = saved.position;
      setPositionDrafts((current) => ({ ...current, [id]: String(saved.position) }));
      await refetch();
    } catch (caught) {
      const restored = savedPositionsRef.current[id] ?? item.position;
      setPositionDrafts((current) => ({ ...current, [id]: String(restored) }));
      setPositionError(getApiErrorMessage(caught, "Could not update position"));
    } finally {
      savingPositionRef.current.delete(id);
      setSavingPosition((current) => ({ ...current, [id]: false }));
    }
  }

  const query = buildQuery(
    page,
    limit,
    sortBy,
    sortOrder,
    yearId,
    appliedFilters,
  );
  const { data, error, isLoading, isFetching, refetch } = useGetClassCoursesQuery(query, {
    skip: !canFetch || !yearId,
  });
  const { data: classesData } = useGetClassesQuery(
    { page: 1, limit: 20 },
    { skip: !canFetch },
  );
  const { data: courses = [] } = useGetCoursesQuery(undefined, {
    skip: !canFetch,
  });
  const classes = classesData?.items ?? [];
  const [deleteClassCourse, deleteState] = useDeleteClassCourseMutation();
  const [updateClassCourseMutation] = useUpdateClassCourseMutation();

  function applySearch() {
    if (filtersEqual(draftFilters, appliedFilters)) {
      return;
    }
    setPage(1);
    setAppliedFilters(draftFilters);
  }

  function onSort(column: ClassCoursesSortBy) {
    setPage(1);
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
      return;
    }
    setSortBy(column);
    setSortOrder("asc");
  }

  const items = data?.items ?? [];
  const hierarchyRows = groupClassCourses(items);
  useEffect(() => {
    setPositionDrafts((current) => {
      const next = { ...current };
      for (const item of items) {
        savedPositionsRef.current[item.id] = item.position;
        if (!savingPositionRef.current.has(item.id)) next[item.id] = String(item.position);
      }
      return next;
    });
  }, [items]);
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 0;

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    setDeleteError(null);
    try {
      await deleteClassCourse(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch (caught) {
      setDeleteError(getApiErrorMessage(caught, "Could not remove class course"));
    }
  }

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <TableSearchBar onSearch={applySearch} compact hideInput>
          <FilterSelect
            label="Filter by class"
            value={draftFilters.classId}
            options={[
              { value: 0, label: "All classes" },
              ...classes.map((itemClass) => ({
                value: itemClass.id,
                label: itemClass.className,
              })),
            ]}
            onChange={(classId) =>
              setDraftFilters((current) => ({ ...current, classId }))
            }
          />
          <FilterSelect
            label="Filter by course"
            value={draftFilters.courseId}
            options={[
              { value: 0, label: "All courses" },
              ...courses.map((course) => ({
                value: course.id,
                label: course.title,
              })),
            ]}
            onChange={(courseId) =>
              setDraftFilters((current) => ({ ...current, courseId }))
            }
          />
          <FilterSelect
            label="Filter by status"
            value={draftFilters.status}
            options={[
              { value: "all", label: "All statuses" },
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
            onChange={(status) =>
              setDraftFilters((current) => ({ ...current, status }))
            }
          />
        </TableSearchBar>
        <Link
          href="/class-courses/add"
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary hover:bg-primary-hover"
        >
          <Plus aria-hidden className="h-4 w-4" />
          Add
        </Link>
      </div>
      <article className="overflow-hidden rounded-2xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-200">
                <SortHeader label="ID" column="id" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
                <SortHeader label="Class" column="class" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
                <SortHeader label="Course" column="course" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
                <SortHeader label="Hours" column="hours" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
                <SortHeader label="Year" column="year" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
                <SortHeader label="Position" column="position" sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Status
                </th>
                <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted">
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading || !yearId ? (
                <TableLoadingRow colSpan={8} label="Loading class courses" />
              ) : error ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-red-600" role="alert">
                    {getApiErrorMessage(error, "Could not load class courses")}
                  </td>
                </tr>
              ) : hierarchyRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-muted">
                    No class courses for this year.
                  </td>
                </tr>
              ) : (
                hierarchyRows.map(({ item, depth, isParent, parentTitle, parentMissing }) => (
                  <tr
                    key={item.id}
                    className={`border-b border-stone-100 last:border-b-0 ${
                      isParent ? "bg-primary-soft/30" : ""
                    } ${isFetching ? "opacity-70" : ""}`}
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-semibold">{item.id}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-semibold">{item.className}</td>
                    <td className="px-5 py-4">
                      <div
                        className={
                          depth === 1 ? "ps-5 font-normal" : "font-semibold"
                        }
                      >
                        {depth === 1 ? (
                          <span aria-hidden className="text-muted">
                            ↳{" "}
                          </span>
                        ) : null}
                        {item.courseTitle}
                        {isParent ? (
                          <span className="ms-2 align-middle rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                            Parent
                          </span>
                        ) : null}
                      </div>
                      {depth === 1 ? (
                        <div className="ps-5 text-xs text-muted">
                          Component of{" "}
                          {parentTitle ?? item.parentCourseTitle ?? "another course"}
                          {parentMissing ? " (parent not shown here)" : ""}
                        </div>
                      ) : isParent ? (
                        <div className="text-xs text-muted">
                          Allocated {formatCoefficient(item.childCoefficientTotal)} /{" "}
                          {formatCoefficient(item.coefficient)}
                          {" · "}Remaining{" "}
                          {formatCoefficient(item.remainingCoefficient)}
                          {parentAllocationStatus(item) === "incomplete" ? (
                            <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-900">
                              Allocation incomplete — grade cards withhold this
                              parent&apos;s component total
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 tabular-nums">
                      {item.numberOfHours ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">{item.yearTitle}</td>
                    <td className="whitespace-nowrap px-5 py-4 tabular-nums" title="Position">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost circle"
                          aria-label="Decrease position"
                          onClick={() => {
                            const current = Number(positionDrafts[item.id] ?? item.position);
                            void savePosition(item.id, Math.max(0, current - 1));
                          }}
                          disabled={savingPosition[item.id]}
                        >
                          -
                        </button>
                        <input
                          type="number"
                          value={positionDrafts[item.id] ?? String(item.position)}
                          onChange={(e) => setPositionDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key !== "Enter") return;
                            e.preventDefault();
                            const value = Number(positionDrafts[item.id]);
                            if (Number.isInteger(value) && value >= 0 && value <= 32767) void savePosition(item.id, value);
                            else setPositionError("Position must be an integer from 0 to 32767");
                          }}
                          onBlur={() => {
                            const value = Number(positionDrafts[item.id]);
                            if (Number.isInteger(value) && value >= 0 && value <= 32767) void savePosition(item.id, value);
                            else setPositionDrafts((prev) => ({ ...prev, [item.id]: String(savedPositionsRef.current[item.id] ?? item.position) }));
                          }}
                          min={0}
                          max={32767}
                          style={{ width: 56, textAlign: 'center' }}
                          className="btn btn-sm border rounded placeholder:text-muted/80 cursor-pointer"
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost circle"
                          aria-label="Increase position"
                          onClick={() => {
                            const current = Number(positionDrafts[item.id] ?? item.position);
                            void savePosition(item.id, Math.min(32767, current + 1));
                          }}
                          disabled={savingPosition[item.id]}
                        >
                          +
                        </button>
                      </div>
                      {positionError ? (
                        <div className="mt-1 text-xs text-red-600" role="alert">
                          {positionError}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      {item.status ? "Active" : "Inactive"}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/class-courses/${item.id}`}
                          aria-label="View"
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-white hover:bg-primary-soft hover:text-primary"
                        >
                          <Eye aria-hidden className="h-4 w-4" />
                        </Link>
                        <Link
                          href={`/class-courses/${item.id}/edit`}
                          aria-label="Edit"
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-white hover:bg-primary-soft hover:text-primary"
                        >
                          <Pencil aria-hidden className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          aria-label="Delete"
                          disabled={deleteState.isLoading || isParent}
                          title={
                            isParent
                              ? "Remove component courses before deleting this parent course"
                              : undefined
                          }
                          onClick={() => {
                            setDeleteError(null);
                            setPendingDelete({
                              id: item.id,
                              label: `${item.className} / ${item.courseTitle}`,
                            });
                          }}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 aria-hidden className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {pagination && pagination.total > limit ? (
          <p className="px-5 py-3 text-xs text-muted">
            This list spans multiple pages. Component courses are grouped with
            their parent when both appear on the same page; filter by class to
            see the full hierarchy.
          </p>
        ) : null}
        {pagination && totalPages > 0 ? (
          <TablePagination
            page={page}
            totalPages={totalPages}
            total={pagination.total}
            label="class courses"
            disabled={isFetching}
            onPageChange={(next) => setPage(next)}
          />
        ) : null}
      </article>
      {pendingDelete ? (
        <ConfirmDeleteDialog
          title="Remove class course"
          description={`Remove ${pendingDelete.label} from this year?`}
          error={deleteError}
          busy={deleteState.isLoading}
          onCancel={() => {
            setPendingDelete(null);
            setDeleteError(null);
          }}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
    </>
  );
}
