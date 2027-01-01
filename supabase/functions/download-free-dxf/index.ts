// Signs only files explicitly marked free by an administrator, AND ONLY for signed-in registered users.
// Deploy with: supabase functions deploy download-free-dxf --no-verify-jwt
// @ts-ignore: Deno runtime import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization") || "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = match ? match[1].trim() : "";
    if (!token) {
      return reply({ error: "برای دانلود این فایل ابتدا ثبت‌نام یا وارد حساب کاربری شوید.", code: "AUTH_REQUIRED" }, 401);
    }

    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: userData, error: authError } = await client.auth.getUser(token);
    if (authError || !userData?.user?.id) {
      return reply({ error: "نشست کاربری معتبر نیست. لطفاً دوباره وارد حساب شوید.", code: "AUTH_REQUIRED" }, 401);
    }

    const body = await req.json();
    const id = typeof body.productId === "string" ? body.productId.trim() : "";
    if (!id || id.length > 200) return reply({ error: "Invalid product" }, 400);

    const { data: row, error } = await client.from("products").select("data").eq("id", id).maybeSingle();
    if (error) return reply({ error: "Product lookup failed" }, 503);
    if (!row || row.data?.isFree !== true) return reply({ error: "Not a free product" }, 403);
    const path = typeof row.data.privateFilePath === "string" ? row.data.privateFilePath.trim() : "";
    if (!path) return reply({ error: "File not configured" }, 404);
    const { data, error: signError } = await client.storage.from("dxf-private").createSignedUrl(path, 300, { download: true });
    if (signError || !data?.signedUrl) return reply({ error: "File unavailable" }, 503);
    return reply({ signedUrl: data.signedUrl });
  } catch {
    return reply({ error: "Unable to prepare download" }, 400);
  }
});
