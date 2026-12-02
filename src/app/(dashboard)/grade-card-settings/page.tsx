import { PageHeader } from "@/components/dashboard/PageHeader";
import { GradeCardSettingsPage } from "@/features/school/components/GradeCardSettingsPage";

export default function GradeCardSettingsRoute() {
  return (
    <div>
      <PageHeader
        title="Grade Card Settings"
        description="Header, labels, colours and printed sections of the grade cards, for each academic year"
      />
      <GradeCardSettingsPage />
    </div>
  );
}
