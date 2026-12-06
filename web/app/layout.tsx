import type { Metadata, Viewport } from "next";
import { SITE_ORIGIN } from "@/lib/data";
import { THEME_COLORS, THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  // Link previews show opengraph-image.png (drawn from the data), which needs an absolute address.
  metadataBase: new URL(SITE_ORIGIN),
  title: "NetAtlas TR · Türkiye'nin ev interneti haritası",
  description: "Türkiye'nin ev interneti, milyonlarca hız testiyle: il ve ilçelere göre ölçülen indirme, yükleme ve gecikme, 2019'dan bugüne.",
  openGraph: { siteName: "NetAtlas TR", locale: "tr_TR", type: "website" },
};

// Phone browsers colour their bar like the site's header (--surface in globals.css).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
