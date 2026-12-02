import * as XLSX from "xlsx";
import {
  buildClassReportSheet,
  type ClassReportLabels,
} from "@/features/school/gradeCardPresentation";
import type {
  ClassGradeReportResponse,
  ClassGradeReportStudent,
} from "@/features/school/types";

/**
 * Writes the class report to .xlsx from the same report data shown on screen.
 * Grades, totals, averages and ranks are numeric cells; merged headers keep
 * the parent/component hierarchy; Arabic reports open right-to-left.
 */
export function exportClassGradeReportToExcel(
  report: ClassGradeReportResponse,
  students: ClassGradeReportStudent[],
  labels: ClassReportLabels,
  rtl: boolean,
): void {
  const { rows, merges } = buildClassReportSheet(report, students, labels);
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  sheet["!merges"] = merges;
  sheet["!cols"] = rows[6]?.map((_, index) => ({
    wch: index === 1 ? 28 : index === 0 ? 8 : 12,
  }));
  const book = XLSX.utils.book_new();
  if (rtl) {
    book.Workbook = { Views: [{ RTL: true }] };
  }
  XLSX.utils.book_append_sheet(book, sheet, "Report");
  const base = [
    report.class.name,
    report.section.title,
    report.selected?.title ?? "",
  ]
    .join("_")
    .replace(/[\\/:*?"<>|\s]+/g, "_");
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(book, `class-report_${base}_${stamp}.xlsx`);
}
