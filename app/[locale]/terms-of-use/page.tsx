"use client";

import { InfoPage } from "@/components/info-page";
import { AlertTriangle, Ban, FileEdit, Gavel, Info, Mail, MessageSquare, ShieldCheck } from "lucide-react";

export default function TermsOfUse() {
  return (
    <InfoPage
      namespace="terms"
      sections={[
        { key: "service", icon: Info, paragraphs: 2 },
        { key: "acceptableUse", icon: Ban, paragraphs: 1, items: 5 },
        { key: "moderation", icon: ShieldCheck, paragraphs: 1 },
        { key: "content", icon: MessageSquare, paragraphs: 1 },
        { key: "liability", icon: AlertTriangle, paragraphs: 2 },
        { key: "changes", icon: FileEdit, paragraphs: 1 },
        { key: "law", icon: Gavel, paragraphs: 1 },
        { key: "contact", icon: Mail, paragraphs: 1 },
      ]}
    />
  );
}
