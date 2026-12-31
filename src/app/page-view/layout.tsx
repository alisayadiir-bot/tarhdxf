import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "نمایش صفحه | tarhdxf",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PageViewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
