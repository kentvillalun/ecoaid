"use client";

import { LegalDocumentPage } from "@/components/settings/LegalDocumentPage.jsx";
import { PRIVACY } from "@/lib/privacyContent";

export default function PrivacyPage() {
  return <LegalDocumentPage headerTitle="Privacy Policy" content={PRIVACY} />;
}
