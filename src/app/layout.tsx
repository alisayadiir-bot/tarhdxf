import type { Metadata } from "next";
import "./globals.css";
import "@/components/visual-builder.css";
import { StoreProvider } from "@/lib/store";
import Header from "@/components/Header";
import VisualBuilderSlot from "@/components/VisualBuilderSlot";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import FloatingSupport from "@/components/FloatingSupport";
import { getPublishedSiteConfig } from "@/data/publishedSiteConfig";
import { DEFAULT_PAYMENT_SETTINGS } from "@/data/mockData";

const baseMetadata: Metadata = {
  metadataBase: new URL("https://tarhdxf.ir/"),
  title: {
    default: "خرید فایل آماده DXF، طرح CNC چوب و طراحی اختصاصی | tarhdxf",
    template: "%s | tarhdxf",
  },
  description:
    "فایل آماده DXF و DWG برای برش لیزر و پلاسما، طرح CNC چوب و MDF برای روتر، و طراحی اختصاصی کارگاهی. پیش‌نمایش محصولات، انتخاب لایسنس و پیگیری سفارش در پنل مشتری.",
  keywords: [
    "طرح DXF",
    "دانلود طرح DXF",
    "خرید فایل DXF",
    "طرح آماده برش لیزر",
    "فایل برش لیزر",
    "طرح CNC فلز",
    "طرح CNC چوب",
    "فایل DXF CNC چوب",
    "طرح آماده CNC روتر",
    "فایل MDF برش لیزر",
    "طراحی اختصاصی DXF",
    "طراحی فایل CNC چوب",
    "فایل پلاسما",
    "طرح درب لیزری",
    "طرح نرده پیچ",
    "طرح ماندالا DXF",
    "طرح تابلو دکوراتیو لیزر",
    "tarhdxf",
  ],
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "XJ4HXS2Nao4aidWk6F9pcrOKjxWxavxh0JyghwY3MlM",
    other: {
      "p:domain_verify": "f408218a78771fd510dc74b2bdc8eb47",
    },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "tarhdxf",
    title: "فایل آماده DXF، طرح CNC چوب و طراحی اختصاصی | tarhdxf",
    description:
      "طرح‌های آماده DXF برای لیزر و CNC چوب، پیش‌نمایش محصولات و امکان ثبت درخواست طراحی اختصاصی برای کارگاه.",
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

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublishedSiteConfig();
  return {
    ...baseMetadata,
    title: { default: config.seoTitle || "tarhdxf", template: `%s | ${config.brandName || "tarhdxf"}` },
    description: config.seoDescription || baseMetadata.description,
    keywords: config.seoKeywords?.length ? config.seoKeywords : baseMetadata.keywords,
    openGraph: {
      type: "website", locale: "fa_IR", siteName: config.brandName,
      title: config.seoTitle, description: config.seoDescription,
      images: config.ogImage ? [config.ogImage] : undefined,
    },
    twitter: {
      card: "summary_large_image", title: config.seoTitle,
      description: config.seoDescription, images: config.ogImage ? [config.ogImage] : undefined,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const config = await getPublishedSiteConfig();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
          name: config.brandName,
        url: "https://tarhdxf.ir/",
        logo: "https://tarhdxf.ir/tarhdxf-logo.webp",
        description: "فروشگاه فایل‌های آماده DXF و طرح‌های CNC چوب، همراه با امکان ثبت درخواست طراحی اختصاصی.",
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
    >
      <head>
        {DEFAULT_PAYMENT_SETTINGS.supabaseUrl && (
          <>
            <link rel="preconnect" href={DEFAULT_PAYMENT_SETTINGS.supabaseUrl} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={DEFAULT_PAYMENT_SETTINGS.supabaseUrl} />
          </>
        )}
      </head>
      <body className="min-h-screen bg-[#f5f5f7] text-[#0c0c0c] font-[family-name:var(--font-vazirmatn)] antialiased selection:bg-[#ef394e]/15 selection:text-[#ef394e] flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <StoreProvider initialSiteConfig={config}>
          <Header />
          <VisualBuilderSlot slot="header" />
          <main className="flex-1">{children}</main>
          <FloatingSupport />
          <VisualBuilderSlot slot="footer" />
          <Footer />
          <CartDrawer />
        </StoreProvider>
      </body>
    </html>
  );
}
