export type CategoryType = 'subscriptions' | 'accounts' | 'activation_keys' | 'gift_cards';

export interface Product {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  priceUSD: number;
  category: CategoryType;
  stock: number;
  image: string;
  rating: number;
  reviewsCount: number;
  isPopular?: boolean;
  deliveryFeaturesAr: string[];
  deliveryFeaturesEn: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  term: 'monthly' | 'yearly';
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Order {
  id: string;
  email: string;
  phone: string;
  name: string;
  items: CartItem[];
  totalUSD: number;
  paymentMethod: 'stripe' | 'paypal' | 'binance' | 'usdt' | 'whatsapp' | 'manual';
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  receiptUrl?: string;
  promoCode?: string;
  createdAt: string;
  deliveryData?: string[]; // Delivered codes / account details
  affiliateCode?: string;
}

export interface Coupon {
  code: string;
  discountPercent: number;
  expiresAt: string;
  isActive: boolean;
  usedCount: number;
}

export interface AuditLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  type: 'info' | 'success' | 'warn' | 'error';
}

export interface Affiliate {
  code: string;
  userId: string;
  clicks: number;
  leads: number;
  earnings: number;
}
