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
  title: "tarhdxf | مرجع تخصصی فروش طرح‌های آماده DXF و طراحی اختصاصی CNC و لیزر",
  description:
    "خرید و دانلود آنی فایل‌های آماده برش لیزر، CNC و پلاسما با پیش‌نمایش سه‌بعدی تعاملی و متریال واقعی، به همراه ثبت سفارش طراحی اختصاصی و پنل مدیریت.",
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
