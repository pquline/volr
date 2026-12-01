"use client";

import ReportADisruption from "@/components/report-a-disruption";
import ReportedDisruptions from "@/components/reported-disruptions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

export default function Home() {
  const t = useTranslations("report");
  const [lastUpdate, setLastUpdate] = React.useState<number>(Date.now());
  const [formVisible, setFormVisible] = React.useState(false);
  const formRef = React.useRef<HTMLDivElement>(null);

  // Hide the floating button while the form is already on screen
  React.useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([e]) => setFormVisible(e.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const goToForm = () => {
    // The section has scroll-margin-top, so its heading lands below the sticky header
    document.getElementById("report")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Mobile: reports first (what most visitors came for), form below.
          Desktop: form on the left, reports on the right. */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-24 md:pb-4 sm:pt-2 flex flex-col md:flex-row gap-8 sm:gap-6">
        <div ref={formRef} className="order-2 w-full md:order-1 md:w-1/3">
          <ReportADisruption onDisruptionSubmitted={() => setLastUpdate(Date.now())} />
        </div>
        <div className="order-1 w-full md:order-2 md:w-2/3">
          <ReportedDisruptions lastUpdate={lastUpdate} />
        </div>
      </div>

      <Button
        onClick={goToForm}
        className={cn(
          "fixed bottom-5 right-5 z-30 h-14 rounded-full px-6 text-base shadow-lg shadow-primary/30 transition-all duration-300 md:hidden",
          formVisible && "pointer-events-none translate-y-24 opacity-0"
        )}
        aria-hidden={formVisible}
        tabIndex={formVisible ? -1 : 0}
      >
        <Plus className="!size-5" />
        {t("cta")}
      </Button>
    </>
  );
}
