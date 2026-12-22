import { LegalPage } from "@/components/landing/LegalPage";
import { TERMS } from "@/lib/termsContent";

export const metadata = { title: TERMS.title };

export default function TermsPage() {
  return <LegalPage content={TERMS} />;
}
