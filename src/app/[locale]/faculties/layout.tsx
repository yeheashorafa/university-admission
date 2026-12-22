import { ScopedMessages } from "@/components/providers/scoped-messages";

export default function FacultiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ScopedMessages area="faculties">{children}</ScopedMessages>;
}
