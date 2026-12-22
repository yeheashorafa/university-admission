import { StudentGuard } from "@/components/auth/student-guard";
import { ScopedMessages } from "@/components/providers/scoped-messages";
import { StudentLayout } from "@/components/layouts/student-layout";

// The guard wraps the navbar and footer too, so nothing of the student shell is
// shown while access is being checked or to a visitor who is about to be redirected.
export default function StudentRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ScopedMessages area="student">
      <StudentGuard>
        <StudentLayout>{children}</StudentLayout>
      </StudentGuard>
    </ScopedMessages>
  );
}
