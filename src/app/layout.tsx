import type { Metadata } from "next";
import { Vazirmatn, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";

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
  metadataBase: new URL("https://alisayadiir-bot.github.io/tarhdxf/"),
  title: {
    default: "tarhdxf | مرجع خرید فایل آماده DXF برش لیزر، پلاسما و CNC",
    template: "%s | tarhdxf",
  },
  description:
    "خرید و دانلود آنی فایل‌های آماده برش لیزر، CNC و پلاسما (خطوط بسته Cut-Ready) با پیش‌نمایش واقعی JPEG و نمای سه‌بعدی تعاملی. کاتالوگ درب، نرده، پارتیشن، ماندالا و تابلو دکوراتیو.",
  alternates: {
    canonical: "./",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "tarhdxf",
    title: "tarhdxf | فروشگاه تخصصی فایل‌های آماده DXF برش لیزر و CNC",
    description:
      "مشاهده پیش‌نمایش واقعی و سه‌بعدی طرح‌های برش لیزر، پلاسما و CNC و دانلود آنی فایل DXF با خطوط کاملاً بسته.",
    images: [
      {
        url: "/tarhdxf/previews/new-001.jpg",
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
      "پیش‌نمایش واقعی JPEG + تست سه‌بعدی متریال و دانلود آنی فایل DXF خطوط بسته.",
    images: ["/tarhdxf/previews/new-001.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#050609] text-gray-100 font-[family-name:var(--font-vazirmatn)] antialiased selection:bg-amber-500/30 selection:text-amber-200 flex flex-col">
        <StoreProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
