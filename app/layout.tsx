import type { Metadata } from "next";
import { SEO_PAGES, SITE_AUTHOR, SITE_NAME, SITE_URL } from "@/lib/seo";
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-700.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/playfair-display/vietnamese-700.css";
import "@fontsource/playfair-display/latin-700.css";
import "@fontsource/playfair-display/vietnamese-700-italic.css";
import "@fontsource/playfair-display/latin-700-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SEO_PAGES["/"].description,
  authors: [SITE_AUTHOR],
  icons: { icon: { url: "/favico.png", type: "image/png", sizes: "96x96" } },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
