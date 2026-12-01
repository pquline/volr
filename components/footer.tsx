"use client";

import { Link } from "@/i18n/client";
import { Github } from "lucide-react";
import { useTranslations } from "next-intl";

const links = [
  { href: "/about", key: "about" },
  { href: "/legal-mentions", key: "legalMentions" },
  { href: "/privacy-policy", key: "privacyPolicy" },
  { href: "/terms-of-use", key: "termsOfUse" },
] as const;

const Footer = () => {
  const t = useTranslations("navigation");

  return (
    <footer className="border-t border-foreground/10 bg-background/60 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-6 py-8 text-sm">
        <nav className="flex flex-wrap justify-center gap-x-5">
          {links.map(({ href, key }) => (
            <Link
              key={key}
              href={href}
              className="py-2 text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 font-mono text-xs font-semibold text-muted-foreground">
          <span>
            <span className="text-primary">$&gt;</span> ./{t("madeWith")}{" "}
            <span className="text-red-500">&lt;3</span> {t("on")}
          </span>
          <a
            href="https://github.com/pquline/volr"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-foreground/10 px-2.5 py-0.5 text-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <Github className="h-3.5 w-3.5" aria-hidden />
            GitHub
          </a>
        </div>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} volr. {t("noRightsReserved")}
        </p>
      </div>
    </footer>
  );
};

export default Footer;
