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
  cutReady: boolean;
  previewImage?: string;
  catalogName?: string;
  tags?: string[];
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
export type PaymentMethodType = "card_to_card" | "snapp_pay" | "digipay";

export interface StoreOrder {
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
}
