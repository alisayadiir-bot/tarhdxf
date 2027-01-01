import type { SupabaseConfig } from "./db";

export const PENDING_FREE_DOWNLOAD_KEY = "tarhdxf-pending-free-download";
const PENDING_TTL_MS = 2 * 60 * 60 * 1000;

export type PendingFreeDownload = {
  productId: string;
  title?: string;
  returnTo?: string;
  createdAt: number;
};

export type FreeDownloadResult =
  | { ok: true; signedUrl: string }
  | { ok: false; status: number; code?: string; error: string };

export function isSafeInternalPath(path?: string | null): path is string {
  return Boolean(
    typeof path === "string" &&
      path.startsWith("/") &&
      !path.startsWith("//") &&
      !path.startsWith("/\\")
  );
}

export function buildFreeDownloadLoginUrl(productId: string): string {
  return `/panel/?intent=free-download&product=${encodeURIComponent(productId)}#login`;
}

export function savePendingFreeDownload(item: {
  productId: string;
  title?: string;
  returnTo?: string;
}): void {
  if (typeof window === "undefined") return;
  const cleanId = item.productId.trim();
  if (!cleanId) return;
  const payload: PendingFreeDownload = {
    productId: cleanId,
    title: item.title?.trim() || undefined,
    returnTo: isSafeInternalPath(item.returnTo) ? item.returnTo : undefined,
    createdAt: Date.now(),
  };
  try {
    window.localStorage.setItem(PENDING_FREE_DOWNLOAD_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy mode errors; URL query param still carries productId.
  }
}

export function readPendingFreeDownload(): PendingFreeDownload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_FREE_DOWNLOAD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingFreeDownload> | null;
    if (
      !parsed ||
      typeof parsed.productId !== "string" ||
      !parsed.productId.trim() ||
      typeof parsed.createdAt !== "number" ||
      Date.now() - parsed.createdAt > PENDING_TTL_MS
    ) {
      window.localStorage.removeItem(PENDING_FREE_DOWNLOAD_KEY);
      return null;
    }
    return {
      productId: parsed.productId.trim(),
      title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim() : undefined,
      returnTo: isSafeInternalPath(parsed.returnTo) ? parsed.returnTo : undefined,
      createdAt: parsed.createdAt,
    };
  } catch {
    return null;
  }
}

export function clearPendingFreeDownload(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PENDING_FREE_DOWNLOAD_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export async function requestFreeDownloadUrl(
  cfg: SupabaseConfig,
  accessToken: string,
  productId: string
): Promise<FreeDownloadResult> {
  const response = await fetch(`${cfg.url}/functions/v1/download-free-dxf`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: cfg.anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ productId }),
  });
  const result = (await response.json().catch(() => ({}))) as {
    signedUrl?: unknown;
    code?: unknown;
    error?: unknown;
  };
  if (response.status === 401 || result.code === "AUTH_REQUIRED") {
    return {
      ok: false,
      status: 401,
      code: "AUTH_REQUIRED",
      error: "برای دانلود این فایل ابتدا وارد حساب کاربری شوید.",
    };
  }
  if (!response.ok || typeof result.signedUrl !== "string" || !result.signedUrl) {
    return {
      ok: false,
      status: response.status,
      code: typeof result.code === "string" ? result.code : undefined,
      error:
        typeof result.error === "string" && result.error.trim()
          ? result.error
          : "دانلود آماده نشد. لطفاً بعداً دوباره تلاش کنید.",
    };
  }
  return { ok: true, signedUrl: result.signedUrl };
}
