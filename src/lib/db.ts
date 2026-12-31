import { getAdminAccessToken, getAdminClient } from "./adminAuth";
import {
  AccountingEntry,
  AdBanner,
  BlogPost,
  Coupon,
  CustomDesignRequest,
  CustomPage,
  DxfProduct,
  PaymentSettings,
  SiteConfig,
  SmsLogEntry,
  StoreOrder,
  UserAccount,
} from "@/types";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export async function createCustomRequestInSupabase(cfg: SupabaseConfig, request: CustomDesignRequest) {
  const result = await supabaseFetch(cfg, "custom_requests", {
    method: "POST",
    body: JSON.stringify([{ id: request.id, status: request.status, data: request }]),
  });
  return { ok: result.ok, error: result.error };
}

export function getSupabaseConfig(settings?: PaymentSettings): SupabaseConfig | null {
  const url =
    settings?.supabaseUrl?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    "";
  const anonKey =
    settings?.supabaseAnonKey?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";

  if (!url || !anonKey) return null;
  return { url: url.replace(/\/+$/, ""), anonKey };
}

async function supabaseFetch<T>(
  cfg: SupabaseConfig,
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; data?: T; error?: string }> {
  try {
    const headers: Record<string, string> = {
      apikey: cfg.anonKey,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
      ...(options.headers as Record<string, string> | undefined),
    };
    const adminToken = await getAdminAccessToken(cfg);
    if (adminToken) {
      headers.Authorization = `Bearer ${adminToken}`;
    } else if (cfg.anonKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${cfg.anonKey}`;
    }
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      ...options,
      headers,
    });
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: `HTTP ${res.status}: ${txt.slice(0, 180)}` };
    }
    const text = await res.text();
    const data = text ? (JSON.parse(text) as T) : undefined;
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "خطا در ارتباط با Supabase",
    };
  }
}

export async function testSupabaseConnection(
  cfg: SupabaseConfig
): Promise<{ ok: boolean; message: string }> {
  const res = await supabaseFetch<unknown[]>(cfg, "settings?select=id&limit=1", {
    method: "GET",
  });
  if (res.ok) {
    return {
      ok: true,
      message: "اتصال به دیتابیس Supabase برقرار است و جدول‌ها آماده هستند.",
    };
  }
  return {
    ok: false,
    message: `اتصال برقرار نشد (${res.error}). مطمئن شوید فایل supabase/schema.sql را در SQL Editor اجرا کرده‌اید.`,
  };
}

export interface CloudSyncPayload {
  products: DxfProduct[];
  orders: StoreOrder[];
  customRequests: CustomDesignRequest[];
  coupons: Coupon[];
  ads: AdBanner[];
  accountingEntries: AccountingEntry[];
  smsLogs: SmsLogEntry[];
  users: UserAccount[];
  paymentSettings: PaymentSettings;
  siteConfig?: SiteConfig;
  customPages?: CustomPage[];
  blogPosts?: BlogPost[];
}

export async function pushStateToSupabase(
  cfg: SupabaseConfig,
  state: CloudSyncPayload
): Promise<{ ok: boolean; message: string }> {
  const tasks = [
    state.products.length > 0
      ? supabaseFetch(cfg, "products", {
          method: "POST",
          body: JSON.stringify(
            state.products.map((p) => ({ id: p.id, data: p }))
          ),
        })
      : Promise.resolve({ ok: true }),
    state.orders.length > 0
      ? supabaseFetch(cfg, "orders", {
          method: "POST",
          body: JSON.stringify(
            state.orders.map((o) => ({
              id: o.id,
              status: o.status,
              total: o.total,
              tracking_code: o.trackingCode,
              card_last4: o.cardLast4,
              customer_phone: o.customerPhone,
              data: o,
            }))
          ),
        })
      : Promise.resolve({ ok: true }),
    state.ads.length > 0
      ? supabaseFetch(cfg, "ads", {
          method: "POST",
          body: JSON.stringify(
            state.ads.map((a) => ({ id: a.id, position: a.position, enabled: a.enabled, clicks: a.clicks, data: a }))
          ),
        })
      : Promise.resolve({ ok: true }),
    state.accountingEntries.length > 0
      ? supabaseFetch(cfg, "accounting_entries", {
          method: "POST",
          body: JSON.stringify(
            state.accountingEntries.map((e) => ({
              id: e.id,
              type: e.type,
              amount: e.amount,
              data: e,
            }))
          ),
        })
      : Promise.resolve({ ok: true }),
    state.users.length > 0
      ? supabaseFetch(cfg, "users", {
          method: "POST",
          body: JSON.stringify(
            state.users.map((u) => ({
              id: u.id,
              phone: u.phone,
              data: u,
            }))
          ),
        })
      : Promise.resolve({ ok: true }),
    state.coupons.length > 0
      ? supabaseFetch(cfg, "coupons", {
          method: "POST",
          body: JSON.stringify(
            state.coupons.map((c) => ({
              code: c.code,
              percent: c.percent,
              active: c.active,
            }))
          ),
        })
      : Promise.resolve({ ok: true }),
    state.customRequests.length > 0
      ? supabaseFetch(cfg, "custom_requests", {
          method: "POST",
          body: JSON.stringify(
            state.customRequests.map((r) => ({
              id: r.id,
              status: r.status,
              data: r,
            }))
          ),
        })
      : Promise.resolve({ ok: true }),
    state.smsLogs.length > 0
      ? supabaseFetch(cfg, "sms_logs", {
          method: "POST",
          body: JSON.stringify(
            state.smsLogs.map((s) => ({
              id: s.id,
              raw_text: s.rawText,
              bank_name: s.bankName,
              amount_toman: s.amountToman,
              tracking_code: s.trackingCode,
              card_last4: s.cardLast4,
              is_deposit: s.isDeposit,
              matched_order_id: s.matchedOrderId,
              status: s.status,
              message: s.message,
            }))
          ),
        })
      : Promise.resolve({ ok: true }),
    supabaseFetch(cfg, "settings", {
      method: "POST",
      body: JSON.stringify([
        { id: "global", data: state.paymentSettings },
        ...(state.siteConfig ? [{ id: "site_config", data: state.siteConfig }] : []),
        ...(state.customPages ? [{ id: "custom_pages", data: { pages: state.customPages } }] : []),
      ]),
    }),
    ...(state.blogPosts && state.blogPosts.length > 0
      ? [
          supabaseFetch(cfg, "blog_posts", {
            method: "POST",
            body: JSON.stringify(
              state.blogPosts.map((post) => ({
                slug: post.slug,
                data: post,
              }))
            ),
          }),
        ]
      : []),
  ];

  const results = await Promise.all(tasks);
  const failed = results.find((r) => !r.ok);
  if (failed && "error" in failed && typeof failed.error === "string") {
    return { ok: false, message: failed.error };
  }
  if (failed) {
    return { ok: false, message: "خطا در همگام‌سازی" };
  }
  return { ok: true, message: "همگام‌سازی کامل با دیتابیس ابری Supabase انجام شد." };
}

export async function upsertProductToSupabase(
  cfg: SupabaseConfig,
  product: DxfProduct
): Promise<{ ok: boolean; error?: string }> {
  const res = await supabaseFetch(cfg, "products", {
    method: "POST",
    body: JSON.stringify([{ id: product.id, data: product }]),
  });
  return { ok: res.ok, error: res.error };
}

export async function createProductInSupabase(cfg: SupabaseConfig, product: DxfProduct) {
  try {
    if (!(await getAdminAccessToken(cfg))) {
      return { ok: false as const, error: "نشست مدیر فعال نیست. دوباره وارد پنل شوید." };
    }
    const { data, error } = await getAdminClient(cfg)
      .from("products")
      .insert({ id: product.id, data: product })
      .select("id,data")
      .single();
    if (error || data?.id !== product.id) {
      return { ok: false as const, error: error?.message || "ثبت محصول در دیتابیس تأیید نشد." };
    }
    return { ok: true as const, product: data.data as DxfProduct };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "ارتباط با دیتابیس برقرار نشد." };
  }
}

export async function saveExistingProductToSupabase(
  cfg: SupabaseConfig,
  productId: string,
  patch: Partial<Omit<DxfProduct, "id" | "createdAt">>
) {
  try {
    if (!(await getAdminAccessToken(cfg))) {
      return { ok: false as const, error: "نشست مدیر فعال نیست. دوباره وارد پنل شوید." };
    }
    const client = getAdminClient(cfg);
    const row = await client.from("products").select("data,updated_at").eq("id", productId).single();
    if (row.error || !row.data?.data) {
      return { ok: false as const, error: "خواندن آخرین نسخهٔ محصول ناموفق بود." };
    }
    const product = { ...row.data.data, ...patch, id: productId };
    const { data, error } = await client
      .from("products")
      .update({ data: product, updated_at: new Date().toISOString() })
      .eq("id", productId)
      .eq("updated_at", row.data.updated_at)
      .select("id,data")
      .single();
    if (error || data?.id !== product.id || data.data?.price !== product.price ||
        data.data?.isFree !== product.isFree || data.data?.pricingTier !== product.pricingTier) {
      return { ok: false as const, error: error?.message || "دیتابیس ذخیرهٔ قیمت را تأیید نکرد." };
    }
    return { ok: true as const, product: data.data as DxfProduct };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "ارتباط با دیتابیس برقرار نشد." };
  }
}

export async function upsertBlogPostToSupabase(
  cfg: SupabaseConfig,
  post: BlogPost
): Promise<{ ok: boolean; error?: string }> {
  const res = await supabaseFetch(cfg, "blog_posts", {
    method: "POST",
    body: JSON.stringify([{ slug: post.slug, data: post }]),
  });
  return { ok: res.ok, error: res.error };
}

export async function upsertSettingToSupabase(
  cfg: SupabaseConfig,
  id: string,
  data: unknown
): Promise<{ ok: boolean; error?: string }> {
  const res = await supabaseFetch(cfg, "settings", {
    method: "POST",
    body: JSON.stringify([{ id, data }]),
  });
  return { ok: res.ok, error: res.error };
}

export async function saveAccountingEntryToSupabase(
  cfg: SupabaseConfig, entry: AccountingEntry
): Promise<{ ok: boolean; error?: string }> {
  const res = await supabaseFetch(cfg, "accounting_entries", {
    method: "POST",
    body: JSON.stringify([{ id: entry.id, type: entry.type, amount: entry.amount, data: entry }]),
  });
  return { ok: res.ok, error: res.error };
}

export async function saveAdminOrderStatus(
  cfg: SupabaseConfig, orderId: string, status: StoreOrder["status"], adminNote?: string
): Promise<boolean> {
  try {
    const client = getAdminClient(cfg);
    const row = await client.from("orders").select("status,data,updated_at").eq("id", orderId).single();
    if (row.error || !row.data || row.data.data.isTest || row.data.data.isArchived) return false;
    if (row.data.status === "paid" || (status === "rejected" && row.data.status !== "pending_verification")) return false;
    const result = await client.from("orders")
      .update({
        status,
        data: { ...row.data.data, status, adminNote: adminNote ?? row.data.data.adminNote },
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .eq("status", row.data.status)
      .eq("updated_at", row.data.updated_at)
      .select("status").single();
    return !result.error && result.data?.status === status;
  } catch {
    return false;
  }
}

export async function saveAdminOrderNote(
  cfg: SupabaseConfig, orderId: string, adminNote: string
): Promise<boolean> {
  try {
    const client = getAdminClient(cfg);
    const row = await client.from("orders").select("status,data,updated_at").eq("id", orderId).single();
    if (row.error || !row.data || row.data.data?.isTest) return false;
    const clean = adminNote.trim().slice(0, 600);
    const result = await client.from("orders")
      .update({
        data: { ...row.data.data, adminNote: clean },
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)
      .eq("updated_at", row.data.updated_at)
      .select("id").single();
    return !result.error && result.data?.id === orderId;
  } catch {
    return false;
  }
}

export async function upsertOrderToSupabase(
  cfg: SupabaseConfig,
  order: StoreOrder
): Promise<boolean> {
  const res = await supabaseFetch(cfg, "orders", {
    method: "POST",
    body: JSON.stringify([
      {
        id: order.id,
        status: order.status,
        total: order.total,
        tracking_code: order.trackingCode,
        card_last4: order.cardLast4,
        customer_phone: order.customerPhone,
        data: order,
      },
    ]),
  });
  return res.ok;
}

export async function pullOrdersFromSupabase(
  cfg: SupabaseConfig,
  orderIds?: string[],
): Promise<StoreOrder[] | null> {
  const ids = orderIds?.filter((id) => /^ORD-[A-Z0-9-]{1,60}$/i.test(id));
  if (ids?.length === 0) return [];
  const filter = ids ? `&id=in.(${ids.map(encodeURIComponent).join(",")})` : "";
  const res = await supabaseFetch<{ id: string; status: string; data: StoreOrder }[]>(
    cfg,
    `orders?select=id,status,data&order=created_at.desc${filter}`,
    { method: "GET" }
  );
  if (!res.ok || !res.data) return null;
  return res.data.map((row) => ({
    ...row.data,
    status: (row.status as StoreOrder["status"]) || row.data.status,
  }));
}

export interface StoreSnapshot {
  products?: DxfProduct[];
  coupons?: Coupon[];
  ads?: AdBanner[];
  accountingEntries?: AccountingEntry[];
  customRequests?: CustomDesignRequest[];
  paymentSettings?: PaymentSettings;
  siteConfig?: SiteConfig;
  customPages?: CustomPage[];
  blogPosts?: BlogPost[];
}

export async function deleteRowFromSupabase(
  cfg: SupabaseConfig,
  table: string,
  idColumn: string,
  idValue: string
): Promise<boolean> {
  const query = `${table}?${encodeURIComponent(idColumn)}=eq.${encodeURIComponent(idValue)}`;
  const res = await supabaseFetch(cfg, query, { method: "DELETE" });
  return res.ok;
}

export async function pullStoreSnapshotFromSupabase(
  cfg: SupabaseConfig,
  options?: { includeAdminData?: boolean }
): Promise<StoreSnapshot | null> {
  const includeAdminData = options?.includeAdminData === true;
  const emptyResult = Promise.resolve({ ok: false, data: null });
  const [productsRes, couponsRes, adsRes, accRes, reqRes, settingsRes, blogRes] =
    await Promise.all([
      supabaseFetch<{ id: string; data: DxfProduct }[]>(
        cfg,
        includeAdminData ? "products?select=id,data" : "products_public?select=id,data",
        { method: "GET" }
      ),
      supabaseFetch<Coupon[]>(
        cfg,
        "coupons?select=code,percent,active",
        { method: "GET" }
      ),
      supabaseFetch<{ id: string; enabled: boolean; clicks: number; data: AdBanner }[]>(
        cfg,
        "ads?select=id,enabled,clicks,data",
        { method: "GET" }
      ),
      includeAdminData
        ? supabaseFetch<{ id: string; type: string; amount: number; data: AccountingEntry }[]>(
            cfg,
            "accounting_entries?select=id,type,amount,data",
            { method: "GET" }
          )
        : emptyResult,
      includeAdminData
        ? supabaseFetch<{ id: string; status: string; data: CustomDesignRequest }[]>(
            cfg,
            "custom_requests?select=id,status,data",
            { method: "GET" }
          )
        : emptyResult,
      supabaseFetch<{ id: string; data: Record<string, unknown> }[]>(
        cfg,
        "settings?select=id,data",
        { method: "GET" }
      ),
      supabaseFetch<{ slug: string; data: BlogPost }[]>(
        cfg,
        "blog_posts?select=slug,data",
        { method: "GET" }
      ),
    ]);

  if (
    !productsRes.ok &&
    !couponsRes.ok &&
    !adsRes.ok &&
    !accRes.ok &&
    !reqRes.ok &&
    !settingsRes.ok &&
    !blogRes.ok
  ) {
    return null;
  }

  const snapshot: StoreSnapshot = {};

  if (productsRes.ok && Array.isArray(productsRes.data)) {
    snapshot.products = productsRes.data.map((row) => row.data);
  }
  if (couponsRes.ok && Array.isArray(couponsRes.data)) {
    snapshot.coupons = couponsRes.data.map((row) => ({
      code: row.code,
      percent: row.percent,
      active: row.active,
    }));
  }
  if (adsRes.ok && Array.isArray(adsRes.data)) {
    snapshot.ads = adsRes.data.map((row) => ({
      ...row.data,
      enabled: typeof row.enabled === "boolean" ? row.enabled : row.data.enabled,
      clicks: typeof row.clicks === "number" ? row.clicks : row.data.clicks,
    }));
  }
  if (accRes.ok && Array.isArray(accRes.data)) {
    snapshot.accountingEntries = accRes.data.map((row) => row.data);
  }
  if (reqRes.ok && Array.isArray(reqRes.data)) {
    snapshot.customRequests = reqRes.data.map((row) => ({
      ...row.data,
      status: (row.status as CustomDesignRequest["status"]) || row.data.status,
    }));
  }
  if (settingsRes.ok && Array.isArray(settingsRes.data)) {
    let publicPaymentRow: PaymentSettings | null = null;
    for (const row of settingsRes.data) {
      if (row.id === "global" && row.data) {
        snapshot.paymentSettings = row.data as unknown as PaymentSettings;
      }
      if (row.id === "payment_public" && row.data) {
        publicPaymentRow = row.data as unknown as PaymentSettings;
      }
      if (row.id === "site_config" && row.data) {
        snapshot.siteConfig = row.data as unknown as SiteConfig;
      }
      if (row.id === "custom_pages" && row.data && Array.isArray((row.data as { pages?: unknown }).pages)) {
        snapshot.customPages = (row.data as { pages: CustomPage[] }).pages;
      }
    }
    if (!snapshot.paymentSettings && publicPaymentRow) {
      snapshot.paymentSettings = publicPaymentRow;
    }
  }
  if (blogRes.ok && Array.isArray(blogRes.data) && blogRes.data.length > 0) {
    snapshot.blogPosts = blogRes.data.map((row) => row.data);
  }

  return snapshot;
}

export async function uploadFileToSupabaseStorage(
  cfg: SupabaseConfig,
  file: File,
  prefix = "asset"
): Promise<{ ok: boolean; url?: string; error?: string }> {
  try {
    const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/);
    const ext = extMatch ? extMatch[1] : "bin";
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || "asset";
    const randomToken = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    const objectName = `${safePrefix}-${randomToken}.${ext}`;

    const headers: Record<string, string> = {
      apikey: cfg.anonKey,
      "Content-Type": file.type || "application/octet-stream",
    };
    const adminToken = await getAdminAccessToken(cfg);
    if (adminToken) {
      headers.Authorization = `Bearer ${adminToken}`;
    } else if (cfg.anonKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${cfg.anonKey}`;
    }

    const res = await fetch(
      `${cfg.url}/storage/v1/object/dxf-files/${objectName}`,
      {
        method: "POST",
        headers,
        body: file,
      }
    );

    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: `HTTP ${res.status}: ${txt.slice(0, 180)}` };
    }

    const publicUrl = `${cfg.url}/storage/v1/object/public/dxf-files/${objectName}`;
    return { ok: true, url: publicUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "خطا در آپلود فایل",
    };
  }
}

