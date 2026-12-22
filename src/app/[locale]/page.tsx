import { ScopedMessages } from "@/components/providers/scoped-messages";
import { LandingPage } from "@/features/landing/page";

export default function HomePage() {
  return (
    <ScopedMessages area="landing">
      <LandingPage />
    </ScopedMessages>
  );
}