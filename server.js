// =============================================
// server.js — Server chinh cho FreshDrink Backend
// =============================================

require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const bcrypt = require('bcryptjs');

const { getDb, genId } = require('./db');
const { appendOrderToCsv, rebuildCustomersCsv, ORDERS_CSV, CUSTOMERS_CSV } = require('./csvExport');

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'freshdrink-secret-doi-gia-tri-nay-khi-deploy';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }, // 8 gio
}));

// -------- BAO VE TRANG ADMIN (PHAI DAT TRUOC static middleware) --------
// Day la diem mau chot ve bao mat: middleware nay chan TOAN BO request
// toi /admin/* TRUOC KHI express.static co co hoi tra ve file truc tiep.
// Neu dao thu tu (dat static truoc), static se tu phuc vu index.html ma
// khong kiem tra dang nhap — day la lo hong nghiem trong neu xay ra.
app.use('/admin', (req, res, next) => {
  const publicFiles = ['/login.html', '/admin.css', '/admin.js'];
  if (publicFiles.includes(req.path)) return next(); // cho qua, static se phuc vu file nay

  // Moi duong dan khac (/, /index.html, hoac bat ky gi khac) deu can dang nhap
  if (req.session && req.session.isAdmin) {
    return res.sendFile(path.join(__dirname, 'public/admin/index.html'));
  }
  return res.redirect('/admin/login.html');
});

// Static cho RIENG thu muc admin — chi phuc vu login.html/admin.css/admin.js
// (cac file con lai da bi chan boi middleware o tren truoc khi toi day)
app.use('/admin', express.static(path.join(__dirname, 'public/admin')));

// -------- PHUC VU FRONTEND TINH (website ban hang cong khai) --------
// Thay vi doc data.js tinh, frontend se goi API.
app.use(express.static(path.join(__dirname, 'public')));

// -------- MIDDLEWARE BAO VE ADMIN --------
function requireAdminAuth(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ error: 'Chua dang nhap admin' });
  }
  return res.redirect('/admin/login.html');
}

// =============================================
// API CONG KHAI (frontend ban hang dung)
// =============================================

// Lay danh sach san pham (chi lay san pham active=true)
app.get('/api/products', async (req, res) => {
  const db = await getDb();
  const { category } = req.query;
  let products = db.data.products.filter((p) => p.active !== false);
  if (category && category !== 'all') {
    products = products.filter((p) => p.category === category);
  }
  res.json(products);
});

// Lay 1 san pham theo id
app.get('/api/products/:id', async (req, res) => {
  const db = await getDb();
  const product = db.data.products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Khong tim thay san pham' });
  res.json(product);
});

// Lay danh muc
app.get('/api/categories', async (req, res) => {
  const db = await getDb();
  res.json(db.data.categories);
});

// Lay cau hinh shop (phi ship, nguong free ship...)
app.get('/api/settings', async (req, res) => {
  const db = await getDb();
  res.json(db.data.settings);
});

// Tao don hang moi (tu trang checkout)
app.post('/api/orders', async (req, res) => {
  const db = await getDb();
  const { name, phone, email, address, note, payment, items } = req.body;

  if (!name || !phone || !address || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Thieu thong tin bat buoc (ho ten, sdt, dia chi, san pham)' });
  }

  // Tinh lai gia tu server (khong tin tuong gia client gui len) de tranh gian lan
  const lineItems = [];
  let subtotal = 0;
  for (const it of items) {
    const product = db.data.products.find((p) => p.id === it.id);
    if (!product) continue;
    const qty = Math.max(1, parseInt(it.qty) || 1);
    const lineTotal = product.price * qty;
    subtotal += lineTotal;
    lineItems.push({ id: product.id, name: product.name, price: product.price, qty });
  }

  if (lineItems.length === 0) {
    return res.status(400).json({ error: 'Khong co san pham hop le trong don hang' });
  }

  const settings = db.data.settings;
  const shipping = subtotal >= settings.freeShipThreshold ? 0 : settings.shippingFee;
  const total = subtotal + shipping;

  const paymentLabels = {
    cod: 'Thanh toan khi nhan hang (COD)',
    bank: 'Chuyen khoan ngan hang',
    momo: 'Vi MoMo',
    zalopay: 'ZaloPay',
  };

  const order = {
    id: genId('DH'),
    name, phone, email: email || '', address, note: note || '',
    payment: payment || 'cod',
    paymentLabel: paymentLabels[payment] || payment || 'COD',
    items: lineItems,
    subtotal, shipping, total,
    status: 'Moi',
    createdAt: new Date().toISOString(),
  };

  db.data.orders.push(order);
  await db.write();

  // Ghi ra CSV ngay lap tuc, khong cho khach hang doi
  try {
    appendOrderToCsv(order);
    rebuildCustomersCsv(db.data.orders);
  } catch (e) {
    console.error('Loi ghi CSV:', e);
    // Khong chan don hang neu ghi CSV loi, du lieu van con trong db.json
  }

  res.json({ success: true, order });
});

// =============================================
// API DANG NHAP / DANG XUAT ADMIN
// =============================================

app.post('/api/admin/login', async (req, res) => {
  const db = await getDb();
  const { username, password } = req.body;
  const admin = db.data.admins.find((a) => a.username === username);
  if (!admin || !bcrypt.compareSync(password || '', admin.passwordHash)) {
    return res.status(401).json({ error: 'Sai ten dang nhap hoac mat khau' });
  }
  req.session.isAdmin = true;
  req.session.username = username;
  res.json({ success: true });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

app.get('/api/admin/me', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.json({ loggedIn: true, username: req.session.username });
  }
  res.json({ loggedIn: false });
});

