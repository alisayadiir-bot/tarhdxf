export type ShapePattern =
  | "mandala"
  | "islamic"
  | "geometric"
  | "mountain"
  | "gate"
  | "clock";

export type MaterialPreset =
  | "steel"
  | "blackIron"
  | "brass"
  | "walnut"
  | "neonAcrylic";

export type MachineType = "لیزر فایبر" | "لیزر CO2" | "CNC روتر" | "پلاسما";

export interface DxfProduct {
  id: string;
  title: string;
  slug: string;
  category: string;
  price: number;
  originalPrice?: number;
  dimensions: string;
  recommendedThickness: string;
  formats: string[];
  machines: MachineType[];
  pattern: ShapePattern;
  defaultMaterial: MaterialPreset;
  downloads: number;
  rating: number;
  featured?: boolean;
  isFree?: boolean;
  pricingTier?: 'standard' | 'manual';
  competitivePrice?: number;
  cutReady: boolean;
  previewImage?: string;
  /** Optional public, reduced STL used only for interactive previews. */
  previewStlUrl?: string;
  dxfFileUrl?: string;
  privateFilePath?: string;
  catalogName?: string;
  tags?: string[];
  seoTitle?: string;
  seoDescription?: string;
  description: string;
  createdAt: string;
}

export interface CartItem {
  product: DxfProduct;
  license: "personal" | "commercial";
}

export type CustomOrderStatus =
  | "pending"
  | "designing"
  | "review"
  | "completed";

export interface CustomDesignRequest {
  id: string;
  customerName: string;
  customerPhone: string;
  title: string;
  machine: MachineType;
  material: string;
  thickness: string;
  dimensions: string;
  budget: number;
  description: string;
  attachmentName?: string;
  status: CustomOrderStatus;
  quotedPrice?: number;
  designerNote?: string;
  readyFileName?: string;
  createdAt: string;
}

export type OrderStatus = "pending_verification" | "paid" | "rejected";
export type PaymentMethodType = "card_to_card" | "zarinpal" | "bitpay" | "snapp_pay" | "digipay";

export interface StoreOrder {
  isTest?: boolean;
  isArchived?: boolean;
  id: string;
  userId?: string;
  customerName: string;
  customerPhone: string;
  items: {
    productId: string;
    title: string;
    price: number;
    license: "personal" | "commercial";
    pattern: ShapePattern;
  }[];
  total: number;
  paymentMethod: PaymentMethodType;
  trackingCode: string;
  cardLast4: string;
  receiptNote?: string;
  adminNote?: string;
  createdAt: string;
  status: OrderStatus;
}

export interface UserAccount {
  id: string;
  name: string;
  phone: string;
  password: string;
  createdAt: string;
}

export interface Coupon {
  code: string;
  percent: number;
  active: boolean;
}

export interface PaymentSettings {
  cardNumber: string;
  cardHolder: string;
  bankName: string;
  snappPayEnabled: boolean;
  snappPayMerchantId?: string;
  digipayEnabled: boolean;
  digipayMerchantId?: string;
  zarinpalEnabled?: boolean;
  zarinpalMerchantId?: string;
  bitpayEnabled?: boolean;
  bitpayApiKey?: string;
  zibalEnabled?: boolean;
  zibalMerchant?: string;
  paypingEnabled?: boolean;
  paypingToken?: string;
  gatewaySandbox?: boolean;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  smsWebhookSecret?: string;
}

export interface CustomPage {
  seoTitle?: string;
  seoDescription?: string;
  id: string;
  title: string;
  slug: string;
  content: string;
  showInHeader: boolean;
  showInFooter: boolean;
  enabled: boolean;
  updatedAt: string;
}

export interface SiteConfig {
  resourceNavigation?: { id: string; label: string; hidden?: boolean }[];
  googleSearchConsoleClientId?: string;
  adPlacements?: AdSlotPosition[];
  categoryNavigation?: { id: string; label: string; parentId?: string; hidden?: boolean }[];
  pageParents?: Record<string, string>;
  brandName: string;
  brandSubtitle: string;
  promoText: string;
  primaryColor: string;
  heroBadge: string;
  heroTitle: string;
  heroDescription: string;
  heroCtaText: string;
  amazingTitle: string;
  footerAbout: string;
  supportPhone: string;
  supportEmail: string;
  copyrightText: string;
  footerTagline: string;
  telegramUrl?: string;
  eitaaUrl?: string;
  instagramUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
  ogImage?: string;
  imageAltTemplate?: string;
  keywordClusters?: string[];
}

export type AdSlotPosition = "hero" | "mid-catalog" | "footer";
export type AdPageTarget = "stl" | "zahedancnc";

export interface AdBanner {
  pageTarget?: AdPageTarget;
  id: string;
  position: AdSlotPosition;
  enabled: boolean;
  sponsorName: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  linkUrl: string;
  imageUrl?: string;
  gradient: string;
  clicks: number;
  createdAt: string;
}

export type AccountingEntryType = "income" | "expense";

export interface AccountingEntry {
  isTest?: boolean;
  id: string;
  type: AccountingEntryType;
  category: string;
  title: string;
  amount: number;
  date: string;
  paymentMethod?: PaymentMethodType | "cash" | "bank_transfer";
  orderId?: string;
  note?: string;
}

export interface SmsLogEntry {
  id: string;
  rawText: string;
  bankName: string;
  amountToman: number | null;
  trackingCode: string | null;
  cardLast4: string | null;
  isDeposit: boolean;
  matchedOrderId: string | null;
  status:
    | "matched_unlocked"
    | "unmatched"
    | "ambiguous"
    | "ignored_withdrawal"
    | "invalid";
  message: string;
  receivedAt: string;
}

export type ContentMedia = { kind: "image" | "video" | "audio"; url: string; caption: string };
export type RichTextRun = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; href?: string };
export type RichTextBlock = { kind: "paragraph" | "heading" | "bullet" | "number"; align?: "right" | "center" | "left"; runs: RichTextRun[] };

export interface BlogPost {
  courseProductSlug?: string;
  hidden?: boolean;
  learningTopic?: "corel" | "autocad" | "wood-cnc" | "stl";
  learningLevel?: "basic" | "intermediate" | "advanced";
  contentKind?: "article" | "video" | "image" | "audio" | "text";
  destinations?: string[];
  richContent?: RichTextBlock[];
  media?: ContentMedia[];
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  keywords: string[];
  category: string;
  readingTime: string;
  publishedAt: string;
  updatedAt: string;
  coverImage: string;
  excerpt: string;
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
  sources?: { title: string; url: string }[];
  relatedProductSlugs: string[];
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  kind: "review" | "question";
  createdAt: string;
}
