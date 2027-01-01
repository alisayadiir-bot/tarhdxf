import Link from "next/link";
import type { CategorySeoInfo } from "@/data/categories";
import { getPublishedProducts } from "@/data/publishedCatalog";
import { getPublishedBlogPosts } from "@/data/publishedContent";
import { CATEGORY_PAGE_SIZE, categoryPageHref, categoryPages } from "@/data/categoryPagination";
import CategoryLandingClient from "@/components/CategoryLandingClient";
import CategorySelectionGuide from "@/components/CategorySelectionGuide";
import { notFound } from "next/navigation";
import { StlCategoryGuide, StlCategoryIntro } from "@/components/StlCategoryGuide";

export default async function CategoryPageContent({ category, page = 1 }: { category: CategorySeoInfo; page?: number }) {
  const { items, count } = categoryPages(await getPublishedProducts(), category.name);
  if (!Number.isInteger(page) || page < 1 || page > count) notFound();
  const current = items.slice((page - 1) * CATEGORY_PAGE_SIZE, page * CATEGORY_PAGE_SIZE);
  const featuredProducts = page === 1 ? category.featuredProductSlugs?.flatMap((slug) => {
    const product = items.find((item) => item.slug === slug);
    return product ? [{ slug, title: product.title }] : [];
  }) : undefined;
  const url = "https://tarhdxf.ir" + categoryPageHref(category.slug, page);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage", name: category.seoTitle, description: category.seoDescription, url,
        mainEntity: current.length ? {
          "@type": "ItemList",
          itemListElement: current.map((p, index) => ({
            "@type": "ListItem", position: (page - 1) * CATEGORY_PAGE_SIZE + index + 1,
            name: p.title, url: `https://tarhdxf.ir/product/${p.slug}/`,
          })),
        } : undefined,
      },
      {
        "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "فروشگاه tarhdxf", item: "https://tarhdxf.ir/" },
          { "@type": "ListItem", position: 2, name: category.label ?? category.name, item: url },
        ],
      },
      ...(page === 1 && category.faqs.length ? [{
        "@type": "FAQPage",
        mainEntity: category.faqs.map(faq => ({
          "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a },
        })),
      }] : []),
    ],
  };
  return <>
    {category.slug === "3d-printing-stl" && page === 1 && <StlCategoryIntro />}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}/>
    <div id={category.slug === "3d-printing-stl" ? "stl-products" : undefined}><CategoryLandingClient category={category} initialProducts={current} totalCount={items.length} pageNumber={page}
      featuredProducts={featuredProducts}
      availableFormats={[...new Set(items.flatMap(p => p.formats))].sort()}
      availableMachines={[...new Set(items.flatMap(p => p.machines))]} /></div>
    {category.slug === "3d-printing-stl" && page === 1 && <StlCategoryGuide />}
    {count > 1 && <nav aria-label="صفحات محصولات دسته" className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pb-8">
      {Array.from({ length: count }, (_, i) => i + 1).map(n =>
        <Link key={n} href={categoryPageHref(category.slug, n)} aria-current={n === page ? "page" : undefined}
          className={`rounded-lg border px-3 py-2 text-sm font-bold ${n === page ? "border-[#ef394e] bg-[#ef394e] text-white" : "border-gray-200 bg-white text-gray-700"}`}>
          {n.toLocaleString("fa")}
        </Link>)}
    </nav>}
    {page === 1 && ["doors-gates", "panels", "railings-guards"].includes(category.slug) && current.length > 0 &&
      <CategorySelectionGuide slug={category.slug} posts={await getPublishedBlogPosts()} />}
  </>;
}
