export type BuilderSlot = "header" | "home-top" | "home-bottom" | "footer";
export type WidgetType = "heading" | "text" | "button" | "image" | "slider" | "code";
export type Device = "desktop" | "mobile";
export interface WidgetStyle {
  fontSize: number;
  padding: number;
  gap: number;
  align: "start" | "center" | "end";
  background: string;
}
export interface ChromeStyle {
  showPromo: boolean;
  compactHeader: boolean;
  showTrust: boolean;
  compactFooter: boolean;
  headerBackground: string;
  footerBackground: string;
}
export interface VisualWidget {
  id: string;
  type: WidgetType;
  slot: BuilderSlot;
  enabled: boolean;
  title: string;
  text: string;
  url: string;
  images: string[];
  color: string;
  html: string;
  css: string;
  visibility?: "all" | Device;
  styles?: Partial<Record<Device, Partial<WidgetStyle>>>;
}
export interface VisualBuilderConfig {
  version: 1;
  widgets: VisualWidget[];
  chrome?: Partial<Record<Device, Partial<ChromeStyle>>>;
}
export const SLOT_LABELS: Record<BuilderSlot, string> = {
  header: "کنار هدر سایت", "home-top": "ابتدای صفحه اصلی",
  "home-bottom": "پایین صفحه اصلی", footer: "بالای فوتر سایت",
};
export const WIDGET_LABELS: Record<WidgetType, string> = {
  heading: "عنوان", text: "متن", button: "دکمه", image: "تصویر", slider: "اسلایدر", code: "HTML / CSS",
};
const defaultChrome: ChromeStyle = { showPromo: true, compactHeader: false, showTrust: true, compactFooter: false, headerBackground: "#ffffff", footerBackground: "#ffffff" };
const color = (v: unknown, fallback: string) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
const number = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
export function getWidgetStyle(w: VisualWidget, device: Device): WidgetStyle {
  const s = w.styles?.[device];
  return {
    fontSize: number(s?.fontSize, w.type === "heading" ? 24 : 14, 10, 64),
    padding: number(s?.padding, 0, 0, 64),
    gap: number(s?.gap, 8, 0, 48),
    align: s?.align === "center" || s?.align === "end" ? s.align : "start",
    background: color(s?.background, "#ffffff"),
  };
}
export function getChrome(config: VisualBuilderConfig, device: Device): ChromeStyle {
  const s = config.chrome?.[device];
  return {
    showPromo: typeof s?.showPromo === "boolean" ? s.showPromo : true,
    compactHeader: typeof s?.compactHeader === "boolean" ? s.compactHeader : false,
    showTrust: typeof s?.showTrust === "boolean" ? s.showTrust : true,
    compactFooter: typeof s?.compactFooter === "boolean" ? s.compactFooter : false,
    headerBackground: color(s?.headerBackground, defaultChrome.headerBackground),
    footerBackground: color(s?.footerBackground, defaultChrome.footerBackground),
  };
}
export function getVisualBuilder(config: object, key: "visualBuilder" | "visualBuilderPrevious" = "visualBuilder"): VisualBuilderConfig {
  const value = (config as Record<string, Partial<VisualBuilderConfig> | undefined>)[key];
  if (value?.version !== 1 || !Array.isArray(value.widgets)) return { version: 1, widgets: [] };
  const widgets = value.widgets.filter((w): w is VisualWidget =>
    !!w && typeof w.id === "string" && Object.hasOwn(WIDGET_LABELS, w.type) && Object.hasOwn(SLOT_LABELS, w.slot)
  ).slice(0, 100).map(w => ({
    ...w, enabled: w.enabled !== false,
    title: typeof w.title === "string" ? w.title : "",
    text: typeof w.text === "string" ? w.text : "",
    url: typeof w.url === "string" ? w.url : "",
    images: Array.isArray(w.images) ? w.images.filter((s): s is string => typeof s === "string").slice(0, 20) : [],
    color: color(w.color, "#ef394e"),
    html: typeof w.html === "string" ? w.html.slice(0, 30000) : "",
    css: typeof w.css === "string" ? w.css.slice(0, 15000) : "",
    visibility: w.visibility === "mobile" || w.visibility === "desktop" ? w.visibility : "all" as const,
    styles: { desktop: getWidgetStyle(w, "desktop"), mobile: getWidgetStyle(w, "mobile") },
  }));
  const normalized: VisualBuilderConfig = { version: 1, widgets };
  normalized.chrome = { desktop: getChrome(value as VisualBuilderConfig, "desktop"), mobile: getChrome(value as VisualBuilderConfig, "mobile") };
  return normalized;
}
export function hasPreviousBuilder(config: object): boolean {
  const value = (config as { visualBuilderPrevious?: Partial<VisualBuilderConfig> }).visualBuilderPrevious;
  return value?.version === 1 && Array.isArray(value.widgets);
}
export function safeBuilderUrl(value: string): string {
  const url = value.trim();
  if (/^\/(?!\/)/.test(url) || /^#[\w-]+$/.test(url)) return url;
  try { const parsed = new URL(url); return parsed.protocol === "https:" ? parsed.href : ""; } catch { return ""; }
}
