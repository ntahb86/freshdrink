// =============================================
// FRESHDRINK — Logic chung (header, footer, cart badge, render sản phẩm)
// =============================================

// -------- GIỎ HÀNG (lưu localStorage) --------
const CART_KEY = 'freshdrink_cart';

function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartBadge();
}

function addToCart(productId, qty = 1) {
  const product = getProduct(productId);
  if (!product) return;

  const cart = getCart();
  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ id: productId, qty });
  }
  saveCart(cart);

  // Thông báo nhỏ
  showToast(`Đã thêm "${product.name}" vào giỏ hàng!`);
}

function removeFromCart(productId) {
  const cart = getCart().filter(item => item.id !== productId);
  saveCart(cart);
}

function updateCartQty(productId, qty) {
  const cart = getCart();
  const item = cart.find(i => i.id === productId);
  if (!item) return;
  if (qty <= 0) {
    removeFromCart(productId);
  } else {
    item.qty = qty;
    saveCart(cart);
  }
}

function cartTotal() {
  return getCart().reduce((sum, item) => {
    const p = getProduct(item.id);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}

function cartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

function updateCartBadge() {
  const badge = document.querySelector('[data-cart-badge]');
  if (!badge) return;
  const count = cartCount();
  badge.textContent = count;
  badge.style.display = count > 0 ? 'flex' : 'none';
}

// -------- RENDER SẢN PHẨM DẠNG SVG --------
function productSVG(product, size = 220) {
  // Vẽ ly/cốc nước đơn giản với gradient màu sản phẩm
  return `
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" style="max-width:${size}px">
      <defs>
        <linearGradient id="grad-${product.id}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"  stop-color="${product.color1}"/>
          <stop offset="100%" stop-color="${product.color2}"/>
        </linearGradient>
        <linearGradient id="shine-${product.id}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%"  stop-color="rgba(255,255,255,0.5)"/>
          <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
        </linearGradient>
      </defs>

      <!-- Vòng tròn nền -->
      <circle cx="100" cy="100" r="92" fill="#f8f9fa"/>
      <circle cx="100" cy="100" r="80" fill="url(#grad-${product.id})" opacity="0.15"/>

      <!-- Ly nước -->
      <path d="M 60 60 L 70 175 Q 70 180 75 180 L 125 180 Q 130 180 130 175 L 140 60 Z"
            fill="url(#grad-${product.id})" stroke="${product.color2}" stroke-width="2"/>

      <!-- Nắp ly -->
      <ellipse cx="100" cy="60" rx="42" ry="8" fill="${product.color2}" opacity="0.9"/>
      <ellipse cx="100" cy="58" rx="42" ry="6" fill="${product.color1}"/>

      <!-- Highlight -->
      <path d="M 75 75 Q 72 120 78 160" stroke="url(#shine-${product.id})" stroke-width="6" fill="none" stroke-linecap="round"/>

      <!-- Ống hút -->
      <rect x="125" y="30" width="6" height="60" rx="3" fill="${product.color2}" transform="rotate(15 128 60)"/>
      <ellipse cx="132" cy="28" rx="6" ry="3" fill="${product.color1}" transform="rotate(15 132 28)"/>

      <!-- Icon sản phẩm -->
      <text x="100" y="135" text-anchor="middle" font-size="42" dominant-baseline="middle">${product.icon}</text>
    </svg>
  `;
}

function productCard(product) {
  const oldPriceHTML = product.oldPrice
    ? `<span class="old-price">${vnd(product.oldPrice)}</span>`
    : '';
  const badgeHTML = product.badge
    ? `<span class="badge badge-${product.badge.toLowerCase()}">${product.badge}</span>`
    : '';

  return `
    <article class="product-card" data-id="${product.id}">
      <a href="product.html?id=${product.id}" class="product-image">
        ${productSVG(product, 220)}
        ${badgeHTML}
      </a>
      <div class="product-body">
        <span class="product-category">${getCategoryName(product.category)}</span>
        <h3 class="product-name">
          <a href="product.html?id=${product.id}">${product.name}</a>
        </h3>
        <div class="product-rating">
          ${renderStars(product.rating)}
          <span>(${product.rating})</span>
        </div>
        <div class="product-bottom">
          <div class="product-price">
            <span class="current-price">${vnd(product.price)}</span>
            ${oldPriceHTML}
          </div>
          <button class="btn-add-cart" data-add-to-cart="${product.id}" aria-label="Thêm vào giỏ">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  let html = '';
  for (let i = 0; i < full; i++) html += '★';
  if (half) html += '☆';
  while (html.length < 5) html += '✩';
  return `<span class="stars">${html}</span>`;
}

function getCategoryName(catId) {
  const c = CATEGORIES.find(c => c.id === catId);
  return c ? c.name : catId;
}

// -------- HEADER & FOOTER --------
function renderHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;

  header.innerHTML = `
    <div class="container nav-inner">
      <a href="index.html" class="brand">
        <span class="brand-logo">🥤</span>
        <span class="brand-text">Fresh<strong>Drink</strong></span>
      </a>

      <button class="nav-toggle" aria-label="Mở menu" data-nav-toggle>
        <span></span><span></span><span></span>
      </button>

      <nav class="nav-menu" data-nav-menu>
        <a href="index.html" class="nav-link">Trang chủ</a>
        <a href="products.html" class="nav-link">Sản phẩm</a>
        <a href="products.html?cat=tea" class="nav-link">Trà</a>
        <a href="products.html?cat=juice" class="nav-link">Nước ép</a>
        <a href="products.html?cat=soda" class="nav-link">Soda</a>
        <a href="products.html?cat=smoothie" class="nav-link">Sinh tố</a>
      </nav>

      <div class="nav-actions">
        <a href="cart.html" class="cart-btn" aria-label="Giỏ hàng">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="9"  cy="21" r="1.5"/>
            <circle cx="18" cy="21" r="1.5"/>
            <path d="M3 3h2l2.5 12.5h12L22 7H6"/>
          </svg>
          <span class="cart-badge" data-cart-badge>0</span>
        </a>
      </div>
    </div>
  `;

  // Đánh dấu link hiện tại
  const path = location.pathname.split('/').pop() || 'index.html';
  header.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('href') === path) link.classList.add('active');
  });

  // Mobile menu toggle
  const toggle = header.querySelector('[data-nav-toggle]');
  const menu = header.querySelector('[data-nav-menu]');
  toggle?.addEventListener('click', () => menu.classList.toggle('open'));

  updateCartBadge();
}

function renderFooter() {
  const footer = document.querySelector('[data-footer]');
  if (!footer) return;

  footer.innerHTML = `
    <div class="container footer-grid">
      <div class="footer-col">
        <a href="index.html" class="brand brand-light">
          <span class="brand-logo">🥤</span>
          <span class="brand-text">Fresh<strong>Drink</strong></span>
        </a>
        <p>Tươi mát mỗi ngày — chúng tôi mang đến những ly nước giải khát sạch, ngon và tốt cho sức khoẻ.</p>
      </div>

      <div class="footer-col">
        <h4>Sản phẩm</h4>
        <a href="products.html?cat=tea">Trà</a>
        <a href="products.html?cat=juice">Nước ép</a>
        <a href="products.html?cat=soda">Soda</a>
        <a href="products.html?cat=smoothie">Sinh tố</a>
      </div>

      <div class="footer-col">
        <h4>Hỗ trợ</h4>
        <a href="#">Câu hỏi thường gặp</a>
        <a href="#">Chính sách đổi trả</a>
        <a href="#">Hướng dẫn đặt hàng</a>
        <a href="#">Liên hệ</a>
      </div>

      <div class="footer-col">
        <h4>Liên hệ</h4>
        <p>📍 123 Nguyễn Huệ, Q.1, TP.HCM</p>
        <p>📞 0909 123 456</p>
        <p>✉️ hello@freshdrink.vn</p>
      </div>
    </div>

    <div class="footer-bottom">
      <div class="container">
        © ${new Date().getFullYear()} FreshDrink. Demo web bán nước giải khát.
      </div>
    </div>
  `;
}

// -------- TOAST --------
function showToast(message) {
  let toast = document.querySelector('[data-toast]');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('data-toast', '');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2400);
}

// -------- KHỞI TẠO --------
document.addEventListener('DOMContentLoaded', () => {
  renderHeader();
  renderFooter();

  // Cap nhat lai cart badge sau khi du lieu san pham tu API da tai xong
  // (truong hop trang vua mo, gio hang co san pham nhung PRODUCTS chua co)
  if (typeof onFreshdrinkReady === 'function') {
    onFreshdrinkReady(updateCartBadge);
  }

  // Delegated event cho nút "Thêm vào giỏ"
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    e.preventDefault();
    const id = btn.getAttribute('data-add-to-cart');
    addToCart(id, 1);
  });
});