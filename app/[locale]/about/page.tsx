"use client";

import { InfoPage } from "@/components/info-page";
import { Code2, Mail, Shield, Sparkles, ThumbsUp, Train } from "lucide-react";

export default function About() {
  return (
    <InfoPage
      namespace="about"
      sections={[
        { key: "intro", icon: Train, paragraphs: 2 },
        { key: "features", icon: Sparkles, items: 7 },
        { key: "voting", icon: ThumbsUp, paragraphs: 1, items: 4 },
        { key: "privacy", icon: Shield, paragraphs: 1 },
        { key: "tech", icon: Code2, items: 5 },
        { key: "contact", icon: Mail, paragraphs: 2 },
      ]}
    />
  );
}
