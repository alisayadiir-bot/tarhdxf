import type { CategorySeoInfo } from "@/data/categories";
import type { DxfProduct } from "@/types";
import { isFreeProduct } from "./freeProducts";
import { productSeoMetadata } from "./productSeo";

export function catalogProductMetadata(product: DxfProduct) {
  const saved = productSeoMetadata(product);
  if (!isFreeProduct(product)) return saved;

  // The original paid copy is retained for a future pricing change.
  const freeCopy = (text: string) => text.includes("رایگان") && !/خرید|پرداخت|قیمت/.test(text);
  const title = product.title.trim();
  const formats = [...new Set(product.formats)].filter(f => !title.includes(f)).join(" و ");
  return {
    title: freeCopy(saved.title) ? saved.title : `دانلود رایگان ${title}${formats ? ` | ${formats}` : ""}`,
    description: freeCopy(saved.description) ? saved.description :
      `${title} از دستهٔ ${product.category} را رایگان و بدون ثبت‌نام دانلود کنید. پیش‌نمایش، فرمت فایل و سازگاری آن را با دستگاه خود بررسی کنید.`,
  };
}

export function catalogCategoryMetadata(category: CategorySeoInfo, products: DxfProduct[]) {
  const items = products.filter(p => p.category === category.name);
  const populated = items.length > 0;
  if (!populated || !items.every(isFreeProduct)) return { category, populated };

  const formats = [...new Set(items.flatMap(item => item.formats))];
  const formatLabel = formats.length ? ` با ${formats.length === 1 ? "فرمت" : "فرمت‌های"} ${formats.join(" و ")}` : "";
  const download = (text: string) => text.replace(/خرید و دانلود|خرید/g, "دانلود").replace("فرمت و قیمت", "فرمت و ابعاد");
  return {
    populated,
    category: {
      ...category,
      seoTitle: `دانلود رایگان ${category.seoTitle.replace(/^(خرید|دانلود)\s+/, "")}`,
      seoDescription: `طرح‌های ${category.name} را با پیش‌نمایش و مشخصات هر فایل مقایسه کنید. ${items.length.toLocaleString("fa")} طرح${formatLabel} برای دانلود رایگان در دسترس است.`,
      h1: download(category.h1),
      intro: download(category.intro),
      buyingGuide: category.buyingGuide && { ...category.buyingGuide, title: download(category.buyingGuide.title) },
      faqs: category.faqs.map(({ q, a }) => ({ q: download(q), a: download(a) })),
    },
  };
}
