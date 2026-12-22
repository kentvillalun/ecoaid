import { LegalPage } from "@/components/landing/LegalPage";
import { PRIVACY } from "@/lib/privacyContent";

export const metadata = { title: PRIVACY.title };

export default function PrivacyPage() {
  return <LegalPage content={PRIVACY} />;
}
