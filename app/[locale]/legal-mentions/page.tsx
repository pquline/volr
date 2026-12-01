"use client";

import { InfoPage } from "@/components/info-page";
import { AlertTriangle, Copyright, FileText, Mail, Scale, Server } from "lucide-react";

export default function LegalNotice() {
  return (
    <InfoPage
      namespace="legal"
      sections={[
        { key: "publisher", icon: FileText, paragraphs: 2 },
        { key: "hosting", icon: Server, paragraphs: 2 },
        { key: "license", icon: Scale, paragraphs: 2 },
        { key: "intellectualProperty", icon: Copyright, paragraphs: 2 },
        { key: "liability", icon: AlertTriangle, paragraphs: 1 },
        { key: "contact", icon: Mail, paragraphs: 1 },
      ]}
    />
  );
}
