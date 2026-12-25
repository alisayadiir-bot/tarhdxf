export type WoodSection = { id: string; sample?: "table" | "wall" | "shelf" | "none"; title: string; description: string; imageUrl: string; priceLabel?: string; illustration: "table" | "wall" | "shelf" };
export type ZahedanConfig = {
  enabled: boolean; title: string; subtitle: string; seoTitle: string; seoDescription: string;
  address: string; hours: string; instagram: string; telegram: string; phone: string; heroImage: string;
  bannerTitle: string; bannerText: string; heroCaption: string;
  catalogHeading: string; addressHeading: string; hoursHeading: string; orderHeading: string; orderDescription: string;
  orderEnabled: boolean; sections: WoodSection[];
};

export const DEFAULT_ZAHEDAN: ZahedanConfig = {
  bannerTitle: "کسب‌وکارتان را به مشتریان زاهدان CNC معرفی کنید", bannerText: "جایگاه نمایش محصولات چوبی، ابزار و خدمات کارگاهی",
  enabled: true,
  title: "زاهدان سی‌ان‌سی | zahedancnc",
  subtitle: "محصولات چوبی با طراحی کارگاه، از میزهای دکوراتیو تا تابلوهای چوبی. برای ساخت در ابعاد دلخواه درخواست بدهید.",
  seoTitle: "زاهدان سی‌ان‌سی | سفارش محصولات چوبی CNC در زاهدان",
  seoDescription: "سفارش میز دکوراتیو، تابلو چوبی و محصولات CNC چوب در زاهدان سی‌ان‌سی. نشانی کارگاه، ساعت کاری و فرم درخواست ساخت را ببینید.",
  address: "زاهدان، شهرک کارگاهی، نبش بلوار کاوش و ساعی",
  hours: "شنبه تا پنجشنبه، ساعت ۹ تا ۱۷",
  telegram: "zahedancnc", instagram: "https://www.instagram.com/zahedancnc/",
  phone: "", heroImage: "/zahedancnc/wood-studio.webp", heroCaption: "تصویر مفهومی طراحی چوب", orderEnabled: true,
  catalogHeading: "محصولات و سفارش‌های چوبی", addressHeading: "نشانی کارگاه", hoursHeading: "ساعت کاری",
  orderHeading: "درخواست ساخت محصول چوبی", orderDescription: "نوع محصول و جزئیات را بفرستید تا درخواست در بخش سفارش‌های اختصاصی کارگاه بررسی شود.",
  sections: [
    { id: "tables", title: "میزهای دکوراتیو و پینترستی", description: "ایده‌های میز چوبی و دکوراتیو را با ابعاد و کاربرد دلخواه برای ساخت پیشنهاد دهید.", imageUrl: "", illustration: "table" },
    { id: "wall-art", title: "تابلو و دیوارکوب چوبی", description: "طرح‌های دیواری، نقش‌های هندسی و تابلوهای چوبی برای فضای خانه و محل کار.", imageUrl: "", illustration: "wall" },
    { id: "decor", title: "دکور و سازه چوبی", description: "شلف، استند و قطعات دکوراتیو برش‌خورده با CNC، متناسب با فضای شما.", imageUrl: "", illustration: "shelf" },
  ],
};

export function safeInstagramUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["instagram.com", "www.instagram.com"].includes(url.hostname) ? url.href : "";
  } catch { return ""; }
}

export function woodSample(section: WoodSection) {
  if (section.sample === "none") return;
  if (section.sample) return section.sample;
  if (!section.imageUrl && DEFAULT_ZAHEDAN.sections.some(s => s.id === section.id)) return section.illustration;
}
