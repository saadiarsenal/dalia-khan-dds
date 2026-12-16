import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { siteUrl, siteName } from "@/lib/site";

// Defaults for every page. Each page sets its own title, description and
// canonical URL with pageMeta() from lib/site.ts.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} | General Dentist in Bayonne, NJ`,
    template: `%s | ${siteName}`,
  },
  description: "Dalia Khan, DDS, is a general dentist in Bayonne, New Jersey, and a graduate of NYU's dental school.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Header />
        <main className="min-h-screen">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}

