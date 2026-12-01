"use client";

import { BackLink } from "@/components/dashboard/BackLink";
import { LoadingDots } from "@/components/dashboard/TableLoading";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { selectAuthReady } from "@/features/auth/authSlice";
import { useGetGradeCardQuery } from "@/features/school/api/gradesApi";
import {
  GRADE_FORM_TABLE_FORMAT,
  gradeCardCellKey,
  resolveGradeFormTableFormat,
  type DashboardGradeCardCell,
  type DashboardGradeCardResponse,
} from "@/features/school/types";
import {
  buildGradeCardRows,
  buildGradeCardTypeViews,
  formatMarkValue,
  formatScoreValue,
  gradeCardMaxTotal,
  hasAllocationIncompleteParent,
  hasIncompleteParent,
  type GradeCardCourseRow,
  type GradeCardTypeView,
} from "@/features/school/gradeCardPresentation";
import { useAppSelector } from "@/store/hooks";
import "./grade-card-document.css";

type OpenGradeTableProps = {
  registrationId: number;
  yearId: number;
  classId: number;
  sectionId: number;
};

function formatIssueDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}/${month}/${day}`;
}

function getCellDisplay(
  cells: Record<string, DashboardGradeCardCell>,
  courseId: number,
  gradeTypeId: number,
): string {
  const cell = cells[gradeCardCellKey(courseId, gradeTypeId)];
  return cell?.display ?? "";
}

type GradeCardLabels = ReturnType<typeof gradeCardLabels>;

function IncompleteMark({ labels }: { labels: GradeCardLabels }) {
  return (
    <span
      className="grade-card-incomplete"
      title={labels.incompleteNote}
      aria-label={labels.incomplete}
    >
      *
    </span>
  );
}

function GradeCardTableCourseOnTop({
  labels,
  rows,
  typeViews,
  cells,
  averageScale,
  coefficientsTotal,
}: {
  labels: GradeCardLabels;
  rows: GradeCardCourseRow[];
  typeViews: GradeCardTypeView[];
  cells: Record<string, DashboardGradeCardCell>;
  averageScale: number;
  coefficientsTotal: number;
}) {
  const hasCourses = rows.length > 0;
  const summaryColumns = 2;
  const columnCount =
    2 + Math.max(rows.length, 1) + (hasCourses ? summaryColumns : 0);

  return (
    <>
      <thead>
        <tr>
          <th className="course-cell">{labels.gradeType}</th>
          <th className="max-mark-cell">{labels.maxMark}</th>
          {hasCourses ? (
            <>
              {rows.map(({ course, isParent, incomplete }) => (
                <th
                  key={course.classCourseId}
                  className={`course-cell ${
                    isParent ? "grade-card-course--parent" : ""
                  } ${
                    course.parentClassCourseId != null
                      ? "grade-card-course--child"
                      : ""
                  }`}
                >
                  {course.courseTitle}
                  {incomplete ? <IncompleteMark labels={labels} /> : null}
                </th>
              ))}
              <th className="course-cell summary-col">{labels.marksSum}</th>
              <th className="course-cell summary-col">{labels.scaledAverage}</th>
            </>
          ) : (
            <th>—</th>
          )}
        </tr>
        <tr>
          <th className="max-mark-cell">{labels.maxMark}</th>
          <th className="max-mark-cell">
            {coefficientsTotal > 0 ? formatMarkValue(coefficientsTotal) : ""}
          </th>
          {hasCourses ? (
            <>
              {rows.map(({ course }) => (
                <th
                  key={`max-${course.classCourseId}`}
                  className="max-mark-cell"
                >
                  {formatMarkValue(course.coefficient)}
                </th>
              ))}
              <th className="max-mark-cell summary-col">
                {coefficientsTotal > 0
                  ? formatMarkValue(coefficientsTotal)
                  : labels.emptyGrade}
              </th>
              <th className="max-mark-cell summary-col">
                {averageScale > 0
                  ? formatMarkValue(averageScale)
                  : labels.emptyGrade}
              </th>
            </>
          ) : (
            <th>—</th>
          )}
        </tr>
      </thead>
      <tbody>
        {typeViews.length === 0 ? (
          <tr>
            <td colSpan={columnCount} style={{ padding: "2rem" }}>
              {labels.noDetails}
            </td>
          </tr>
        ) : !hasCourses ? (
          <tr>
            <td colSpan={columnCount} style={{ padding: "2rem" }}>
              {labels.noCourses}
            </td>
          </tr>
        ) : (
          typeViews.map((gradeType) => (
            <tr key={gradeType.detailId}>
              <td className="course-cell">{gradeType.title}</td>
              <td className="max-mark-cell">{labels.emptyGrade}</td>
              {rows.map(({ course }) => (
                <td
                  key={`${gradeType.detailId}-${course.classCourseId}`}
                  className="grade-cell"
                >
                  {getCellDisplay(
                    cells,
                    course.courseId,
                    gradeType.gradeTypeId,
                  )}
                </td>
              ))}
              <td className="grade-cell summary-col">
                {formatScoreValue(gradeType.marksSum)}
              </td>
              <td className="grade-cell summary-col">
                {gradeType.displayAverage ?? ""}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </>
  );
}

function GradeCardTableGradeOnTop({
  labels,
  rows,
  typeViews,
  cells,
  averageScale,
  coefficientsTotal,
}: {
  labels: GradeCardLabels;
  rows: GradeCardCourseRow[];
  typeViews: GradeCardTypeView[];
  cells: Record<string, DashboardGradeCardCell>;
  averageScale: number;
  coefficientsTotal: number;
}) {
  const gradeTypeColumns = Math.max(typeViews.length, 1);
  const columnCount = 2 + gradeTypeColumns;

  return (
    <>
      <thead>
        <tr>
          <th className="course-cell">{labels.course}</th>
          <th className="max-mark-cell">{labels.maxMark}</th>
          {typeViews.length > 0 ? (
            typeViews.map((gradeType) => (
              <th key={gradeType.detailId} className="grade-type-cell">
                {gradeType.title}
              </th>
            ))
          ) : (
            <th>—</th>
          )}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={columnCount} style={{ padding: "2rem" }}>
              {labels.noCourses}
            </td>
          </tr>
        ) : (
          <>
            {rows.map(({ course, isParent, incomplete }) => (
              <tr key={course.classCourseId}>
                <td
                  className={`course-cell ${
                    isParent ? "grade-card-course--parent" : ""
                  } ${
                    course.parentClassCourseId != null
                      ? "grade-card-course--child"
                      : ""
                  }`}
                >
                  {course.courseTitle}
                  {incomplete ? <IncompleteMark labels={labels} /> : null}
                </td>
                <td className="max-mark-cell">
                  {formatMarkValue(course.coefficient)}
                </td>
                {typeViews.length > 0 ? (
                  typeViews.map((gradeType) => (
                    <td
                      key={`${course.classCourseId}-${gradeType.detailId}`}
                      className="grade-cell"
                    >
                      {getCellDisplay(
                        cells,
                        course.courseId,
                        gradeType.gradeTypeId,
                      )}
                    </td>
                  ))
                ) : (
                  <td className="grade-cell">{labels.emptyGrade}</td>
                )}
              </tr>
            ))}
            <tr className="summary-row">
              <td className="course-cell">{labels.marksSum}</td>
              <td className="max-mark-cell">
                {coefficientsTotal > 0
                  ? formatMarkValue(coefficientsTotal)
                  : labels.emptyGrade}
              </td>
              {typeViews.length > 0 ? (
                typeViews.map((gradeType) => (
                  <td key={`sum-${gradeType.detailId}`} className="grade-cell">
                    {formatScoreValue(gradeType.marksSum)}
                  </td>
                ))
              ) : (
                <td className="grade-cell">{labels.emptyGrade}</td>
              )}
            </tr>
            <tr className="summary-row">
              <td className="course-cell">{labels.scaledAverage}</td>
              <td className="max-mark-cell">
                {averageScale > 0
                  ? formatMarkValue(averageScale)
                  : labels.emptyGrade}
              </td>
              {typeViews.length > 0 ? (
                typeViews.map((gradeType) => (
                  <td key={`avg-${gradeType.detailId}`} className="grade-cell">
                    {gradeType.displayAverage ?? ""}
                  </td>
                ))
              ) : (
                <td className="grade-cell">{labels.emptyGrade}</td>
              )}
            </tr>
          </>
        )}
      </tbody>
    </>
  );
}

function gradeCardLabels(isRtl: boolean) {
  if (isRtl) {
    return {
      title: "بطاقة علامات",
      studentName: "اسم التلميذ",
      classSection: "الصف و الشعبة",
      academicYear: "العام الدراسي",
      issueDate: "تاريخ الإصدار",
      course: "المادة",
      gradeType: "نوع العلامة",
      maxMark: "العلامة القصوى",
      marksSum: "مجموع العلامات",
      scaledAverage: "المعدل",
      emptyGrade: "",
      incomplete: "غير مكتمل",
      incompleteNote:
        "علامة الأم غير مكتملة: ليست كل المواد الفرعية لها علامة محفوظة.",
      allocationIncompleteNote:
        "علامة الأم غير مكتملة: لم يتم توزيع كامل معامل المادة الرئيسية على المواد الفرعية بعد، أو أن بعض العلامات غير محفوظة.",
      conflictWarnings: "تحذيرات التعارض",
      noForm: "لا يوجد نموذج علامات مرتبط بهذا الصف للعام المحدد.",
      noCourses: "لا توجد مواد لهذا الصف.",
      noDetails: "لا توجد تفاصيل ظاهرة في نموذج العلامات.",
    };
  }

  return {
    title: "Grade card",
    studentName: "Student name",
    classSection: "Class & section",
    academicYear: "Academic year",
    issueDate: "Issue date",
    course: "Course",
    gradeType: "Grade type",
    maxMark: "Max mark",
    marksSum: "Marks sum",
    scaledAverage: "Average",
    emptyGrade: "",
    incomplete: "Incomplete",
    incompleteNote:
      "Parent total is incomplete: at least one component has no saved grade.",
    allocationIncompleteNote:
      "Parent total is incomplete: its coefficient is not yet fully allocated to component courses, or a component has no saved grade.",
    conflictWarnings: "Conflict warnings",
    noForm: "No grade form is assigned to this class for the selected year.",
    noCourses: "No courses found for this class.",
    noDetails: "This grade form has no visible details yet.",
  };
}

export function GradeCardDocument({
  data,
  showConflictWarnings = true,
}: {
  data: DashboardGradeCardResponse;
  showConflictWarnings?: boolean;
}) {
  const issueDate = formatIssueDate(new Date());
  const { student, gradeForm, courses, gradeTypes } = data;
  const cells = data.cells ?? {};
  const textDirection = gradeForm?.direction === "rtl" ? "rtl" : "ltr";
  const isRtl = textDirection === "rtl";
  const labels = gradeCardLabels(isRtl);
  const tableFormat = resolveGradeFormTableFormat(gradeForm?.tableFormat);
  const courseOnTop = tableFormat === GRADE_FORM_TABLE_FORMAT.courseOnTop;
  const classSectionLabel = `${student.className}/${student.sectionTitle}`;
  const averageScale = Number(gradeForm?.average ?? 0);
  const rows = buildGradeCardRows(courses);
  const coefficientsTotal = gradeCardMaxTotal(rows, data.coefficientsTotal);
  const typeViews = buildGradeCardTypeViews(gradeTypes, coefficientsTotal);
  const incompleteParents = hasIncompleteParent(rows);
  const allocationIncomplete = hasAllocationIncompleteParent(rows);
  const conflictWarnings = data.conflictWarnings ?? [];

  return (
    <article
      dir={textDirection}
      lang={isRtl ? "ar" : "en"}
      className={`grade-card-document grade-card-document--${textDirection} grade-card-document--${tableFormat}`}
    >
      <header className="grade-card-header">
        <h1 className="grade-card-title">{labels.title}</h1>
        <div className="grade-card-meta">
          <span className="grade-card-meta-label">{labels.studentName}</span>
          <span className="grade-card-meta-value">{student.studentName}</span>
          <span className="grade-card-meta-label">{labels.academicYear}</span>
          <span className="grade-card-meta-value">{student.yearTitle}</span>
          <span className="grade-card-meta-label">{labels.classSection}</span>
          <span className="grade-card-meta-value">{classSectionLabel}</span>
          <span className="grade-card-meta-label">{labels.issueDate}</span>
          <span className="grade-card-meta-value">{issueDate}</span>
        </div>
      </header>

      {showConflictWarnings && conflictWarnings.length > 0 ? (
        <aside className="grade-card-conflict-warnings" role="alert">
          <strong className="grade-card-conflict-warnings__title">
            {labels.conflictWarnings}
          </strong>
          <ul>
            {conflictWarnings.map((warning, index) => (
              <li key={`${index}-${warning}`}>{warning}</li>
            ))}
          </ul>
        </aside>
      ) : null}

      {!gradeForm ? (
        <p className="grade-card-message">{labels.noForm}</p>
      ) : null}

      <div className="grade-card-table-wrap" dir={textDirection}>
        <table
          className={`grade-card-table grade-card-table--${tableFormat}`}
          dir={textDirection}
        >
          {courseOnTop ? (
            <GradeCardTableCourseOnTop
              labels={labels}
              rows={rows}
              typeViews={typeViews}
              cells={cells}
              averageScale={averageScale}
              coefficientsTotal={coefficientsTotal}
            />
          ) : (
            <GradeCardTableGradeOnTop
              labels={labels}
              rows={rows}
              typeViews={typeViews}
              cells={cells}
              averageScale={averageScale}
              coefficientsTotal={coefficientsTotal}
            />
          )}
        </table>
      </div>

      {incompleteParents ? (
        <p className="grade-card-note">
          <span className="grade-card-incomplete">*</span>{" "}
          {allocationIncomplete
            ? labels.allocationIncompleteNote
            : labels.incompleteNote}
        </p>
      ) : null}

      {gradeForm && !courseOnTop && typeViews.length === 0 && rows.length > 0 ? (
        <p className="grade-card-message">{labels.noDetails}</p>
      ) : null}
    </article>
  );
}

export function OpenGradeTable({
  registrationId,
  yearId,
  classId,
  sectionId,
}: OpenGradeTableProps) {
  const authReady = useAppSelector(selectAuthReady);

  const { data, error, isLoading } = useGetGradeCardQuery(
    { registrationId, yearId, classId, sectionId },
    { skip: !authReady || registrationId <= 0 },
  );

  if (isLoading) {
    return (
      <div className="grade-card-page">
        <div className="grade-card-loading">
          <LoadingDots label="Loading grade card" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="grade-card-page">
        <p className="grade-card-loading text-red-600" role="alert">
          {getApiErrorMessage(error, "Could not load grade card")}
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="grade-card-page">
        <p className="grade-card-loading text-red-600" role="alert">
          Grade card not found.
        </p>
      </div>
    );
  }

  return <GradeCardDocument data={data} />;
}

type OpenGradeViewProps = {
  registrationId: number;
  yearId: number;
  classId: number;
  sectionId: number;
  standalone?: boolean;
};

export function OpenGradeView({
  registrationId,
  yearId,
  classId,
  sectionId,
  standalone = false,
}: OpenGradeViewProps) {
  const backHref = `/export-grade-card?yearId=${yearId}&classId=${classId}&sectionId=${sectionId}`;

  if (standalone) {
    return (
      <div className="grade-card-page">
        <div className="grade-card-toolbar">
          <BackLink href={backHref}>Back</BackLink>
          <button type="button" onClick={() => window.print()}>
            Print / PDF
          </button>
        </div>
        <OpenGradeTable
          registrationId={registrationId}
          yearId={yearId}
          classId={classId}
          sectionId={sectionId}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <BackLink
        href={backHref}
      >
        Back to export grade card
      </BackLink>
      <OpenGradeTable
        registrationId={registrationId}
        yearId={yearId}
        classId={classId}
        sectionId={sectionId}
      />
    </div>
  );
}
