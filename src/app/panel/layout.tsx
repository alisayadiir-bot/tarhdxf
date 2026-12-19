import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "پنل کاربری و سفارش‌های من | tarhdxf",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
