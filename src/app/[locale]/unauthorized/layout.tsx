import { ScopedMessages } from "@/components/providers/scoped-messages";

export default function UnauthorizedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ScopedMessages area="unauthorized">{children}</ScopedMessages>;
}
