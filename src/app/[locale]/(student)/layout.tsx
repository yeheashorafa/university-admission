import { StudentLayout } from "@/components/layouts/student-layout";

export default function StudentRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentLayout>{children}</StudentLayout>;
}
