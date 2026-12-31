import type { Metadata } from "next";
import { getPublishedZahedan } from "@/data/publishedZahedan";
import { DEFAULT_ZAHEDAN, safeInstagramUrl } from "@/data/zahedancnc";
import ZahedanContent from "@/components/ZahedanContent";

function imageUrl(path: string) {
  try {
    const url = new URL(path || DEFAULT_ZAHEDAN.heroImage, "https://tarhdxf.ir");
    if (url.protocol === "https:") return url.href;
  } catch {}
  return "https://tarhdxf.ir/zahedancnc/wood-studio.webp";
}

export async function generateMetadata(): Promise<Metadata> {
  const cfg = await getPublishedZahedan();
  return { title: {absolute: cfg.seoTitle}, description: cfg.seoDescription,
    robots: cfg.enabled ? undefined : { index: false, follow: false },
    alternates: { canonical: "/zahedancnc/" },
    twitter: { card: "summary_large_image", title: cfg.seoTitle, description: cfg.seoDescription, images: [imageUrl(cfg.heroImage)] },
    openGraph: { title: cfg.seoTitle, description: cfg.seoDescription, url: "https://tarhdxf.ir/zahedancnc/", locale: "fa_IR", images: [imageUrl(cfg.heroImage)] } };
}

export default async function ZahedanPage() {
  const cfg = await getPublishedZahedan();
  const instagram = safeInstagramUrl(cfg.instagram);
  const handle = cfg.telegram?.trim().replace(/^@/, "");
  const sameAs = [instagram, /^[a-zA-Z0-9_]{5,32}$/.test(handle) ? "https://t.me/"+handle : ""].filter(Boolean);
  const ld = { "@context": "https://schema.org", "@type": "LocalBusiness", "@id": "https://tarhdxf.ir/zahedancnc/#workshop", name: cfg.title,
    description: cfg.seoDescription, url: "https://tarhdxf.ir/zahedancnc/",
    address: { "@type": "PostalAddress", streetAddress: cfg.address, addressLocality: "زاهدان", addressCountry: "IR" },
    image: imageUrl(cfg.heroImage), areaServed: "زاهدان",
    ...(cfg.hours === DEFAULT_ZAHEDAN.hours ? { openingHoursSpecification: {
      "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday","Sunday","Monday","Tuesday","Wednesday","Thursday"],
      opens: "09:00", closes: "17:00"
    }} : {}),
    ...(sameAs.length ? { sameAs } : {}), ...(cfg.phone ? { telephone: cfg.phone } : {}) };
  if (!cfg.enabled) return <ZahedanContent initial={cfg} />;
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} /><ZahedanContent initial={cfg} /></>;
}
