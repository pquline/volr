"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/client";
import { Calendar, type LucideIcon } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";

/** Bump this whenever the About or legal pages change. */
export const CONTENT_LAST_UPDATED = new Date("2026-12-01T00:00:00Z");

export interface InfoSection {
  /** Key under the page's namespace: `<key>.title`, `<key>.p1`…, `<key>.items.i1`… */
  key: string;
  icon: LucideIcon;
  paragraphs?: number;
  items?: number;
}

const external = "font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-primary";

const ext = (href: string) => {
  const ExternalLink = (chunks: ReactNode) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className={external}>
      {chunks}
    </a>
  );
  return ExternalLink;
};

/** Tags usable inside page messages, e.g. "on <github>GitHub</github>" */
const richTags = {
  b: (chunks: ReactNode) => <strong className="font-semibold text-foreground">{chunks}</strong>,
  volr: () => <span className="font-mono font-semibold text-foreground">volr</span>,
  email: () => (
    <a href="mailto:dev@volr.cc" className={`${external} font-mono`}>
      dev@volr.cc
    </a>
  ),
  github: ext("https://github.com/pquline/volr"),
  contributors: ext("https://github.com/pquline/volr/graphs/contributors"),
  license: ext("https://github.com/pquline/volr/blob/main/LICENSE"),
  cnil: ext("https://www.cnil.fr/en/plaintes"),
  vercel: ext("https://vercel.com"),
  supabase: ext("https://supabase.com"),
  nextjs: ext("https://nextjs.org"),
  typescript: ext("https://www.typescriptlang.org"),
  postgres: ext("https://www.postgresql.org"),
  prisma: ext("https://www.prisma.io"),
  shadcn: ext("https://ui.shadcn.com"),
  tailwind: ext("https://tailwindcss.com"),
  terms: (chunks: ReactNode) => (
    <Link href="/terms-of-use" className={external}>
      {chunks}
    </Link>
  ),
  privacy: (chunks: ReactNode) => (
    <Link href="/privacy-policy" className={external}>
      {chunks}
    </Link>
  ),
};

export function InfoPage({
  namespace,
  sections,
}: {
  namespace: string;
  sections: InfoSection[];
}) {
  const t = useTranslations(namespace);
  const tc = useTranslations("common");
  const format = useFormatter();

  return (
    <div className="mx-auto w-full max-w-2xl px-6">
      <header className="mb-6 animate-fade-in-up">
        <h1 className="text-3xl font-bold tracking-tight">{t.rich("title", richTags)}</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" aria-hidden />
          {tc("lastUpdated", { date: format.dateTime(CONTENT_LAST_UPDATED, { dateStyle: "long" }) })}
        </p>
      </header>

      <div className="stagger-children grid grid-cols-1 gap-4 sm:gap-5">
        {sections.map(({ key, icon: Icon, paragraphs = 0, items = 0 }) => (
          <Card key={key} className="p-2 hover:border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 p-4">
              <CardTitle>
                <h2>{t(`${key}.title`)}</h2>
              </CardTitle>
              <Icon className="h-8 w-8 shrink-0 rounded-lg bg-primary/10 p-1.5 text-primary dark:text-tertiary" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-3 leading-relaxed text-foreground/85">
              {/* Layout: first paragraph, then the list, then any remaining paragraphs */}
              {paragraphs > 0 && <p>{t.rich(`${key}.p1`, richTags)}</p>}
              {items > 0 && (
                <ul className="space-y-1.5 pl-5 marker:text-primary list-disc">
                  {Array.from({ length: items }, (_, i) => (
                    <li key={i}>{t.rich(`${key}.items.i${i + 1}`, richTags)}</li>
                  ))}
                </ul>
              )}
              {Array.from({ length: Math.max(paragraphs - 1, 0) }, (_, i) => (
                <p key={i}>{t.rich(`${key}.p${i + 2}`, richTags)}</p>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
