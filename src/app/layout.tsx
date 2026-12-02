import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import type { CSSProperties } from "react";
import "./globals.css";
import { findSiteUrl, findSiteUrlObject } from "@/lib/env/siteUrl";
import { CONSUMER_APP_ICON_192, CONSUMER_APP_THUMBNAIL } from "@/lib/consumerAppArtwork";
import { IS_SCHOOLS_PROFILE } from "@/lib/env/features";
import { METAPET_SCHOOL_ORIGIN } from "@/lib/fieldMode/identity";
import {
  FIELD_MODE_APPLE_TOUCH_ICON_PATH,
  FIELD_MODE_ICON_192_PATH,
} from "@/lib/fieldMode/pwa";
import { STUDIO_NAME } from "@/lib/brand";
import { LEGAL_NOTICE_TEXT, getLegalNoticeYear } from "@/lib/legalNotice";
import { SCHOOL_PROFILE_DESCRIPTION } from "@/lib/schools/privacyTruth";
import ClientBody from "./ClientBody";
import { ConsumerAnalytics } from "@/components/ConsumerAnalytics";

const CORE_SITE_ORIGIN = "https://www.bluesnakestudios.com";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: IS_SCHOOLS_PROFILE ? "#f5f7fa" : "#040810",
  viewportFit: "cover",
};

const siteUrl = findSiteUrl();
const siteUrlObject =
  findSiteUrlObject() ??
  new URL(IS_SCHOOLS_PROFILE ? METAPET_SCHOOL_ORIGIN : CORE_SITE_ORIGIN);
const siteDescription = IS_SCHOOLS_PROFILE
  ? SCHOOL_PROFILE_DESCRIPTION
  : `MetaPet by ${STUDIO_NAME}: a living digital companion with DNA, evolution, games and creative experiments.`;

const socialThumbnail = {
  ...CONSUMER_APP_THUMBNAIL,
  url: process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? new URL(CONSUMER_APP_THUMBNAIL.url, `https://${process.env.VERCEL_URL}`).href
    : CONSUMER_APP_THUMBNAIL.url,
};

export const metadata: Metadata = {
  metadataBase: siteUrlObject,
  title: IS_SCHOOLS_PROFILE ? "MetaPet Schools" : "MetaPet",
  description: siteDescription,
  manifest: "/manifest.webmanifest",
  icons: {
    icon: IS_SCHOOLS_PROFILE ? FIELD_MODE_ICON_192_PATH : CONSUMER_APP_ICON_192,
    apple: IS_SCHOOLS_PROFILE
      ? FIELD_MODE_APPLE_TOUCH_ICON_PATH
      : CONSUMER_APP_ICON_192,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: IS_SCHOOLS_PROFILE ? "MetaPet Schools" : "MetaPet",
  },
  openGraph: {
    title: IS_SCHOOLS_PROFILE ? "MetaPet Schools" : "MetaPet",
    description: siteDescription,
    ...(siteUrl ? { url: siteUrl } : {}),
    siteName: IS_SCHOOLS_PROFILE ? "MetaPet Schools" : "MetaPet",
    type: "website",
    ...(!IS_SCHOOLS_PROFILE ? { images: [socialThumbnail] } : {}),
  },
  twitter: {
    card: "summary",
    ...(!IS_SCHOOLS_PROFILE ? { images: [socialThumbnail] } : {}),
    title: IS_SCHOOLS_PROFILE ? "MetaPet Schools" : "MetaPet",
    description: siteDescription,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The proxy sends a fresh CSP script nonce with every request, and Next.js
  // can only stamp it on its inline scripts at request time. Waiting for the
  // connection opts every page into dynamic rendering; a page prerendered at
  // build time would carry no nonce and its scripts would be blocked.
  await connection();
  const currentYear = getLegalNoticeYear();
  const legalMetaContent = IS_SCHOOLS_PROFILE
    ? `MetaPet School is operated by ${STUDIO_NAME}. © ${currentYear}. ${LEGAL_NOTICE_TEXT}`
    : `© ${currentYear} ${STUDIO_NAME}. ${LEGAL_NOTICE_TEXT}`;

  return (
    <html
      lang="en"
      className={IS_SCHOOLS_PROFILE ? "font-sans schools-theme" : "font-sans dark"}
      style={
        {
          "--font-outfit":
            'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
          "--font-mono":
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        } as CSSProperties
      }
    >
      <head>
        <meta name="copyright" content={legalMetaContent} />
      </head>
      <body suppressHydrationWarning className="antialiased">
        <ClientBody>{children}</ClientBody>
        <ConsumerAnalytics />
      </body>
    </html>
  );
}
