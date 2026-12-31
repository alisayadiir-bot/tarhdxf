import type { Metadata } from "next";
import type { SiteConfig } from "@/types";

export const SITE_URL = "https://tarhdxf.ir/";

export function publicImage(path?: string) {
  if (!path) return undefined;
  try {
    const url = new URL(path, SITE_URL);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Omit unusable image URLs. */ }
}

export function pageMetadata(path: string, title: string, description: string, image?: string): Metadata {
  const url = new URL(path, SITE_URL).href;
  const preview = publicImage(image) || SITE_URL + "tarhdxf-logo.webp";
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: {
      type: "website", locale: "fa_IR", siteName: "tarhdxf",
      title, description, url, images: [preview],
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: [preview] },
  };
}

// Keep future edits in the SEO panel authoritative, including custom social images.
export function homeSeoText(config: SiteConfig) {
  const oldTitle = "طرحdxf و فایل برش لیزر | طرح آماده|tarhdxf";
  const oldDescription = "خرید و دانلود آنی فایل آماده،طرح های آماده DXF، DWG، CDR و SVG خطوط بسته برای برش لیزر، پلاسما و CNC؛ طرح درب، حفاظ، پارتیشن، ماندالا، تابلو دکوراتیو و طراحی اختصاصی در tarhdxf.";
  const title = config.seoTitle?.trim();
  const description = config.seoDescription?.trim();
  return {
    title: !title || title === oldTitle ? "دانلود طرح CNC و خرید فایل DXF و CDR برش لیزر | tarhdxf" : title,
    description: !description || description === oldDescription
      ? "طرح‌های آماده برش لیزر و پلاسما را برای درب حیاط، پنل مشبک، نرده و تابلو مقایسه کنید. پیش‌نمایش، فرمت و قیمت هر فایل را ببینید یا یک طرح رایگان دانلود کنید."
      : description,
  };
}

export function homeMetadata(config: SiteConfig) {
  const { title, description } = homeSeoText(config);
  return pageMetadata("/", title, description, config.ogImage);
}
