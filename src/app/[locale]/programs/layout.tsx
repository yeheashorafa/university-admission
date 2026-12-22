import { ScopedMessages } from "@/components/providers/scoped-messages";

export default function ProgramsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ScopedMessages area="programs">{children}</ScopedMessages>;
}
