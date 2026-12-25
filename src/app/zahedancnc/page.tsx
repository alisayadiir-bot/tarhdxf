import type { Metadata } from "next";
import { getPublishedZahedan } from "@/data/publishedZahedan";
import { safeInstagramUrl } from "@/data/zahedancnc";
import ZahedanContent from "@/components/ZahedanContent";

export async function generateMetadata(): Promise<Metadata> {
  const cfg = await getPublishedZahedan();
  return { title: cfg.seoTitle, description: cfg.seoDescription,
    robots: cfg.enabled ? undefined : { index: false, follow: false },
    alternates: { canonical: "/zahedancnc/" },
    openGraph: { title: cfg.seoTitle, description: cfg.seoDescription, url: "https://tarhdxf.ir/zahedancnc/", locale: "fa_IR" } };
}

export default async function ZahedanPage() {
  const cfg = await getPublishedZahedan();
  const instagram = safeInstagramUrl(cfg.instagram);
  const ld = { "@context": "https://schema.org", "@type": "LocalBusiness", name: cfg.title,
    description: cfg.seoDescription, url: "https://tarhdxf.ir/zahedancnc/",
    address: { "@type": "PostalAddress", streetAddress: cfg.address, addressLocality: "زاهدان", addressCountry: "IR" },
    ...(instagram ? { sameAs: [instagram] } : {}), ...(cfg.phone ? { telephone: cfg.phone } : {}) };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} /><ZahedanContent initial={cfg} /></>;
}
