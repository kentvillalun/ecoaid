"use client";

import { LegalDocumentPage } from "@/components/settings/LegalDocumentPage.jsx";
import { TERMS } from "@/lib/termsContent";

export default function TermsPage() {
  return <LegalDocumentPage headerTitle="Terms & Conditions" content={TERMS} />;
}
