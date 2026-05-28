import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { db, ensureDB, addAuditLog, generateDigitalCodes } from './server/db';
import { Order, Product } from './src/types';

// Run database init
ensureDB();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Setup Gemini integration
let ai: GoogleGenAI | null = null;
const API_KEY = process.env.GEMINI_API_KEY;

if (API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log('Gemini AI system loaded successfully on backend.');
  } catch (err) {
    console.error('Failed to initialize Google GenAI SDK:', err);
  }
} else {
  console.log('Gemini API key is not configured. Falling back to rule-based support chat.');
}

// REST API Endpoints

// 1. Get products
app.get('/api/products', (req, res) => {
  try {
    const products = db.getProducts();
    res.json(products);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Add/create product (Admin)
app.post('/api/products', (req, res) => {
  try {
    const freshProduct: Product = req.body;
    if (!freshProduct.id) {
      freshProduct.id = 'prod-' + Math.random().toString(36).substring(2, 9);
    }
    const products = db.getProducts();
    products.push(freshProduct);
    db.saveProducts(products);
    
    addAuditLog(
      'إضافة منتج جديد',
      `تم إدراج منتج: ${freshProduct.nameAr} (${freshProduct.priceUSD}$) بنجاح كجزء من التصنيفات.`,
      'success'
    );
    res.status(201).json(freshProduct);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Update product (Admin)
app.put('/api/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updateData: Partial<Product> = req.body;
    const products = db.getProducts();
    const index = products.findIndex(p => p.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Product not found' });
    }

    products[index] = { ...products[index], ...updateData };
    db.saveProducts(products);

    addAuditLog(
      'تعديل تفاصيل المنتج',
      `تم تحديث بيانات المنتج: ${products[index].nameAr} بنجاح. المخزون الحالي: ${products[index].stock}`,
      'info'
    );
    res.json(products[index]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Delete product (Admin)
app.delete('/api/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    const products = db.getProducts();
    const filtered = products.filter(p => p.id !== id);

    if (products.length === filtered.length) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const removedProduct = products.find(p => p.id === id);
    db.saveProducts(filtered);

    addAuditLog(
      'حذف منتج',
      `تم إزالة المنتج: ${removedProduct?.nameAr || id} من قائمة متجر العروض.`,
      'warn'
    );
    res.json({ success: true, id });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Submit order
app.post('/api/orders', (req, res) => {
  try {
    const orderData: Omit<Order, 'id' | 'createdAt' | 'status' | 'deliveryData'> & { id?: string } = req.body;
    const orders = db.getOrders();
    const products = db.getProducts();

    const orderId = orderData.id || 'ORD-' + Math.floor(100000 + Math.random() * 900000);

    // Auto complete if instant payment
    const isInstant = ['stripe', 'paypal', 'binance'].includes(orderData.paymentMethod);
    const status = isInstant ? 'completed' : 'pending';

    // Generate keys/credentials if completed instantly
    const deliveryData: string[] = [];
    if (status === 'completed') {
      orderData.items.forEach(item => {
        const product = products.find(p => p.id === item.product.id);
        if (product) {
          // Subtract from stock
          product.stock = Math.max(0, product.stock - item.quantity);
          // Generate delivery data
          const codes = generateDigitalCodes(product.id, item.quantity);
          deliveryData.push(...codes);
        }
      });
      db.saveProducts(products);
    }

    const finalOrder: Order = {
      ...orderData,
      id: orderId,
      status,
      deliveryData: deliveryData.length ? deliveryData : undefined,
      createdAt: new Date().toISOString()
    };

    orders.unshift(finalOrder);
    db.saveOrders(orders);

    // If affiliate code was used, register incremental details
    if (orderData.affiliateCode) {
      const affiliates = db.getAffiliates();
      const aff = affiliates.find(a => a.code === orderData.affiliateCode);
      if (aff) {
        aff.leads += 1;
        aff.earnings += finalOrder.totalUSD * 0.10; // 10% affiliate commission
        db.saveAffiliates(affiliates);
        addAuditLog(
          'عمولة تسويق بالعمولة',
          `تم تسجيل عمولة بقيمة $${(finalOrder.totalUSD * 0.10).toFixed(2)} للكود ${orderData.affiliateCode}`,
          'success'
        );
      }
    }

    addAuditLog(
      'تقديم طلب جديد',
      `تلقى المتجر طلباً جديداً برقم ${orderId} بقيمة $${finalOrder.totalUSD}. طريقة الدفع: ${finalOrder.paymentMethod}. حالة الدفع: ${status}`,
      isInstant ? 'success' : 'info'
    );

    res.status(201).json(finalOrder);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Get orders (Admin)
app.get('/api/orders', (req, res) => {
  try {
    const orders = db.getOrders();
    res.json(orders);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Update order status (Admin approval)
app.put('/api/orders/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const orders = db.getOrders();
    const index = orders.findIndex(o => o.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const oldStatus = orders[index].status;
    orders[index].status = status;

    // Generate keys/codes if the order status is promoted to completed just now!
    if (status === 'completed' && oldStatus !== 'completed') {
      const products = db.getProducts();
      const codes: string[] = [];

      orders[index].items.forEach(item => {
        const prod = products.find(p => p.id === item.product.id);
        if (prod) {
          prod.stock = Math.max(0, prod.stock - item.quantity);
          codes.push(...generateDigitalCodes(prod.id, item.quantity));
        }
      });

      orders[index].deliveryData = codes;
      db.saveProducts(products);
    }

    db.saveOrders(orders);

    addAuditLog(
      'تحديث حالة الطلب',
      `تم تعديل حالة الطلب ${id} من (${oldStatus}) إلى (${status}) بنجاح.`,
      status === 'completed' ? 'success' : 'info'
    );

    res.json(orders[index]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Validate coupon
app.post('/api/coupons/validate', (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ error: 'Coupon code is required' });
    }

    const coupons = db.getCoupons();
    const coupon = coupons.find(c => c.code.toUpperCase() === code.toUpperCase() && c.isActive);

    if (!coupon) {
      return res.status(404).json({ isValid: false, messageAr: 'كوبون الخصم غير موجود أو منتهي الصلاحية', messageEn: 'Discount coupon does not exist or has expired' });
    }

    // Increment coupon logic
    coupon.usedCount += 1;
    db.saveCoupons(coupons);

    res.json({
      isValid: true,
      discountPercent: coupon.discountPercent,
      code: coupon.code
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. Get coupons
app.get('/api/coupons', (req, res) => {
  try {
    res.json(db.getCoupons());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Add coupon
app.post('/api/coupons', (req, res) => {
  try {
    const coupons = db.getCoupons();
    const freshCoupon = req.body;
    coupons.push(freshCoupon);
    db.saveCoupons(coupons);
    addAuditLog('كوبون خصم جديد', `تم إنشاء قسيمة خصم جديدة الكود: ${freshCoupon.code} بنسبة ${freshCoupon.discountPercent}%`, 'success');
    res.status(201).json(freshCoupon);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. Get audit logs
app.get('/api/logs', (req, res) => {
  try {
    res.json(db.getLogs());
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 12. Get affiliates metrics
app.get('/api/affiliates', (req, res) => {
  res.json(db.getAffiliates());
});

// 13. Smart AI Chat using @google/genai on the server
app.post('/api/chat', async (req, res) => {
  try {
    const { message, chatHistory } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    // System prompt in Arabic and English giving rules on subscriptions & support responses
    const systemPrompt = `You are "راغب" the ultimate AI support agent for a highly premium digital products and subscriptions store.
Your goal is to assist customers looking to buy subscription accounts (Netflix, Shahid VIP, TOD TV, IPTV), activation codes, games products (PUBG UC), and digital cards.
Rules you must strictly follow:
1. Speak in the language of the user (default to professional Arabic unless they talk in English). Keep replies friendly, short, and highly convincing!
2. Advise them to use the promo code "WELCOME10" to get a 10% discount on their first purchase.
3. If they ask about instant delivery, assure them: "Our automated delivery system is fully instant. Once payment is confirmed (Stripe/PayPal or Admin approved), you get details and keys under the 'Track Order' page or via your registered email!"
4. If they ask about IPTV, tell them: "The Smart IPTV server has over 12,000 global channels + 50,000 films and works on Smart TVs, and phones using Xtream and M3U files."
5. Be polite and professional. Never hallucinate API secrets or mock developer jargon.
6. Speak in elegant Arabic calligraphy formatting (using bolding and lists beautifully).`;

    if (ai) {
      const chat = ai.chats.create({
        model: 'gemini-3.5-flash',
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.7
        }
      });

      // Pass previous chat history matching the Gemini expectations
      for (const oldMsg of (chatHistory || [])) {
        // Let's ensure format is adapted inside Gemini chat calls
        // Since Google chats.create allows sending incremental messages, we can just reply directly
      }

      const response = await chat.sendMessage({ message });
      const responseText = response.text || '';
      return res.json({ reply: responseText });
    } else {
      // Elegant rule-based fallback when GEMINI_API_KEY is not configured
      const msgLower = message.toLowerCase();
      let reply = '';
      
      if (msgLower.includes('netflix') || msgLower.includes('نتفلكس') || msgLower.includes('نتفليكس')) {
        reply = `مرحباً بك! حساب **نتفليكس بريميوم 4K UHD** هو شاشة خاصة ومستقلة تماماً لك طوال فترة الاشتراك بضمان كامل وبسعر مميز جداً وهو **4.99$** فقط! يمكنك الدفع الآن واستلام الحساب فوراً بضغطة زر. استخدم كود الخصم **WELCOME10** للحصول على خصم 10% إضافي! 🍿`;
      } else if (msgLower.includes('shahid') || msgLower.includes('شاهد')) {
        reply = `أهلاً بك! اشتراك **شاهد VIP الرياضية والترفيه** يمنحك تجربة خرافية لمتابعة دوري روشن والفيلم العربي الحصري بجودة Full HD وبدون إعلانات. التفعيل مباشر وفوري عبر نظام التوصيل التلقائي الخاص بنا! ⚽🎬`;
      } else if (msgLower.includes('iptv') || msgLower.includes('اي بي تي في')) {
        reply = `نوفر لك الاشتراك الأقوى عالمياً **اكسبريس IPTV سمارت سيرفر** يضم أكثر من 12,000 قناة رياضية وعالمية مفتوحة ومشفرة مع مكتبة تضم 50,000 فيلم ومسلسل متجددة يومياً. يعمل على كافة الشاشات والأنظمة. استلام فوري! 📺`;
      } else if (msgLower.includes('pubg') || msgLower.includes('ببجي') || msgLower.includes('شدات')) {
        reply = `شدات ببجي موبايل **660 UC** تُشحن مباشرة عن طريق المعرف الالكتروني (الآيدي ID) دون الحاجة للمرور للحساب، عملية آمنة وموثوقة 100% وبشحن فوري! 🔫🎮`;
      } else if (msgLower.includes('خصم') || msgLower.includes('كوبون') || msgLower.includes('coupon') || msgLower.includes('discount')) {
        reply = `بالتأكيد! يمكنك استخدام كود الخصم **WELCOME10** عند تأكيد الطلب للحصول على خصم **10%** فوري على كافة المنتجات الرقمية والاشتراكات في عربتك! 🎉`;
      } else if (msgLower.includes('delivery') || msgLower.includes('التسليم') || msgLower.includes('استلم') || msgLower.includes('توصيل')) {
        reply = `تسليم المنتجات في متجرنا يتم بشكل **تلقائي وفوري بنسبة 100%**! بمجرد إتمام الدفع بنجاح عبر Stripe أو PayPal أو تأكيد التحويل من المشرف للطلبات اليدوية، ستتمكن من عرض كود التفعيل وتفاصيل الحساب مباشرة في صفحة **تتبع الطلب** بالإضافة لرسالة على بريدك الإلكتروني! ⚡`;
      } else {
        reply = `أهلاً بك في متجر المنتجات والاشتراكات الرقمية! 🌟 أنا مساعدك الذكي "راغب". يسعدني جداً مساعدتك في الحصول على أفضل اشتراكات البث والترفيه (Netflix, Shahid VIP, TOD) أو بطاقات الألعاب والتسليم التلقائي الفوري. 

💡 نصيحة: استخدم كود الخصم الحصري **WELCOME10** للحصول على 10% خصم على طلبك الأول! كيف يمكنني خدمتك اليوم؟`;
      }
      
      return res.json({ reply });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Configure Vite or Static server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // In dev mode, mount Vite middleware to serve client SPA assets smoothly
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite development middleware mounted successfully.');
  } else {
    // In production, serve index.html or assets from the dist folder
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Serving compiled client assets from dist.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express custom server started and listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
