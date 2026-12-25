import type { Metadata } from "next";
import { DiscountCatalog } from "@/components/DiscountOffers";

export const metadata: Metadata = {
  title: "همه طرح‌های تخفیف‌دار",
  description: "مشاهده و خرید طرح‌های تخفیف‌دار DXF و فایل‌های برش لیزر و CNC.",
  alternates: { canonical: "/discounts/" },
};

export default function DiscountsPage() {
  return <DiscountCatalog />;
}
