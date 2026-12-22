import { ScopedMessages } from "@/components/providers/scoped-messages";

export default function ApplicationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ScopedMessages area="application">{children}</ScopedMessages>;
}
