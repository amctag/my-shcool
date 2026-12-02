import { ClassGradeReportPrint } from "@/features/school/components/ClassGradeReportPrint";

const positive = (value: string | undefined) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

/** Authenticated (School Admin) print view of the class grade report. */
export default async function ClassGradeReportPrintPage({
  searchParams,
}: {
  searchParams: Promise<{
    yearId?: string;
    classId?: string;
    sectionId?: string;
    gradeTypeId?: string;
    autoprint?: string;
  }>;
}) {
  const params = await searchParams;
  const yearId = positive(params.yearId);
  const classId = positive(params.classId);
  const sectionId = positive(params.sectionId);
  const gradeTypeId = positive(params.gradeTypeId);

  if (!yearId || !classId || !sectionId || !gradeTypeId) {
    return (
      <div className="p-8">
        <p className="text-sm text-red-600">
          Missing or invalid year, class, section, or assessment.
        </p>
      </div>
    );
  }

  return (
    <ClassGradeReportPrint
      yearId={yearId}
      classId={classId}
      sectionId={sectionId}
      gradeTypeId={gradeTypeId}
      autoprint={params.autoprint === "1"}
    />
  );
}
