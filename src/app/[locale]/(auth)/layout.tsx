import { ScopedMessages } from "@/components/providers/scoped-messages";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ScopedMessages area="auth">{children}</ScopedMessages>;
}
