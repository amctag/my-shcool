"use client";

import { useSyncExternalStore, type ReactNode } from "react";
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
  GRADE_CARD_RESULT_LABELS,
  buildGradeCardGroups,
  buildGradeCardRows,
  buildGradeCardTypeViews,
  formatMarkValue,
  formatScoreValue,
  gradeCardMaxTotal,
  hasAllocationIncompleteParent,
  hasIncompleteParent,
  isCalculatedSubtotal,
  resolveGradeCardLocale,
  type GradeCardCourseRow,
  type GradeCardLocale,
  type GradeCardResult,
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

type TableProps = {
  labels: GradeCardLabels;
  rows: GradeCardCourseRow[];
  typeViews: GradeCardTypeView[];
  cells: Record<string, DashboardGradeCardCell>;
  averageScale: number;
  coefficientsTotal: number;
};

/** Row/column classes for components, subtotal parents and standalones. */
function courseRoleClass(row: GradeCardCourseRow): string {
  if (row.isParent) {
    return "grade-card-subtotal";
  }
  if (row.depth === 1) {
    return "grade-card-component";
  }
  return "grade-card-standalone";
}

function CourseTitle({
  row,
  labels,
  calculated,
}: {
  row: GradeCardCourseRow;
  labels: GradeCardLabels;
  calculated: boolean;
}) {
  return (
    <>
      {calculated ? (
        <span
          className="grade-card-sum-mark"
          title={labels.subtotal}
          aria-label={labels.subtotal}
        >
          Σ
        </span>
      ) : null}
      {row.course.courseTitle}
      {row.incomplete ? <IncompleteMark labels={labels} /> : null}
    </>
  );
}

