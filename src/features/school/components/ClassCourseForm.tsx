"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { selectAuthReady } from "@/features/auth/authSlice";
import { useGetClassesQuery } from "@/features/school/api/classesApi";
import {
  useCreateClassCourseMutation,
  useGetClassCourseQuery,
  useGetCoursesQuery,
  useUpdateClassCourseMutation,
  useGetClassCoursesQuery,
} from "@/features/school/api/coursesApi";
import { useSchoolYearFilter } from "@/features/school/useSchoolYearFilter";
import { useAppSelector } from "@/store/hooks";
import {
  buildParentOptions,
  formatCoefficient,
  type ParentCourseOption,
} from "@/features/school/classCourseHierarchy";
import type { SaveClassCourseBody } from "@/features/school/types";

const inputClass =
  "h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-foreground outline-none transition-colors duration-200 placeholder:text-muted/80 focus:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

type FormState = {
  classId: string;
  courseId: string;
  yearId: string;
  numberOfHours: string;
  coefficient: string;
  status: string;
  position: string;
  parentClassCourseId: string;
};

function emptyForm(): FormState {
  return {
    classId: "",
    courseId: "",
    yearId: "",
    numberOfHours: "",
    coefficient: "1",
    status: "1",
    position: "",
    parentClassCourseId: "",
  };
}

function Field({
  id,
  label,
  required,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label htmlFor={id} className="block min-w-0 flex-1">
      <span className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
        {required ? " *" : ""}
      </span>
      {children}
    </label>
  );
}

