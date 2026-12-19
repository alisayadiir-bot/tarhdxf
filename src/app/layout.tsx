import type { Metadata } from "next";
import { Vazirmatn, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import FloatingSupport from "@/components/FloatingSupport";

const vazirmatn = Vazirmatn({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-vazirmatn",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tarhdxf.ir/"),
  title: {
    default: "tarhdxf | مرجع خرید فایل آماده DXF برش لیزر، پلاسما و CNC",
    template: "%s | tarhdxf",
  },
  description:
    "خرید و دانلود آنی طرح DXF و فایل آماده برش لیزر، CNC و پلاسما (خطوط بسته Cut-Ready) با پیش‌نمایش واقعی JPEG. کاتالوگ درب، نرده، پارتیشن، آتشکده، ماندالا و تابلو دکوراتیو.",
  keywords: [
    "طرح DXF",
    "دانلود طرح DXF",
    "خرید فایل DXF",
    "طرح آماده برش لیزر",
    "فایل برش لیزر",
    "طرح CNC فلز",
    "فایل پلاسما",
    "طرح درب لیزری",
    "طرح نرده پیچ",
    "طرح ماندالا DXF",
    "طرح تابلو دکوراتیو لیزر",
    "tarhdxf",
  ],
  alternates: {
    canonical: "https://tarhdxf.ir/",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "XJ4HXS2Nao4aidWk6F9pcrOKjxWxavxh0JyghwY3MlM",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "tarhdxf",
    title: "tarhdxf | فروشگاه تخصصی فایل‌های آماده DXF برش لیزر و CNC",
    description:
      "مشاهده پیش‌نمایش واقعی طرح‌های برش لیزر، پلاسما و CNC و دانلود آنی فایل DXF با خطوط کاملاً بسته.",
    images: [
      {
        url: "/previews/new-001.jpg",
        width: 1200,
        height: 630,
        alt: "فروشگاه تخصصی فایل‌های آماده DXF برش لیزر و CNC tarhdxf",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "tarhdxf | فایل‌های آماده برش لیزر، پلاسما و CNC",
    description:
      "پیش‌نمایش واقعی JPEG و دانلود آنی فایل DXF خطوط بسته آماده برش لیزر، پلاسما و CNC.",
    images: ["/previews/new-001.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "tarhdxf",
        url: "https://tarhdxf.ir/",
        logo: "https://tarhdxf.ir/logo.svg",
      },
      {
        "@type": "WebSite",
        name: "tarhdxf | مرجع خرید فایل آماده DXF برش لیزر، پلاسما و CNC",
        url: "https://tarhdxf.ir/",
        potentialAction: {
          "@type": "SearchAction",
          target: "https://tarhdxf.ir/?q={search_term_string}",
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#f5f5f7] text-[#0c0c0c] font-[family-name:var(--font-vazirmatn)] antialiased selection:bg-[#ef394e]/15 selection:text-[#ef394e] flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <StoreProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <FloatingSupport />
        </StoreProvider>
      </body>
    </html>
  );
}
