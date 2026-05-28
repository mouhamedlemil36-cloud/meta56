import fs from 'fs';
import path from 'path';
import { Product, Order, Coupon, AuditLog, Affiliate } from '../src/types';

const DATA_DIR = path.join(process.cwd(), 'data');

// Setup default products
const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'netflix-premium',
    nameAr: 'حساب نتفليكس بريميوم 4K (شاشة خاصة)',
    nameEn: 'Netflix Premium 4K Private Screen',
    descriptionAr: 'حساب نتفليكس بريميوم رسمي بجودة فائقة 4K UHD. شاشة مستقلة خاصة بك طوال فترة الاشتراك مع إمكانية التنزيل.',
    descriptionEn: 'Official premium Netflix account with ultra-high-definition 4K UHD. A private separate profile just for you with offline downloads enabled.',
    priceUSD: 4.99,
    category: 'subscriptions',
    stock: 82,
    image: 'https://images.unsplash.com/photo-1574375927938-d5a98e8fed85?w=500&auto=format&fit=crop&q=60',
    rating: 4.9,
    reviewsCount: 142,
    isPopular: true,
    deliveryFeaturesAr: ['تسليم فوري تلقائي', 'ضمان كامل طوال المدة', 'دعم الاسترداد والتثبيت', 'جودة 4K UHD فائقة'],
    deliveryFeaturesEn: ['Instant Auto-Delivery', 'Full Warranty Protection', 'Refund & Setup Support', 'Ultra 4K UHD Quality']
  },
  {
    id: 'shahid-vip',
    nameAr: 'اشتراك شاهد VIP الرياضية والترفيه (شهر)',
    nameEn: 'Shahid VIP Sports & Entertainment (1 Month)',
    descriptionAr: 'استمتع بدوري روشن السعودي، دوري أبطال آسيا، وأحدث الأفلام والمسلسلات الحصرية من لودي شاهد بجودة Full HD.',
    descriptionEn: 'Enjoy Saudi Roshon League, AFC Champions League, and the newest exclusive movies and TV series on Shahid in crisp Full HD.',
    priceUSD: 7.99,
    category: 'subscriptions',
    stock: 120,
    image: 'https://images.unsplash.com/photo-1522869635100-9f4c5e86aa37?w=500&auto=format&fit=crop&q=60',
    rating: 4.8,
    reviewsCount: 389,
    isPopular: true,
    deliveryFeaturesAr: ['تفعيل رسمي بميل خاص', 'دوري روشن والبطولات الرياضية', 'بدون إعلانات ومقاطع بملئ الشاشة', 'يعمل على التلفزيون والهاتف'],
    deliveryFeaturesEn: ['Official Account Activation', 'Saudi Pro League & Sports Cups', 'Commercial-Free Playback', 'Works on Smart TV & Mobile']
  },
  {
    id: 'tod-tv-sports',
    nameAr: 'اشتراك TOD TV باقة الرياضة والترفيه (شهر)',
    nameEn: 'TOD TV Sports & Entertainment - 1 Month',
    descriptionAr: 'البث المباشر الرسمي لمباريات الدوري الإنجليزي الممتاز، دوري أبطال أوروبا، والدوري الإسباني بجودة عالية بدون انقطاع.',
    descriptionEn: 'Official high-quality streaming for English Premier League, UEFA Champions League, and La Liga matches with zero lag.',
    priceUSD: 14.50,
    category: 'subscriptions',
    stock: 35,
    image: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=500&auto=format&fit=crop&q=60',
    rating: 4.7,
    reviewsCount: 94,
    deliveryFeaturesAr: ['حساب وماتشات HD', 'بث مباشر رسمي بدون تأخير', 'تطبيق ذكي لجميع الشاشات', 'بث آمن بروفيشنال'],
    deliveryFeaturesEn: ['HD Account & Match Stream', 'Official Low-latency Stream', 'Dedicated TV App Support', 'Secure Connection']
  },
  {
    id: 'iptv-premium-1yr',
    nameAr: 'اكسبريس IPTV سمارت سيرفر (سنة كاملة)',
    nameEn: 'Express IPTV Smart Server (1 Year)',
    descriptionAr: 'سيرفر IPTV جولد متكامل يضم أكثر من 12,000 قناة بث مباشر بالإضافة لمكتبة ضخمة تضم 50,000 فيلم ومسلسل متجدد يومياً.',
    descriptionEn: 'Comprehensive premium Gold IPTV server with 12,000+ live TV channels, plus a massive library of 50,000+ movies & serials daily updated.',
    priceUSD: 24.99,
    category: 'subscriptions',
    stock: 250,
    image: 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=500&auto=format&fit=crop&q=60',
    rating: 4.9,
    reviewsCount: 520,
    isPopular: true,
    deliveryFeaturesAr: ['أكثر من 12 ألف قناة مشفرة مفتوحة', 'مكتبة أفلام متحدثة بالذكاء الاصطناعي', 'سيرفرات فائقة السرعة مانعة للتشويش', 'تسليم اشتراك بصيغة M3U و Xtream'],
    deliveryFeaturesEn: ['12k+ Unlocked Premium Channels', 'Fresh Smart Movie Database', 'Ultra-fast Bufferless Servers', 'Delivered as M3U + Xtream API']
  },
  {
    id: 'pubg-uc-660',
    nameAr: 'شحن شدات ببجي 660 UC (عن طريق الايدي ID)',
    nameEn: 'PUBG UC 660 Coins (via Player ID)',
    descriptionAr: 'شحن فوري ورسمي لشدات ببجي موبايل PUBG UC. يتم تعبئة الرصيد مباشرة في حسابك بعد تزويدنا برقم الآيدي الخاص بك.',
    descriptionEn: 'Instant official top-up for PUBG Mobile UC. Pack is recharged online directly into your game account using your Character ID.',
    priceUSD: 9.99,
    category: 'activation_keys',
    stock: 999,
    image: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=500&auto=format&fit=crop&q=60',
    rating: 4.9,
    reviewsCount: 1650,
    isPopular: true,
    deliveryFeaturesAr: ['شحن فوري بالكامل', 'آمن ورسمي 100%', 'لا يتطلب كلمة مرور الحساب', 'تأكيد العملية عبر بريدك'],
    deliveryFeaturesEn: ['Immediate Fulfillment', '100% Secure & Official', 'No Password Required', 'Transaction Email Confirm']
  },
  {
    id: 'steam-gift-50',
    nameAr: 'بطاقة هدايا ستيم بقيمة 50 دولار امريكي',
    nameEn: 'Steam Wallet Gift Card $50 USD',
    descriptionAr: 'كود بطاقة هدايا ستيم الرقمية لزيادة رصيد محفظتك على متجر ستيم لشراء الألعاب، الاضافات، والمحتويات الإضافية.',
    descriptionEn: 'Digital Steam Gift Card code to top up your Steam Wallet balance and purchase your preferred PC games, DLC, and items.',
    priceUSD: 49.99,
    category: 'gift_cards',
    stock: 64,
    image: 'https://images.unsplash.com/photo-1612287230202-1bf1d85d1bdf?w=500&auto=format&fit=crop&q=60',
    rating: 4.6,
    reviewsCount: 88,
    deliveryFeaturesAr: ['كود رقمي أصلي ومفعل', 'تسليم فوري بعد الدفع مباشرة', 'للشحن على الحساب الأمريكي والعالمي', 'صلاحية مدى الحياة للكود'],
    deliveryFeaturesEn: ['Genuine Activated Digital Code', 'Instant Automatic Key Delivery', 'For US & Global Steam Wallets', 'Lifetime Activation Guarantee']
  }
];