export function ClassCourseForm({
  classCourseId,
  readOnly = false,
}: {
  classCourseId?: number;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const authReady = useAppSelector(selectAuthReady);
  const isEdit = Boolean(classCourseId) && !readOnly;
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: item, isLoading } = useGetClassCourseQuery(classCourseId ?? 0, {
    skip: !authReady || !classCourseId,
  });
  const { data: classesData } = useGetClassesQuery(
    { page: 1, limit: 20 },
    { skip: !authReady },
  );
  const { data: courses = [] } = useGetCoursesQuery(undefined, {
    skip: !authReady,
  });
  const { years, yearId: globalYearId, setYearId } =
    useSchoolYearFilter(authReady);
  const [createItem, createState] = useCreateClassCourseMutation();
  const [updateItem, updateState] = useUpdateClassCourseMutation();
  const saving = createState.isLoading || updateState.isLoading;
  const classes = classesData?.items ?? [];
  const courseOptions = useMemo(
    () =>
      courses.filter(
        (course) => course.status || String(course.id) === form.courseId,
      ),
    [courses, form.courseId],
  );
  const parentQuery = useGetClassCoursesQuery(
    {
      page: 1,
      limit: 100,
      classId: Number(form.classId) || undefined,
      yearId: Number(form.yearId) || undefined,
    },
    { skip: !authReady || !form.classId || !form.yearId },
  );
  const currentCoefficient = Math.max(0, Number(form.coefficient) || 0);
  const currentParentId =
    form.parentClassCourseId === "" ? null : Number(form.parentClassCourseId);
  const parentOptions = useMemo(
    () =>
      buildParentOptions(parentQuery.data?.items ?? [], {
        id: classCourseId,
        coefficient: currentCoefficient,
        parentClassCourseId: currentParentId,
        childCoefficientTotal: item?.childCoefficientTotal ?? 0,
        savedParentClassCourseId: item ? item.parentClassCourseId : null,
        savedCoefficient: item ? Number(item.coefficient) : 0,
      }),
    [
      parentQuery.data?.items,
      classCourseId,
      currentCoefficient,
      currentParentId,
      item,
    ],
  );
  const selectedParent: ParentCourseOption | null =
    parentOptions.find((option) => option.id === currentParentId) ?? null;
  const hasComponents = (item?.childCoefficientTotal ?? 0) > 0;
  const selectedParentAfterSave = selectedParent
    ? Math.max(0, selectedParent.remaining - currentCoefficient)
    : null;

  useEffect(() => {
    if (classCourseId || form.yearId || !globalYearId) {
      return;
    }
    setForm((currentForm) =>
      currentForm.yearId
        ? currentForm
        : { ...currentForm, yearId: String(globalYearId) },
    );
  }, [classCourseId, form.yearId, globalYearId]);

  useEffect(() => {
    if (!item) {
      return;
    }
    setForm({
      classId: String(item.classId),
      courseId: String(item.courseId),
      yearId: String(item.yearId),
      numberOfHours: item.numberOfHours == null ? "" : String(item.numberOfHours),
      coefficient: String(item.coefficient),
      status: item.status ? "1" : "0",
      position: String(item.position ?? 0),
      parentClassCourseId: item.parentClassCourseId == null ? "" : String(item.parentClassCourseId),
    });
  }, [item]);

  async function onSave() {
    setFormError(null);
    const classId = Number(form.classId);
    const courseId = Number(form.courseId);
    const yearId = Number(form.yearId);
    if (!classId || !courseId || !yearId) {
      setFormError("Class, course, and year are required");
      return;
    }

    const hours = form.numberOfHours.trim();
    if (form.parentClassCourseId !== "") {
      const parentId = Number(form.parentClassCourseId);
      if (!parentId || parentId === classCourseId) {
        setFormError("A class course cannot be its own parent.");
        return;
      }
      const option = parentOptions.find((candidate) => candidate.id === parentId);
      if (parentQuery.isSuccess && !option) {
        setFormError(
          "The selected parent course is not available for this class and academic year.",
        );
        return;
      }
      if (option && !option.fits) {
        setFormError(
          `The component coefficient (${formatCoefficient(currentCoefficient)}) exceeds the remaining parent coefficient (${formatCoefficient(option.remaining)}).`,
        );
        return;
      }
    }

    const body: SaveClassCourseBody = {
      classId,
      courseId,
      yearId,
      coefficient: form.coefficient.trim() === "" ? 1 : Number(form.coefficient),
      numberOfHours: hours === "" ? null : Number(hours),
      status: form.status !== "0",
      position: form.position.trim() === "" ? undefined : Number(form.position),
      parentClassCourseId: form.parentClassCourseId === "" ? null : Number(form.parentClassCourseId),
    };

    try {
      if (classCourseId) {
        await updateItem({ id: classCourseId, body }).unwrap();
      } else {
        await createItem(body).unwrap();
      }
      router.push("/class-courses");
    } catch (caught) {
      setFormError(getApiErrorMessage(caught, "Could not save class course"));
    }
  }

  if (classCourseId && isLoading) {
    return <p className="text-sm text-muted">Loading class course…</p>;
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!readOnly) {
          void onSave();
        }
      }}
      className="rounded-3xl border border-border bg-white p-6 shadow-sm sm:p-8"
    >
      <h1 className="mb-8 text-center text-3xl font-semibold tracking-tight text-foreground">
        {readOnly
          ? "View class course"
          : isEdit
            ? "Edit class course"
            : "Add class course"}
      </h1>
      <fieldset disabled={readOnly} className="min-w-0 border-0 p-0">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="classId" label="Class" required>
            <select
              id="classId"
              required
              value={form.classId}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  classId: event.target.value,
                  parentClassCourseId: "",
                }))
              }
              className={`${inputClass} cursor-pointer`}
            >
              <option value="">Choose class</option>
              {classes.map((itemClass) => (
                <option key={itemClass.id} value={String(itemClass.id)}>
                  {itemClass.className} ({itemClass.stageTitle})
                </option>
              ))}
            </select>
          </Field>
          <Field id="courseId" label="Course" required>
            <select
              id="courseId"
              required
              value={form.courseId}
              onChange={(event) =>
                setForm((current) => ({ ...current, courseId: event.target.value }))
              }
              className={`${inputClass} cursor-pointer`}
            >
              <option value="">Choose course</option>
              {courseOptions.map((course) => (
                <option key={course.id} value={String(course.id)}>
                  {course.title}
                </option>
              ))}
            </select>
          </Field>
          <Field id="yearId" label="Year" required>
            <select
              id="yearId"
              required
              value={form.yearId}
              onChange={(event) => {
                const nextYearId = event.target.value;
                setForm((current) => ({
                  ...current,
                  yearId: nextYearId,
                  parentClassCourseId: "",
                }));
                const parsed = Number(nextYearId);
                if (parsed > 0) {
                  setYearId(parsed);
                }
              }}
              className={`${inputClass} cursor-pointer`}
            >
              <option value="">Choose year</option>
              {years.map((year) => (
                <option key={year.id} value={String(year.id)}>
                  {year.title}
                  {year.isCurrent ? " (current)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field id="parentClassCourseId" label="Parent course">
            <select
              id="parentClassCourseId"
              value={form.parentClassCourseId}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  parentClassCourseId: event.target.value,
                }))
              }
              disabled={readOnly || hasComponents}
              aria-describedby="parentClassCourse-help"
              className={`${inputClass} cursor-pointer disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-muted`}
            >
              <option value="">No parent course</option>
              {parentOptions.map((candidate) => (
                <option key={candidate.id} value={String(candidate.id)}>
                  {candidate.courseTitle} — coefficient {formatCoefficient(candidate.coefficient)},
                  remaining {formatCoefficient(candidate.remaining)}
                  {candidate.isCurrentParent ? " (current)" : ""}
                  {candidate.status ? "" : " (inactive)"}
                </option>
              ))}
            </select>
            <span
              id="parentClassCourse-help"
              className="mt-1.5 block text-xs text-muted"
            >
              {hasComponents
                ? "This course already has components, so it cannot become a component itself."
                : "Optional. Only top-level courses from the same class and academic year can be parents."}
            </span>
          </Field>
          <Field id="numberOfHours" label="Hours per week">
            <input
              id="numberOfHours"
              type="number"
              min={0}
              max={40}
              value={form.numberOfHours}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  numberOfHours: event.target.value,
                }))
              }
              placeholder="5"
              className={inputClass}
            />
          </Field>
          <Field id="coefficient" label="Coefficient">
            <input
              id="coefficient"
              type="number"
              min={0}
              step="0.25"
              value={form.coefficient}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  coefficient: event.target.value,
                }))
              }
              className={inputClass}
            />
          </Field>
          <Field id="status" label="Status">
            <select
              id="status"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({ ...current, status: event.target.value }))
              }
              className={`${inputClass} cursor-pointer`}
            >
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </Field>
        </div>
        {selectedParent ? (
          <div className="mt-4 rounded-xl border border-border bg-primary-soft/40 px-4 py-3 text-sm">
            <p className="font-medium text-foreground">
              Parent: {selectedParent.courseTitle}
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-muted sm:grid-cols-4">
              <div>
                <dt className="text-xs uppercase tracking-wide">Parent coefficient</dt>
                <dd className="tabular-nums text-foreground">{formatCoefficient(selectedParent.coefficient)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide">Allocated</dt>
                <dd className="tabular-nums text-foreground">{formatCoefficient(selectedParent.allocated)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide">Remaining</dt>
                <dd className="tabular-nums text-foreground">{formatCoefficient(selectedParent.remaining)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide">After saving</dt>
                <dd className={`tabular-nums ${selectedParent.fits ? "text-foreground" : "text-red-600"}`}>
                  {selectedParentAfterSave == null
                    ? ""
                    : formatCoefficient(selectedParentAfterSave)}
                  {selectedParent.fits ? "" : " (exceeds parent)"}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
        {formError ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {formError}
          </div>
        ) : null}
        {readOnly ? null : (
          <div className="mt-8 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setForm(emptyForm())}
              className="h-11 cursor-pointer rounded-xl bg-primary px-5 text-sm font-medium text-on-primary hover:bg-primary-hover"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 cursor-pointer rounded-xl bg-foreground px-5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        )}
      </fieldset>
    </form>
  );
}
