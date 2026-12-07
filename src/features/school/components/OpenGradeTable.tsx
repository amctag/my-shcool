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
  applyLabelOverrides,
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
import {
  EXTRA_CARD_LABELS,
  cardStyleVariables,
  resolveCardLayout,
  visibilityOf,
  type GradeCardPresentation,
  type GradeCardVisibility,
} from "@/features/school/gradeCardSettings";
import { useAppSelector } from "@/store/hooks";
import { GradeCardFooter, GradeCardSchoolHeader } from "./GradeCardBranding";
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

type GradeCardLabels = ReturnType<typeof resolveCardLabels>;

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
  summary: SummaryLine[];
};

type SummaryKey = "marksSum" | "average" | "result" | "rank" | "appreciation";
type SummaryLine = { key: SummaryKey; label: string };

/**
 * Summary lines in their fixed order (marks sum → average → result, then rank
 * and appreciation), filtered by the year's visibility settings. Hiding a
 * line only hides it on paper; the values are calculated the same way.
 */
function summaryLines(
  labels: GradeCardLabels,
  visibility: GradeCardVisibility,
  hasRanks: boolean,
  hasAppreciation: boolean,
): SummaryLine[] {
  const lines: SummaryLine[] = [];
  if (visibility.totalGrades) lines.push({ key: "marksSum", label: labels.marksSum });
  if (visibility.average) lines.push({ key: "average", label: labels.scaledAverage });
  if (visibility.result) lines.push({ key: "result", label: labels.result });
  if (visibility.ranking && hasRanks) lines.push({ key: "rank", label: labels.ranking });
  // The backend decides whether a complete result has an appreciation: a
  // custom Grade Form configuration or the letter average of a letter form.
  if (visibility.appreciation && hasAppreciation) {
    lines.push({ key: "appreciation", label: labels.appreciation });
  }
  return lines;
}

function SummaryValue({
  line,
  type,
  labels,
}: {
  line: SummaryLine;
  type: GradeCardTypeView;
  labels: GradeCardLabels;
}) {
  switch (line.key) {
    case "marksSum":
      return <>{formatScoreValue(type.marksSum)}</>;
    case "average":
      return <>{type.displayAverage ?? ""}</>;
    case "result":
      return <ResultValue result={type.result} labels={labels} />;
    case "rank":
      return <>{type.rank ?? ""}</>;
    case "appreciation":
      // Calculated by the backend; never derived from the displayed average.
      return <>{type.result === "incomplete" ? "" : (type.appreciation ?? "")}</>;
  }
}

function summaryMax(
  line: SummaryLine,
  coefficientsTotal: number,
  averageScale: number,
): string {
  if (line.key === "marksSum" && coefficientsTotal > 0) {
    return formatMarkValue(coefficientsTotal);
  }
  if (line.key === "average" && averageScale > 0) {
    return formatMarkValue(averageScale);
  }
  return "";
}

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
}: {
  row: GradeCardCourseRow;
  labels: GradeCardLabels;
  calculated: boolean;
}) {
  return (
    <>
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
  summary,
}: TableProps) {
  const hasCourses = rows.length > 0;
  // Transposed layout: grade types are rows, so the summary block (marks sum,
  // average, result) is laid out as the trailing columns in that order.
  const summaryColumns = summary.length;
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
              {summary.map((line) => (
                <th key={line.key} className="course-cell summary-col">
                  {line.label}
                </th>
              ))}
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
              {summary.map((line) => (
                <th key={line.key} className="max-mark-cell summary-col">
                  {summaryMax(line, coefficientsTotal, averageScale)}
                </th>
              ))}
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
              {summary.map((line) => (
                <td key={line.key} className="grade-cell summary-col">
                  <SummaryValue line={line} type={gradeType} labels={labels} />
                </td>
              ))}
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
  summary,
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
                  className={`grade-card-row ${courseRoleClass(row)} ${
                    rows.indexOf(row) % 2 === 1 ? "grade-card-row--alt" : ""
                  }`}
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
          {summary.length > 0 ? (
            <tbody className="grade-card-summary">
              {summary.map((line) => (
                <tr
                  key={line.key}
                  className={`summary-row ${
                    line.key === "result" ? "summary-row--result" : ""
                  }`}
                >
                  <td className="course-cell">{line.label}</td>
                  <td className="max-mark-cell">
                    {summaryMax(line, coefficientsTotal, averageScale)}
                  </td>
                  {typeCells(
                    (type) => (
                      <SummaryValue line={line} type={type} labels={labels} />
                    ),
                    line.key,
                  )}
                </tr>
              ))}
            </tbody>
          ) : null}
        </>
      )}
    </>
  );
}

/**
 * Built-in labels in the card language, then the year's custom labels on
 * top (empty custom label = built-in). Result labels only rename the
 * backend's passed/failed/incomplete result.
 */
