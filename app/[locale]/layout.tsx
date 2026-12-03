import { CityProvider } from "@/components/city-toggle";
import Footer from "@/components/footer";
import Header from "@/components/header";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { GeistSans } from "geist/font/sans";
import { notFound } from "next/navigation";
import "../globals.css";
import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#030712" },
  ],
};

const description =
  "The interactive platform for reporting and viewing public transportation disruptions in real time, ensuring more informed journeys.";

// Share preview shown when a volr link is posted (WhatsApp, X, Discord, LinkedIn…)
const shareImage = {
  url: "/og.png",
  width: 1200,
  height: 630,
  alt: "volr : Contrôle surprise. Une perturbation à votre station ? Vérifiez sur volr.cc",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL ?? "https://volr.cc"),
  title: "volr",
  description,
  openGraph: {
    type: "website",
    siteName: "volr",
    title: "volr",
    description,
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: "volr",
    description,
    images: [shareImage],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "volr",
  },
  icons: {
    icon: "/pwa.png",
    apple: "/pwa.png",
  },
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  let messages;
  try {
    messages = await getMessages({ locale });
  } catch {
    notFound();
  }

  return (
    <html lang={locale} suppressHydrationWarning className={GeistSans.className}>
      <head />
      <body className="antialiased" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <CityProvider>
              <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-1 py-6 sm:py-8 bg-app">
                  {children}
                </main>
                <Footer />
              </div>
            </CityProvider>
            <Toaster />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
