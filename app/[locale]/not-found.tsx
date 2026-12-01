"use client";

import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/client";
import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";

export default function NotFound() {
  const t = useTranslations("common");

  return (
    <div className="grid min-h-[60vh] place-items-center px-6">
      <div className="animate-fade-in-up text-center">
        <p className="font-mono text-7xl font-extrabold tracking-tight text-primary/80">404</p>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">{t("notFound")}</h1>
        <p className="mt-2 text-muted-foreground">{t("notFoundHint")}</p>
        <Link href="/" className={buttonVariants({ className: "mt-8" })}>
          <ArrowLeft className="h-4 w-4" />
          {t("backToHome")}
        </Link>
      </div>
    </div>
  );
}
