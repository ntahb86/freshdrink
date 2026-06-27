// =============================================
// FRESHDRINK — data.js (ban da ket noi API backend)
// =============================================
// Khac voi ban goc (du lieu hardcode), file nay TAI DU LIEU TU SERVER
// qua API, dam bao khi Admin doi gia / them san pham / khuyen mai, khach
// hang luon thay du lieu moi nhat ma KHONG can sua code frontend.
//
// De giu tuong thich voi cac trang HTML cu (dang doc PRODUCTS, CATEGORIES,
// goi getProduct()... ngay sau khi load trang), file nay:
//   1. Goi API ngay khi script duoc nap
//   2. Tra ve 1 Promise (freshdrinkDataPromise) bao hieu du lieu da san sang
//   3. Cac trang dung onFreshdrinkReady(callback) de doi du lieu xong roi moi render

let PRODUCTS = [];
let CATEGORIES = [{ id: 'all', name: 'Tất cả' }];
let SHOP_SETTINGS = { freeShipThreshold: 200000, shippingFee: 15000 };

const API_BASE = ''; // cung domain voi frontend, de trong la duoc

async function loadShopData() {
  try {
    const [productsRes, categoriesRes, settingsRes] = await Promise.all([
      fetch(`${API_BASE}/api/products`),
      fetch(`${API_BASE}/api/categories`),
      fetch(`${API_BASE}/api/settings`),
    ]);

    if (!productsRes.ok || !categoriesRes.ok) {
      throw new Error('Khong the tai du lieu tu server');
    }

    PRODUCTS = await productsRes.json();
    const cats = await categoriesRes.json();
    CATEGORIES = [{ id: 'all', name: 'Tất cả' }, ...cats];
    SHOP_SETTINGS = await settingsRes.json();
  } catch (err) {
    console.error('Loi tai du lieu san pham:', err);
    PRODUCTS = [];
  }
}

// Bat dau tai ngay khi script duoc nap (truoc DOMContentLoaded)
const freshdrinkDataPromise = loadShopData();

// -------- Helpers (giu nguyen ten ham nhu ban goc de tuong thich) --------
function vnd(n) {
  return new Intl.NumberFormat('vi-VN').format(n) + '₫';
}

function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

function getProductsByCategory(catId) {
  if (!catId || catId === 'all') return PRODUCTS;
  return PRODUCTS.filter((p) => p.category === catId);
}

function getRelatedProducts(productId, limit = 4) {
  const current = getProduct(productId);
  if (!current) return [];
  return PRODUCTS
    .filter((p) => p.id !== productId && p.category === current.category)
    .slice(0, limit);
}

// Cho cac trang dung: doi du lieu san sang roi moi chay callback.
// Vi du dung trong cac trang: onFreshdrinkReady(() => { ...render... });
function onFreshdrinkReady(callback) {
  freshdrinkDataPromise.then(callback);
}