const DEFAULT_COUPONS: Coupon[] = [
  { code: 'WELCOME10', discountPercent: 10, expiresAt: '2027-12-31', isActive: true, usedCount: 5 },
  { code: 'SUPER30', discountPercent: 30, expiresAt: '2027-06-30', isActive: true, usedCount: 12 },
  { code: 'SAVE15', discountPercent: 15, expiresAt: '2027-08-15', isActive: true, usedCount: 1 }
];

// Helper to ensure database is set up
export function ensureDB() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const files = {
    'products.json': DEFAULT_PRODUCTS,
    'orders.json': [],
    'coupons.json': DEFAULT_COUPONS,
    'logs.json': [
      {
        id: 'init-store',
        action: 'System Start',
        details: 'تم بدء تشغيل المتجر وقاعدة البيانات المحلية بنجاح.',
        timestamp: new Date().toISOString(),
        type: 'success'
      }
    ],
    'affiliates.json': [
      { code: 'MARKETING26', userId: 'user_aff_1', clicks: 250, leads: 18, earnings: 45.50 }
    ]
  };

  Object.entries(files).forEach(([file, defaultData]) => {
    const filePath = path.join(DATA_DIR, file);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2), 'utf8');
    }
  });
}

// Low-level read/write
function readData<T>(fileName: string): T {
  ensureDB();
  const filePath = path.join(DATA_DIR, fileName);
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading data from ${fileName}:`, err);
    return [] as unknown as T;
  }
}

function writeData<T>(fileName: string, data: T): void {
  ensureDB();
  const filePath = path.join(DATA_DIR, fileName);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error(`Error writing data to ${fileName}:`, err);
  }
}

// DB interfaces
export const db = {
  getProducts: (): Product[] => readData<Product[]>('products.json'),
  saveProducts: (products: Product[]) => writeData('products.json', products),

  getOrders: (): Order[] => readData<Order[]>('orders.json'),
  saveOrders: (orders: Order[]) => writeData('orders.json', orders),

  getCoupons: (): Coupon[] => readData<Coupon[]>('coupons.json'),
  saveCoupons: (coupons: Coupon[]) => writeData('coupons.json', coupons),

  getLogs: (): AuditLog[] => readData<AuditLog[]>('logs.json'),
  saveLogs: (logs: AuditLog[]) => writeData('logs.json', logs),

  getAffiliates: (): Affiliate[] => readData<Affiliate[]>('affiliates.json'),
  saveAffiliates: (affiliates: Affiliate[]) => writeData('affiliates.json', affiliates)
};

// Add helper to log audits
export function addAuditLog(action: string, details: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') {
  const logs = db.getLogs();
  const newLog: AuditLog = {
    id: 'log-' + Math.random().toString(36).substring(2, 9),
    action,
    details,
    timestamp: new Date().toISOString(),
    type
  };
  logs.unshift(newLog); // Place newest first
  db.saveLogs(logs.slice(0, 500)); // Keep last 500 logs
}

// Generate digital assets codes for product auto delivery simulation
export function generateDigitalCodes(productId: string, quantity: number): string[] {
  const codes: string[] = [];
  for (let i = 0; i < quantity; i++) {
    const uniqueHash = Math.random().toString(36).substring(2, 8).toUpperCase();
    if (productId.includes('netflix')) {
      codes.push(`إيميل الدخول: user-${uniqueHash}@netflixpremium.com | رمز المرور: NetF$xP${uniqueHash} | شاشة رقم: 3 [PIN: 4402]`);
    } else if (productId.includes('shahid')) {
      codes.push(`حساب شاهد VIP مفعَل: user-${uniqueHash}@shahidvip.me | كلمة السر: Shd-${uniqueHash}-VIP`);
    } else if (productId.includes('tod-tv')) {
      codes.push(`تنشيط تود TOD TV: Code = TOD-VIP-${uniqueHash}-PASS`);
    } else if (productId.includes('iptv')) {
      codes.push(`رابط IPTV Xtream: http://smart-tv-dns.org:8080 | اسم المستخدم: usr-${uniqueHash} | رمز المرور: pswd-x-${uniqueHash}`);
    } else if (productId.includes('pubg')) {
      codes.push(`كود شحن PUBG UC رسمي: UC-CODE-PUBG-M-${uniqueHash}-8573X`);
    } else {
      codes.push(`رمز بطاقة رقمي مفعل: CARD-KEY-${uniqueHash}-DELIVERED-OK`);
    }
  }
  return codes;
}