/** Upload a paid product archive directly to the private bucket from the admin panel. */
export async function uploadPrivateProductFile(
  cfg: SupabaseConfig,
  file: File,
): Promise<{ ok: boolean; path?: string; error?: string }> {
  try {
    const ext = file.name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || "zip";
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const adminToken = await getAdminAccessToken(cfg);
    if (!adminToken) return { ok: false, error: "ابتدا در پنل ادمین وارد شوید." };

    const res = await fetch(`${cfg.url}/storage/v1/object/dxf-private/${path}`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": file.type || "application/zip",
        "x-upsert": "false",
      },
      body: file,
    });
    if (!res.ok) {
      const message = await res.text();
      return { ok: false, error: `HTTP ${res.status}: ${message.slice(0, 180)}` };
    }
    return { ok: true, path };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "بارگذاری فایل ناموفق بود." };
  }
}

async function callEdgeFunction<T>(
  cfg: SupabaseConfig,
  functionName: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  try {
    const headers: Record<string, string> = {
      apikey: cfg.anonKey,
      "Content-Type": "application/json",
    };
    if (cfg.anonKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${cfg.anonKey}`;
    }
    const res = await fetch(`${cfg.url}/functions/v1/${functionName}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    return {
      ok: res.ok,
      status: res.status,
      data,
      error: data?.error,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : "خطا در ارتباط با سرور",
    };
  }
}

export async function requestZarinpalPayment(
  cfg: SupabaseConfig,
  payload: { orderId: string; callbackUrl: string }
): Promise<{ ok: boolean; paymentUrl?: string; authority?: string; error?: string }> {
  const res = await callEdgeFunction<{ ok?: boolean; paymentUrl?: string; authority?: string }>(
    cfg,
    "zarinpal-payment",
    { action: "request", orderId: payload.orderId, callbackUrl: payload.callbackUrl }
  );
  if (!res.ok || !res.data?.ok || !res.data?.paymentUrl) {
    return {
      ok: false,
      error: res.error || `HTTP ${res.status}: خطا در اتصال به درگاه زرین‌پال`,
    };
  }
  return {
    ok: true,
    paymentUrl: String(res.data.paymentUrl),
    authority: res.data.authority ? String(res.data.authority) : undefined,
  };
}

export async function verifyZarinpalPayment(
  cfg: SupabaseConfig,
  payload: { orderId: string; authority: string }
): Promise<{ ok: boolean; paid?: boolean; refId?: string | number | null; error?: string }> {
  const res = await callEdgeFunction<{ ok?: boolean; paid?: boolean; refId?: string | number | null }>(
    cfg,
    "zarinpal-payment",
    { action: "verify", orderId: payload.orderId, authority: payload.authority }
  );
  if (!res.ok || !res.data?.ok || !res.data?.paid) {
    return {
      ok: false,
      paid: false,
      error: res.error || `HTTP ${res.status}: تایید پرداخت ناموفق بود`,
    };
  }
  return {
    ok: true,
    paid: true,
    refId: res.data.refId ?? null,
  };
}

export const serverCheckoutEnabled = process.env.NEXT_PUBLIC_SERVER_CHECKOUT === "true";

export async function createServerCheckout(cfg: SupabaseConfig, payload: {
  items: { productId: string; license: string }[];
  coupon: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: string;
  trackingCode: string;
  cardLast4: string;
  customerAccessToken?: string;
}, action: "create" | "membership" = "create") {
  return callEdgeFunction<{ order: StoreOrder; accessToken: string }>(
    cfg, "checkout-order", { action, ...payload },
  );
}

export function saveCheckoutToken(orderId: string, token: string) {
  window.localStorage.setItem(`tarhdxf-checkout:${orderId}`, token);
}

export function getCheckoutToken(orderId: string): string | undefined {
  try {
    return window.localStorage.getItem(`tarhdxf-checkout:${orderId}`) || undefined;
  } catch {
    return undefined;
  }
}

export async function readServerCheckout(cfg: SupabaseConfig, orderId: string, accessToken: string) {
  return callEdgeFunction<{ order: Pick<StoreOrder, "id" | "status" | "total" | "items" | "paymentMethod" | "createdAt"> & { trackingCode: string | null; adminNote?: string | null } }>(
    cfg, "checkout-order", { action: "read", orderId, accessToken },
  );
}

export async function requestBitpayPayment(
  cfg: SupabaseConfig,
  payload: { orderId: string; callbackUrl: string; accessToken?: string }
): Promise<{ ok: boolean; paymentUrl?: string; idGet?: number; error?: string }> {
  const res = await callEdgeFunction<{ ok?: boolean; paymentUrl?: string; idGet?: number }>(
    cfg,
    "bitpay-payment",
    { action: "request", ...payload, accessToken: payload.accessToken ?? getCheckoutToken(payload.orderId) }
  );
  if (!res.ok || !res.data?.ok || !res.data?.paymentUrl) {
    return {
      ok: false,
      error: res.error || `HTTP ${res.status}: خطا در اتصال به درگاه بیت‌پی`,
    };
  }
  return {
    ok: true,
    paymentUrl: String(res.data.paymentUrl),
    idGet: res.data.idGet,
  };
}

export async function verifyBitpayPayment(
  cfg: SupabaseConfig,
  payload: { orderId: string; transId: string; idGet: string }
): Promise<{ ok: boolean; paid?: boolean; alreadyPaid?: boolean; refId?: string | number | null; error?: string }> {
  const res = await callEdgeFunction<{ ok?: boolean; paid?: boolean; alreadyPaid?: boolean; refId?: string | number | null }>(
    cfg,
    "bitpay-payment",
    { action: "verify", ...payload, accessToken: getCheckoutToken(payload.orderId) }
  );
  if (!res.ok || !res.data?.ok || !res.data?.paid) {
    return {
      ok: false,
      paid: false,
      error: res.error || `HTTP ${res.status}: تایید پرداخت بیت‌پی ناموفق بود`,
    };
  }
  return {
    ok: true,
    paid: true,
    alreadyPaid: Boolean(res.data.alreadyPaid),
    refId: res.data.refId ?? null,
  };
}

export async function getSignedDxfDownloadUrl(
  cfg: SupabaseConfig,
  payload: { orderId: string; productId: string; customerPhone?: string; accessToken?: string }
): Promise<{ ok: boolean; signedUrl?: string; expiresIn?: number; error?: string }> {
  try {
    const headers: Record<string, string> = {
      apikey: cfg.anonKey,
      "Content-Type": "application/json",
    };
    if (cfg.anonKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${cfg.anonKey}`;
    }
    const res = await fetch(`${cfg.url}/functions/v1/download-dxf`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ...payload, accessToken: payload.accessToken ?? getCheckoutToken(payload.orderId) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok || !data?.signedUrl) {
      return {
        ok: false,
        error: data?.error || `HTTP ${res.status}: خطا در دریافت لینک دانلود امن`,
      };
    }
    return {
      ok: true,
      signedUrl: String(data.signedUrl),
      expiresIn: typeof data.expiresIn === "number" ? data.expiresIn : 600,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "خطا در ارتباط با سرور دانلود",
    };
  }
}
