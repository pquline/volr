"use client";

import ReportADisruption from "@/components/report-a-disruption";
import ReportedDisruptions from "@/components/reported-disruptions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

export default function Home() {
  const t = useTranslations();
  const [lastUpdate, setLastUpdate] = React.useState<number>(Date.now());
  // Mobile only: the form starts collapsed behind a button so reports stay visible.
  // On desktop (md and up) the form is always shown.
  const [formOpen, setFormOpen] = React.useState(false);

  const handleSubmitted = () => {
    setLastUpdate(Date.now());
    setFormOpen(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-4 sm:pt-2 flex flex-col md:flex-row gap-6">
      <div className="w-full md:w-1/3">
        <Button
          variant={formOpen ? "outline" : "default"}
          onClick={() => setFormOpen((open) => !open)}
          aria-expanded={formOpen}
          aria-controls="report"
          className="h-12 w-full text-base md:hidden"
        >
          {formOpen ? <X className="!size-5" /> : <Plus className="!size-5" />}
          {formOpen ? t("common.close") : t("report.title")}
        </Button>
        <div className={cn("md:block", formOpen ? "mt-4 block animate-fade-in-up" : "hidden")}>
          <ReportADisruption onDisruptionSubmitted={handleSubmitted} />
        </div>
      </div>
      <div className="w-full md:w-2/3">
        <ReportedDisruptions lastUpdate={lastUpdate} />
      </div>
    </div>
  );
}