app.post('/api/admin/change-password', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const { currentPassword, newPassword } = req.body;
  const admin = db.data.admins.find((a) => a.username === req.session.username);
  if (!admin || !bcrypt.compareSync(currentPassword || '', admin.passwordHash)) {
    return res.status(401).json({ error: 'Mat khau hien tai khong dung' });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Mat khau moi phai co it nhat 6 ky tu' });
  }
  admin.passwordHash = bcrypt.hashSync(newPassword, 10);
  await db.write();
  res.json({ success: true });
});

// =============================================
// API QUAN TRI (can dang nhap admin)
// =============================================

// --- San pham ---
app.get('/api/admin/products', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  res.json(db.data.products);
});

app.post('/api/admin/products', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const p = req.body;
  if (!p.name || !p.category || p.price == null) {
    return res.status(400).json({ error: 'Thieu ten, danh muc, hoac gia san pham' });
  }
  const newProduct = {
    id: genId('p'),
    name: p.name,
    category: p.category,
    price: Number(p.price),
    oldPrice: p.oldPrice ? Number(p.oldPrice) : null,
    badge: p.badge || null,
    description: p.description || '',
    ingredients: p.ingredients || '',
    volume: p.volume || '',
    color1: p.color1 || '#a7c957',
    color2: p.color2 || '#386641',
    icon: p.icon || '🥤',
    rating: p.rating ? Number(p.rating) : 5,
    stock: p.stock != null ? Number(p.stock) : 0,
    active: p.active !== false,
  };
  db.data.products.push(newProduct);
  await db.write();
  res.json(newProduct);
});

app.put('/api/admin/products/:id', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const product = db.data.products.find((x) => x.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Khong tim thay san pham' });

  const p = req.body;
  Object.assign(product, {
    name: p.name ?? product.name,
    category: p.category ?? product.category,
    price: p.price != null ? Number(p.price) : product.price,
    oldPrice: p.oldPrice !== undefined ? (p.oldPrice ? Number(p.oldPrice) : null) : product.oldPrice,
    badge: p.badge !== undefined ? p.badge : product.badge,
    description: p.description ?? product.description,
    ingredients: p.ingredients ?? product.ingredients,
    volume: p.volume ?? product.volume,
    color1: p.color1 ?? product.color1,
    color2: p.color2 ?? product.color2,
    icon: p.icon ?? product.icon,
    rating: p.rating != null ? Number(p.rating) : product.rating,
    stock: p.stock != null ? Number(p.stock) : product.stock,
    active: p.active !== undefined ? !!p.active : product.active,
  });

  await db.write();
  res.json(product);
});

app.delete('/api/admin/products/:id', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const idx = db.data.products.findIndex((x) => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Khong tim thay san pham' });
  db.data.products.splice(idx, 1);
  await db.write();
  res.json({ success: true });
});

// --- Danh muc ---
app.get('/api/admin/categories', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  res.json(db.data.categories);
});

app.post('/api/admin/categories', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const { id, name } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'Thieu id hoac ten danh muc' });
  if (db.data.categories.find((c) => c.id === id)) {
    return res.status(400).json({ error: 'Ma danh muc da ton tai' });
  }
  db.data.categories.push({ id, name });
  await db.write();
  res.json({ success: true });
});

app.delete('/api/admin/categories/:id', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const idx = db.data.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Khong tim thay danh muc' });
  db.data.categories.splice(idx, 1);
  await db.write();
  res.json({ success: true });
});

// --- Cau hinh shop ---
app.put('/api/admin/settings', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  Object.assign(db.data.settings, req.body);
  await db.write();
  res.json(db.data.settings);
});

// --- Don hang ---
app.get('/api/admin/orders', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const orders = [...db.data.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders);
});

app.put('/api/admin/orders/:id/status', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const order = db.data.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Khong tim thay don hang' });
  order.status = req.body.status || order.status;
  await db.write();
  res.json(order);
});

// --- Tai file CSV ---
app.get('/api/admin/export/orders.csv', requireAdminAuth, (req, res) => {
  res.download(ORDERS_CSV, 'don_hang.csv', (err) => {
    if (err) res.status(404).json({ error: 'Chua co don hang nao duoc ghi ra CSV' });
  });
});

app.get('/api/admin/export/customers.csv', requireAdminAuth, (req, res) => {
  res.download(CUSTOMERS_CSV, 'khach_hang.csv', (err) => {
    if (err) res.status(404).json({ error: 'Chua co khach hang nao duoc ghi ra CSV' });
  });
});

// --- Thong ke nhanh cho dashboard ---
app.get('/api/admin/stats', requireAdminAuth, async (req, res) => {
  const db = await getDb();
  const orders = db.data.orders;
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = orders.filter((o) => o.createdAt.slice(0, 10) === today);

  res.json({
    totalOrders: orders.length,
    todayOrders: todayOrders.length,
    totalRevenue: orders.reduce((s, o) => s + o.total, 0),
    todayRevenue: todayOrders.reduce((s, o) => s + o.total, 0),
    totalProducts: db.data.products.length,
    lowStockProducts: db.data.products.filter((p) => p.stock <= 10).length,
  });
});

// -------- KHOI DONG SERVER --------
app.listen(PORT, () => {
  console.log(`FreshDrink server dang chay tai http://localhost:${PORT}`);
  console.log(`Trang admin: http://localhost:${PORT}/admin`);
});