function resolveCardLabels(
  locale: GradeCardLocale,
  settings: GradeCardPresentation | null | undefined,
) {
  const builtIn = { ...gradeCardLabels(locale), ...EXTRA_CARD_LABELS[locale] };
  const labels = applyLabelOverrides(builtIn, settings?.labels, {
    studentName: "studentName",
    studentNumber: "studentNumber",
    classSection: "classSection",
    academicYear: "academicYear",
    issueDate: "exportDate",
    course: "courses",
    gradeType: "gradeType",
    maxMark: "maxGrade",
    marksSum: "totalGrades",
    scaledAverage: "average",
    ranking: "ranking",
    appreciation: "appreciation",
    result: "result",
    passed: "passed",
    failed: "failed",
    incomplete: "incomplete",
    notice: "notice",
    absenceDays: "absenceDays",
    schoolSignature: "schoolSignature",
    parentSignature: "parentSignature",
  });
  const title = settings?.header.cardTitle.trim();
  return title ? { ...labels, title } : labels;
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

type MetaItem = { key: string; label: string | null; value: string };

/**
 * Student details row. A label can be hidden while its value stays (e.g.
 * the student name); the export date and student number hide entirely.
 */
function metaItems(
  labels: GradeCardLabels,
  visibility: GradeCardVisibility,
  student: DashboardGradeCardResponse["student"],
  issueDate: string,
): MetaItem[] {
  const items: MetaItem[] = [
    {
      key: "student",
      label: visibility.studentNameLabel ? labels.studentName : null,
      value: student.studentName,
    },
    {
      key: "year",
      label: visibility.academicYearLabel ? labels.academicYear : null,
      value: student.yearTitle,
    },
    {
      key: "class",
      label: visibility.classSectionLabel ? labels.classSection : null,
      value: `${student.className}/${student.sectionTitle}`,
    },
  ];
  // Row 1: student | year — Row 2: class & section | issue date.
  if (visibility.exportDate) {
    items.push({ key: "date", label: labels.issueDate, value: issueDate });
  }
  if (visibility.studentNumber) {
    items.push({
      key: "number",
      label: labels.studentNumber,
      value: String(student.studentId),
    });
  }
  return items;
}

/**
 * Student details as one 4-column grid (label | value | label | value) so
 * label widths line up across rows. A value without its label takes both
 * cells of its pair; an odd last pair stretches over the whole row.
 */
function GradeCardMeta({ items }: { items: MetaItem[] }) {
  return (
    <dl className="grade-card-meta">
      {items.map((item, index) => {
        const lastOdd = index === items.length - 1 && index % 2 === 0;
        const valueSpan = item.label ? (lastOdd ? 3 : 1) : lastOdd ? 4 : 2;
        return (
          <div key={item.key} className="grade-card-meta-item">
            {item.label ? (
              <dt className="grade-card-meta-label">{item.label}</dt>
            ) : null}
            <dd
              className={`grade-card-meta-value grade-card-meta-value--span${valueSpan}`}
            >
              {item.value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function GradeCardDocument({
  data,
  showConflictWarnings = true,
  settingsOverride,
}: {
  data: DashboardGradeCardResponse;
  showConflictWarnings?: boolean;
  /** Live preview: unsaved settings drawn over the card's own settings. */
  settingsOverride?: GradeCardPresentation;
}) {
  const issueDate = formatIssueDate(new Date());
  const { student, gradeForm, courses, gradeTypes } = data;
  const settings = settingsOverride ?? data.cardSettings;
  const visibility = visibilityOf(settings);
  const cells = data.cells ?? {};
  // Saved per-year layout override, else the class Grade Form.
  const layout = resolveCardLayout(settings, gradeForm);
  const textDirection = layout.direction;
  const preferredLanguage = usePreferredLanguage();
  const locale = resolveGradeCardLocale(textDirection, preferredLanguage);
  const labels = resolveCardLabels(locale, settings);
  const tableFormat = resolveGradeFormTableFormat(layout.tableFormat);
  const courseOnTop = tableFormat === GRADE_FORM_TABLE_FORMAT.courseOnTop;
  const averageScale = Number(gradeForm?.average ?? 0);
  const rows = buildGradeCardRows(courses);
  const coefficientsTotal = gradeCardMaxTotal(rows, data.coefficientsTotal);
  const typeViews = buildGradeCardTypeViews(gradeTypes, coefficientsTotal);
  const incompleteParents = hasIncompleteParent(rows);
  const allocationIncomplete = hasAllocationIncompleteParent(rows);
  const conflictWarnings = data.conflictWarnings ?? [];
  const summary = summaryLines(
    labels,
    visibility,
    gradeTypes.some((type) => type.rank !== undefined),
    gradeTypes.some((type) => type.appreciation != null),
  );
  const meta = metaItems(labels, visibility, student, issueDate);

  return (
    <article
      dir={textDirection}
      lang={locale}
      className={`grade-card-document grade-card-document--${textDirection} grade-card-document--${tableFormat}`}
      style={cardStyleVariables(settings, gradeForm?.gradeBackground)}
    >
      <GradeCardSchoolHeader settings={settings} title={labels.title} />

      <header className="grade-card-header">
        <GradeCardMeta items={meta} />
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
              summary={summary}
            />
          ) : (
            <GradeCardTableGradeOnTop
              labels={labels}
              rows={rows}
              typeViews={typeViews}
              cells={cells}
              averageScale={averageScale}
              coefficientsTotal={coefficientsTotal}
              summary={summary}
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

      <GradeCardFooter
        settings={settings}
        labels={labels}
        absenceDays={data.absenceDays}
      />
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
