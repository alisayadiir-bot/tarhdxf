// Supabase Edge Function: torob-feed
// Returns live Torob-compliant JSON product feed directly from `public.products`.
// Deploy with: supabase functions deploy torob-feed --no-verify-jwt

// @ts-ignore: Deno runtime import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

interface ProductData {
  isFree?: boolean;
  slug?: string;
  title?: string;
  price?: number;
  originalPrice?: number;
  category?: string;
  previewImage?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey =
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
      Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from("products")
      .select("id, data")
      .order("created_at", { ascending: false });

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    const base = "https://tarhdxf.ir";
    const products = (data || [])
      .map((row: { id: string; data: ProductData }) => {
        const p = row.data || {};
        if (p.isFree ?? ["laser-ghab-001","laser-gol-001","laser-panel-001","laser-panel-002"].includes(row.id)) return null;
        if (!p.slug || !p.title) return null;
        const priceRial = Math.round(Number(p.price || 0) * 10);
        const oldPriceRial =
          p.originalPrice && p.originalPrice > (p.price || 0)
            ? Math.round(Number(p.originalPrice) * 10)
            : undefined;
        const imageUrl = p.previewImage
          ? p.previewImage.startsWith("http")
            ? p.previewImage
            : `${base}${p.previewImage}`
          : `${base}/previews/new-001.jpg`;

        return {
          page_url: `${base}/product/${p.slug}/`,
          title: p.title,
          price: priceRial,
          ...(oldPriceRial ? { old_price: oldPriceRial } : {}),
          availability: "instock",
          category_name: p.category || "طرح DXF",
          image_url: imageUrl,
        };
      })
      .filter(Boolean);

    return new Response(JSON.stringify({ products }), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Internal error",
      }),
      {
        status: 500,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      }
    );
  }
});