function ResultValue({
  result,
  labels,
}: {
  result: GradeCardResult;
  labels: GradeCardLabels;
}) {
  return (
    <span className={`grade-card-result grade-card-result--${result}`}>
      {labels[result]}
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
}: TableProps) {
  const hasCourses = rows.length > 0;
  // Transposed layout: grade types are rows, so the summary block (marks sum,
  // average, result) is laid out as the trailing columns in that order.
  const summaryColumns = 3;
  const columnCount =
    2 + Math.max(rows.length, 1) + (hasCourses ? summaryColumns : 0);
  const gradeTypeIds = typeViews.map((type) => type.gradeTypeId);

  return (
    <>
      <thead>
        <tr>
          <th className="course-cell">{labels.gradeType}</th>
          <th className="max-mark-cell">{labels.maxMark}</th>
          {hasCourses ? (
            <>
              {rows.map((row) => (
                <th
                  key={row.course.classCourseId}
                  className={`course-cell ${courseRoleClass(row)}`}
                >
                  <CourseTitle
                    row={row}
                    labels={labels}
                    calculated={isCalculatedSubtotal(row, cells, gradeTypeIds)}
                  />
                </th>
              ))}
              <th className="course-cell summary-col">{labels.marksSum}</th>
              <th className="course-cell summary-col">{labels.scaledAverage}</th>
              <th className="course-cell summary-col">{labels.result}</th>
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
              {rows.map((row) => (
                <th
                  key={`max-${row.course.classCourseId}`}
                  className={`max-mark-cell ${courseRoleClass(row)}`}
                >
                  {formatMarkValue(row.course.coefficient)}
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
              <th className="max-mark-cell summary-col">{labels.emptyGrade}</th>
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
              {rows.map((row) => (
                <td
                  key={`${gradeType.detailId}-${row.course.classCourseId}`}
                  className={`grade-cell ${courseRoleClass(row)}`}
                >
                  {getCellDisplay(
                    cells,
                    row.course.courseId,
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
              <td className="grade-cell summary-col">
                <ResultValue result={gradeType.result} labels={labels} />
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
}: TableProps) {
  const gradeTypeColumns = Math.max(typeViews.length, 1);
  const columnCount = 2 + gradeTypeColumns;
  const gradeTypeIds = typeViews.map((type) => type.gradeTypeId);
  const groups = buildGradeCardGroups(rows);

  const typeCells = (render: (type: GradeCardTypeView) => ReactNode, key: string) =>
    typeViews.length > 0 ? (
      typeViews.map((type) => (
        <td key={`${key}-${type.detailId}`} className="grade-cell">
          {render(type)}
        </td>
      ))
    ) : (
      <td className="grade-cell">{labels.emptyGrade}</td>
    );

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
      {rows.length === 0 ? (
        <tbody>
          <tr>
            <td colSpan={columnCount} style={{ padding: "2rem" }}>
              {labels.noCourses}
            </td>
          </tr>
        </tbody>
      ) : (
        <>
          {groups.map((group) => (
            <tbody
              key={group.key}
              className={`grade-card-group ${
                group.isParentGroup ? "grade-card-group--parent" : ""
              }`}
            >
              {group.rows.map((row) => (
                <tr
                  key={row.course.classCourseId}
                  className={`grade-card-row ${courseRoleClass(row)}`}
                >
                  <td className="course-cell">
                    <CourseTitle
                      row={row}
                      labels={labels}
                      calculated={isCalculatedSubtotal(row, cells, gradeTypeIds)}
                    />
                  </td>
                  <td className="max-mark-cell">
                    {formatMarkValue(row.course.coefficient)}
                  </td>
                  {typeCells(
                    (type) =>
                      getCellDisplay(cells, row.course.courseId, type.gradeTypeId),
                    `${row.course.classCourseId}`,
                  )}
                </tr>
              ))}
            </tbody>
          ))}
          {/* Marks sum, Average and Result always stay together, in this order. */}
          <tbody className="grade-card-summary">
            <tr className="summary-row">
              <td className="course-cell">{labels.marksSum}</td>
              <td className="max-mark-cell">
                {coefficientsTotal > 0
                  ? formatMarkValue(coefficientsTotal)
                  : labels.emptyGrade}
              </td>
              {typeCells((type) => formatScoreValue(type.marksSum), "sum")}
            </tr>
            <tr className="summary-row">
              <td className="course-cell">{labels.scaledAverage}</td>
              <td className="max-mark-cell">
                {averageScale > 0
                  ? formatMarkValue(averageScale)
                  : labels.emptyGrade}
              </td>
              {typeCells((type) => type.displayAverage ?? "", "avg")}
            </tr>
            <tr className="summary-row summary-row--result">
              <td className="course-cell">{labels.result}</td>
              <td className="max-mark-cell">{labels.emptyGrade}</td>
              {typeCells(
                (type) => <ResultValue result={type.result} labels={labels} />,
                "result",
              )}
            </tr>
          </tbody>
        </>
      )}
    </>
  );
}

function gradeCardLabels(locale: GradeCardLocale) {
  const result = GRADE_CARD_RESULT_LABELS[locale];
  if (locale === "ar") {
    return {
      ...result,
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
      subtotal: "مجموع محسوب من المواد الفرعية",
      emptyGrade: "",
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

  if (locale === "fr") {
    return {
      ...result,
      title: "Bulletin de notes",
      studentName: "Nom de l’élève",
      classSection: "Classe et section",
      academicYear: "Année scolaire",
      issueDate: "Date d’émission",
      course: "Matière",
      gradeType: "Type d’évaluation",
      maxMark: "Note maximale",
      marksSum: "Total des notes",
      scaledAverage: "Moyenne",
      subtotal: "Total calculé à partir des sous-matières",
      emptyGrade: "",
      incompleteNote:
        "Total de la matière principale incomplet : au moins une sous-matière n’a pas de note enregistrée.",
      allocationIncompleteNote:
        "Total de la matière principale incomplet : son coefficient n’est pas encore entièrement réparti entre les sous-matières, ou une note manque.",
      conflictWarnings: "Avertissements de conflit",
      noForm: "Aucun modèle de bulletin n’est associé à cette classe pour l’année choisie.",
      noCourses: "Aucune matière pour cette classe.",
      noDetails: "Ce modèle de bulletin n’a pas encore de détails visibles.",
    };
  }

  return {
    ...result,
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
    subtotal: "Total calculated from component courses",
    emptyGrade: "",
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

/** Browser language, read after hydration (empty on the server). */
function usePreferredLanguage(): string {
  return useSyncExternalStore(
    () => () => {},
    () => navigator.language ?? "",
    () => "",
  );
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
  const preferredLanguage = usePreferredLanguage();
  const locale = resolveGradeCardLocale(textDirection, preferredLanguage);
  const labels = gradeCardLabels(locale);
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
      lang={locale}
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
