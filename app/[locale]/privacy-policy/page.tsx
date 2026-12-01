"use client";

import { InfoPage } from "@/components/info-page";
import { Database, HardDrive, Mail, Network, Server, Shield, UserCheck } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <InfoPage
      namespace="privacy"
      sections={[
        { key: "summary", icon: Shield, paragraphs: 1 },
        { key: "reports", icon: Database, paragraphs: 3 },
        { key: "device", icon: HardDrive, paragraphs: 2, items: 3 },
        { key: "technical", icon: Network, paragraphs: 2 },
        { key: "providers", icon: Server, paragraphs: 2, items: 2 },
        { key: "rights", icon: UserCheck, paragraphs: 2 },
        { key: "contact", icon: Mail, paragraphs: 1 },
      ]}
    />
  );
}
