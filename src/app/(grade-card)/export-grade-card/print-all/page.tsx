import { PrintAllGradeCardsView } from "@/features/school/components/PrintAllGradeCardsView";

export default async function PrintAllGradeCardsPage({
  searchParams,
}: {
  searchParams: Promise<{
    yearId?: string;
    classId?: string;
    sectionId?: string;
  }>;
}) {
  const params = await searchParams;
  const yearId = Number(params.yearId);
  const classId = Number(params.classId);
  const sectionId = Number(params.sectionId);
  const valid = [yearId, classId, sectionId].every(
    (value) => Number.isInteger(value) && value > 0,
  );

  if (!valid) {
    return (
      <div className="grade-card-page">
        <p className="grade-card-loading text-red-600" role="alert">
          Missing or invalid bulk grade card parameters.
        </p>
      </div>
    );
  }

  return (
    <PrintAllGradeCardsView
      yearId={yearId}
      classId={classId}
      sectionId={sectionId}
    />
  );
}
