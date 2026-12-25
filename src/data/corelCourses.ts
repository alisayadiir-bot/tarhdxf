export type CorelCourse = { id: string; level?: string; duration?: string; teacher?: string; cover?: string; title: string; description: string; price: string; productSlug?: string; checkoutUrl?: string };
export const COREL_SETTINGS_ID = "corel_course_catalog";
export function safeCheckoutUrl(value?: string) {
  try { const url = new URL(value || ""); return url.protocol === "https:" ? url.href : ""; } catch { return ""; }
}

export type VideoRow = [string,string,string];
export type SampleRow = [string,string,string,string,string];
export type CorelExtras = { videos: VideoRow[]; samples: SampleRow[]; shopTitle: string; videoTitle: string };
export const defaults: CorelExtras = {
  shopTitle: "فروشگاه دوره‌های آموزشی کورل‌دراو",
  videoTitle: "فیلم‌های رایگان کورل‌دراو در آپارات",
  videos: [
  ["ytYW9", "طراحی در کورل‌دراو برای برش لیزر", "۶۹:۵۴"],
  ["e202a4k", "آماده‌سازی متن برای حکاکی لیزری", "۰۶:۴۲"],
  ["j34j9ux", "آماده‌سازی عکس برای حک با لیزر", "۰۵:۴۷"],
  ["r34nl6e", "طراحی جعبه چوبی و MDF در کورل", "۲۵:۴۳"],
  ["n98zg1e", "ذخیره فایل برای لیزر و خروجی DXF", "۰۹:۵۹"],
],
  samples: [
          ["table", "پایه", "ترسیم صفحه میز و خروجی DXF", "تنظیم واحد، ترسیم دایره و کنترل ابعاد فایل برش", "با ابزار Ellipse و نگه داشتن Ctrl یک دایره بکشید. عرض و ارتفاع را ۸۰۰ میلی‌متر تنظیم کنید. از طرح خروجی DXF بگیرید و قطر را با باز کردن مجدد فایل بسنجید."],
          ["wall", "متوسط", "طراحی نقش شعاعی در کورل", "تنظیم مرکز چرخش، تکثیر و ترکیب مسیرها", "یک گلبرگ رسم کنید. مرکز دوران را به مرکز تابلو ببرید و ۱۱ کپی با فاصله زاویه‌ای ۳۰ درجه بسازید."],
          ["shelf", "پروژه‌محور", "طراحی قطعات شلف CNC", "نمای روبه‌رو، اندازه‌گذاری طبقات و چیدمان روی ورق", "عرض بیرونی شلف را ۵۰۰ و ضخامت هر دیواره را ۱۸ میلی‌متر بگیرید. برای طبقه بین دو دیواره بدون شیار، عرض ۴۶۴ میلی‌متر را در نقشه کنترل کنید."],
        ],
};
export function aparatId(value: string) {
  return value.trim().match(/^(?:(?:https?:\/\/)?(?:www\.)?aparat\.com\/v\/)?([a-zA-Z0-9]+)(?:[/?#].*)?$/)?.[1] || "";
}
export function extras(data?: Partial<CorelExtras>): CorelExtras {
  return {
    shopTitle: data?.shopTitle || defaults.shopTitle,
    videoTitle: data?.videoTitle || defaults.videoTitle,
    videos: Array.isArray(data?.videos) ? data.videos : defaults.videos,
    samples: Array.isArray(data?.samples) ? data.samples : defaults.samples,
  };
}
