import { DeanReportsFacultyTab } from "@/features/admin/dean-reports/faculty-tab";

type PageProps = {
  params: Promise<{
    facultyId: string;
  }>;
};

export default async function Page({ params }: PageProps) {
  const { facultyId } = await params;

  return <DeanReportsFacultyTab facultyId={facultyId} />;
}
