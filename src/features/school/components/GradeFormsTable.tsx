"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
  Award,
} from "lucide-react";
import { TableLoadingRow } from "@/components/dashboard/TableLoading";
import { TablePagination } from "@/components/dashboard/TablePagination";
import { TableSearchBar } from "@/components/dashboard/TableSearchBar";
import { ConfirmDeleteDialog } from "@/components/dashboard/ConfirmDeleteDialog";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { appreciationBadgeState } from "@/features/school/appreciation";
import { GradeFormClassesDrawer } from "@/features/school/components/GradeFormClassesDrawer";
import { GradeFormAppreciationDrawer } from "@/features/school/components/GradeFormAppreciationDrawer";
import {
  useDeleteGradeFormMutation,
  useGetGradeFormsQuery,
} from "@/features/school/api/gradeFormsApi";
import { useSchoolYearFilter } from "@/features/school/useSchoolYearFilter";
import { selectAuthReady, selectAccessToken } from "@/features/auth/authSlice";
import { useAppSelector } from "@/store/hooks";
import type {
  DashboardGradeForm,
  DashboardGradeFormsQuery,
  GradeFormsSortBy,
  GradeFormsSortOrder,
} from "@/features/school/types";

const PAGE_SIZE = 100;

function buildQuery(
  page: number,
  appliedSearch: string,
  yearId: number | null,
  sortBy: GradeFormsSortBy,
  sortOrder: GradeFormsSortOrder,
): DashboardGradeFormsQuery {
  const query: DashboardGradeFormsQuery = {
    page,
    limit: PAGE_SIZE,
    sortBy,
    sortOrder,
  };
  if (appliedSearch) query.search = appliedSearch;
  if (yearId) query.yearId = yearId;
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
  column: GradeFormsSortBy;
  sortBy: GradeFormsSortBy;
  sortOrder: GradeFormsSortOrder;
  onSort: (column: GradeFormsSortBy) => void;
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

export function GradeFormsTable() {
  const ready = useAppSelector(selectAuthReady);
  const accessToken = useAppSelector(selectAccessToken);
  const canFetch = ready && Boolean(accessToken);
  const { yearId } = useSchoolYearFilter(canFetch);

  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [yearId]);

  const [sortBy, setSortBy] = useState<GradeFormsSortBy>("id");
  const [sortOrder, setSortOrder] = useState<GradeFormsSortOrder>("desc");
  const [drawerForm, setDrawerForm] = useState<DashboardGradeForm | null>(null);
  const [appreciationForm, setAppreciationForm] = useState<DashboardGradeForm | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: number;
    title: string;
  } | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, error, isLoading, isFetching } = useGetGradeFormsQuery(
    buildQuery(page, appliedSearch, yearId, sortBy, sortOrder),
    { skip: !canFetch || !yearId },
  );
  const [deleteGradeForm, deleteState] = useDeleteGradeFormMutation();

  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 0;

  function applySearch() {
    const next = searchInput.trim();
    if (next === appliedSearch) {
      return;
    }
    setPage(1);
    setAppliedSearch(next);
  }

  function handleSort(column: GradeFormsSortBy) {
    setPage(1);
    if (sortBy === column) {
      setSortOrder((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortBy(column);
    setSortOrder("asc");
  }

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    setDeleteError(null);
    try {
      await deleteGradeForm(pendingDelete.id).unwrap();
      setPendingDelete(null);
    } catch (caught) {
      setDeleteError(getApiErrorMessage(caught, "Could not delete grade form"));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <TableSearchBar
          label="Search grade forms"
          placeholder="Search title or year"
          value={searchInput}
          onChange={setSearchInput}
          onSearch={applySearch}
          compact
        />
        <Link
          href="/grade-forms/add"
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
                <SortHeader
                  label="ID"
                  column="id"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Title"
                  column="title"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={handleSort}
                />
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Classes
                </th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Details
                </th>
                <th className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Appreciation
                </th>
                <SortHeader
                  label="Year"
                  column="year"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={handleSort}
                />
                <SortHeader
                  label="Status"
                  column="status"
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSort={handleSort}
                />
                <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading || !yearId ? (
                <TableLoadingRow colSpan={8} label="Loading grade forms" />
              ) : error ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-sm text-red-600"
                    role="alert"
                  >
                    {getApiErrorMessage(error, "Could not load grade forms")}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-sm text-muted"
                  >
                    No grade forms found. Click Add to create one.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const appreciationState = appreciationBadgeState(item.appreciation);
                  const appreciationLabel =
                    appreciationState === "configured"
                      ? `${item.appreciation?.levelCount ?? 0} levels`
                      : appreciationState === "disabled"
                        ? "Disabled"
                        : appreciationState === "review"
                          ? "Review needed"
                          : "Configure";
                  const appreciationTitle =
                    appreciationState === "review"
                      ? "Saved levels no longer fit the average scale. Review them."
                      : appreciationState === "configured"
                        ? "Edit Grade Form appreciation"
                        : appreciationState === "disabled"
                          ? "Appreciation is configured but disabled; open to enable or edit."
                          : "Configure Grade Form appreciation";
                  return (
                  <tr
                    key={item.id}
                    className={`border-b border-stone-100 last:border-b-0 odd:bg-white even:bg-primary-soft/50 ${isFetching ? "opacity-70" : ""}`}
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-foreground">
                      {item.id}
                    </td>
                    <td className="px-5 py-4 font-medium text-foreground">
                      {item.title}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setDrawerForm(item)}
                        className="max-w-[14rem] cursor-pointer truncate text-left text-sm font-medium text-primary hover:text-primary-hover hover:underline"
                        title={
                          item.classNames.length > 0
                            ? item.classNames.join(", ")
                            : "Assign classes"
                        }
                      >
                        {item.classNames.length > 0
                          ? item.classNames.join(", ")
                          : "Assign classes"}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        href={`/grade-forms/${item.id}/details`}
                        className="text-sm font-medium text-primary hover:text-primary-hover hover:underline"
                      >
                        {item.detailCount}{" "}
                        {item.detailCount === 1 ? "detail" : "details"}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setAppreciationForm(item)}
                        title={appreciationTitle}
                        aria-label={`${appreciationTitle}: ${item.title}`}
                        className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border bg-white px-3 text-sm font-medium hover:bg-primary-soft hover:text-primary ${
                          appreciationState === "review"
                            ? "border-amber-300 text-amber-800"
                            : "border-border"
                        }`}
                      >
                        <Award aria-hidden className="h-4 w-4" />
                        {appreciationLabel}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-foreground">
                      {item.yearTitle}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-foreground">
                      {item.status ? "Active" : "Inactive"}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/grade-forms/${item.id}/edit`}
                          aria-label={`Edit ${item.title}`}
                          title="Edit"
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-white hover:bg-primary-soft hover:text-primary"
                        >
                          <Pencil aria-hidden className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          aria-label={`Delete ${item.title}`}
                          title="Delete"
                          disabled={deleteState.isLoading}
                          onClick={() => {
                            setDeleteError(null);
                            setPendingDelete({ id: item.id, title: item.title });
                          }}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-white hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 aria-hidden className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pagination && totalPages > 0 ? (
          <TablePagination
            page={page}
            totalPages={totalPages}
            total={pagination.total}
            label="grade forms"
            disabled={isFetching}
            onPageChange={(next) => setPage(next)}
          />
        ) : null}
      </article>

      {drawerForm ? (
        <GradeFormClassesDrawer
          form={drawerForm}
          onClose={() => setDrawerForm(null)}
        />
      ) : null}

      {appreciationForm ? (
        <GradeFormAppreciationDrawer
          form={appreciationForm}
          onClose={() => setAppreciationForm(null)}
        />
      ) : null}

      {pendingDelete ? (
        <ConfirmDeleteDialog
          title="Delete grade form"
          description={`Delete ${pendingDelete.title}? This cannot be undone.`}
          error={deleteError}
          busy={deleteState.isLoading}
          onCancel={() => {
            setPendingDelete(null);
            setDeleteError(null);
          }}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
    </div>
  );
}
