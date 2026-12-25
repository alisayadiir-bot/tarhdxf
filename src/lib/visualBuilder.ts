export type BuilderSlot = "header" | "home-top" | "home-bottom" | "footer";
export type WidgetType = "heading" | "text" | "button" | "image" | "slider" | "code";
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
}
export interface VisualBuilderConfig { version: 1; widgets: VisualWidget[] }

export const SLOT_LABELS: Record<BuilderSlot, string> = {
  header: "کنار هدر سایت",
  "home-top": "ابتدای صفحه اصلی",
  "home-bottom": "پایین صفحه اصلی",
  footer: "بالای فوتر سایت",
};
export const WIDGET_LABELS: Record<WidgetType, string> = {
  heading: "عنوان", text: "متن", button: "دکمه", image: "تصویر", slider: "اسلایدر", code: "HTML / CSS",
};
export function getVisualBuilder(config: object): VisualBuilderConfig {
  const value = (config as { visualBuilder?: Partial<VisualBuilderConfig> }).visualBuilder;
  if (value?.version !== 1 || !Array.isArray(value.widgets)) return { version: 1, widgets: [] };
  const widgets = value.widgets.filter((w): w is VisualWidget =>
    !!w && typeof w.id === "string" && w.type in WIDGET_LABELS && w.slot in SLOT_LABELS
  ).slice(0, 100).map(w => ({
    ...w, enabled: w.enabled !== false,
    title: typeof w.title === "string" ? w.title : "",
    text: typeof w.text === "string" ? w.text : "",
    url: typeof w.url === "string" ? w.url : "",
    images: Array.isArray(w.images) ? w.images.filter((s): s is string => typeof s === "string").slice(0, 20) : [],
    color: /^#[0-9a-f]{6}$/i.test(w.color || "") ? w.color : "#ef394e",
    html: typeof w.html === "string" ? w.html.slice(0, 30000) : "",
    css: typeof w.css === "string" ? w.css.slice(0, 15000) : "",
  }));
  return { version: 1, widgets };
}
export function safeBuilderUrl(value: string): string {
  const url = value.trim();
  if (/^\/(?!\/)/.test(url) || /^#[\w-]+$/.test(url)) return url;
  try { const parsed = new URL(url); return parsed.protocol === "https:" ? parsed.href : ""; } catch { return ""; }
}
