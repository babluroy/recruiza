import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { GA_MEASUREMENT_ID } from "@/lib/siteConfig";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

function resolveMetadataBase(): URL {
  const explicitUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_LANDING_URL;

  if (explicitUrl) {
    try {
      return new URL(explicitUrl.startsWith("http") ? explicitUrl : `https://${explicitUrl}`);
    } catch {
      // Fallback to deployment host or localhost below.
    }
  }

  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelHost) {
    return new URL(`https://${vercelHost}`);
  }

  return new URL(`http://localhost:${process.env.PORT || 3000}`);
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: "Recruiza | AI Recruitment Platform & Automated Interview Scheduling",
  description:
    "Automate PDF resume screening, generate shareable job application links, manage multi round ATS pipelines, and auto schedule candidate interviews in one workspace.",
  keywords: [
    "Recruiza",
    "AI HR recruiter",
    "AI recruitment platform",
    "automated resume screening",
    "AI applicant tracking system",
    "automated interview scheduling software",
    "automatic job link generation",
    "candidate fit scoring",
    "multi round interview pipeline",
  ],
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Recruiza",
    title: "Recruiza | AI Recruitment Platform & Automated Interview Scheduling",
    description:
      "Screen resumes automatically, share instant job application links, and schedule qualified candidates without manual back and forth.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Recruiza | AI Recruitment Platform & Automated Interview Scheduling",
    description:
      "Screen resumes automatically, share instant job application links, and schedule qualified candidates without manual back and forth.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const themeInitScript = `
  (function() {
    try {
      var saved = localStorage.getItem('linear-theme');
      var root = document.documentElement;
      if (saved === 'light' || (saved === 'system' && !window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        root.classList.remove('dark');
      } else {
        root.classList.add('dark');
      }
    } catch (e) {}
  })();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased dark`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="min-h-screen flex flex-col bg-background text-foreground font-sans"
        suppressHydrationWarning
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground button-sm"
        >
          Skip to main content
        </a>
        <ThemeProvider>{children}</ThemeProvider>
        {GA_MEASUREMENT_ID && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${GA_MEASUREMENT_ID}');
              `}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
