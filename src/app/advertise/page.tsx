import type { Metadata } from "next";
import AdvertisingPage from "@/components/AdvertisingPage";

export const metadata: Metadata = {
  title: "تبلیغات در tarhdxf | معرفی خدمات و درخواست همکاری",
  description: "معرفی جایگاه‌های تبلیغاتی فروشگاه طرح DXF و ثبت درخواست همکاری برای کارگاه‌ها و تأمین‌کنندگان صنعت برش.",
  alternates: { canonical: "https://tarhdxf.ir/advertise/" },
};
export default function Page() { return <AdvertisingPage />; }
