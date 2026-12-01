import { notFound } from "next/navigation";

// Route unknown paths through app/[locale]/not-found.tsx so they get the localized layout
export default function CatchAll() {
  notFound();
}
