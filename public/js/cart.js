// =============================================
// CART PAGE — render giỏ hàng
// =============================================

function renderCartPage() {
  const root = document.querySelector('[data-cart-root]');
  if (!root) return;

  const cart = getCart();

  if (cart.length === 0) {
    root.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <h2>Giỏ hàng trống</h2>
        <p>Bạn chưa thêm sản phẩm nào. Hãy khám phá menu bên dưới nhé!</p>
        <a href="products.html" class="btn btn-primary btn-lg" style="margin-top: 16px">
          Khám phá sản phẩm
        </a>
      </div>
    `;
    return;
  }

  // Render danh sách
  const itemsHTML = cart.map(item => {
    const p = getProduct(item.id);
    if (!p) return '';
    return `
      <div class="cart-item" data-id="${p.id}">
        <div class="cart-item-img">${productSVG(p, 90)}</div>
        <div class="cart-item-info">
          <h4>${p.name}</h4>
          <span>${getCategoryName(p.category)} · ${p.volume}</span>
          <div class="cart-item-price">${vnd(p.price)}</div>
        </div>
        <div class="cart-item-actions">
          <div class="qty-selector">
            <button class="qty-btn" data-cart-action="dec">−</button>
            <input class="qty-input" type="number" value="${item.qty}" min="1" max="${p.stock}" data-cart-qty>
            <button class="qty-btn" data-cart-action="inc">+</button>
          </div>
          <button class="cart-remove" data-cart-action="remove">🗑 Xoá</button>
        </div>
      </div>
    `;
  }).join('');

  // Tính tổng
  const subtotal = cartTotal();
  const freeShipThreshold = SHOP_SETTINGS.freeShipThreshold ?? 200000;
  const shippingFee = SHOP_SETTINGS.shippingFee ?? 15000;
  const shipping = subtotal >= freeShipThreshold ? 0 : shippingFee;
  const total = subtotal + shipping;

  root.innerHTML = `
    <div class="cart-layout">
      <div class="cart-list" data-cart-list>${itemsHTML}</div>

      <aside class="cart-summary">
        <h3>📋 Tóm tắt đơn hàng</h3>
        <div class="summary-row">
          <span>Tạm tính (${cartCount()} sản phẩm)</span>
          <span>${vnd(subtotal)}</span>
        </div>
        <div class="summary-row">
          <span>Phí vận chuyển</span>
          <span>${shipping === 0 ? '<strong style="color:var(--color-primary)">Miễn phí</strong>' : vnd(shipping)}</span>
        </div>
        ${shipping > 0 ? `
          <div style="background:var(--color-bg-soft); padding:10px 12px; border-radius:8px; font-size:13px; color:var(--color-muted); margin: 12px 0">
            🎁 Mua thêm <strong style="color:var(--color-accent)">${vnd(freeShipThreshold - subtotal)}</strong> để được <strong style="color:var(--color-primary)">FREE SHIP</strong>
          </div>
        ` : ''}
        <div class="summary-row total">
          <span>Tổng cộng</span>
          <span>${vnd(total)}</span>
        </div>
        <a href="checkout.html" class="btn btn-primary btn-block btn-lg" style="margin-top: 16px">
          Tiến hành thanh toán →
        </a>
        <a href="products.html" style="display:block; text-align:center; margin-top:14px; color:var(--color-muted); font-size:14px">
          ← Tiếp tục mua sắm
        </a>
      </aside>
    </div>
  `;

  // Event handlers
  const list = root.querySelector('[data-cart-list]');

  list.addEventListener('click', (e) => {
    const item = e.target.closest('.cart-item');
    if (!item) return;
    const id = item.getAttribute('data-id');
    const action = e.target.closest('[data-cart-action]')?.getAttribute('data-cart-action');
    const input = item.querySelector('[data-cart-qty]');

    if (action === 'inc') {
      updateCartQty(id, parseInt(input.value) + 1);
      renderCartPage();
    } else if (action === 'dec') {
      updateCartQty(id, parseInt(input.value) - 1);
      renderCartPage();
    } else if (action === 'remove') {
      removeFromCart(id);
      renderCartPage();
      showToast('Đã xoá sản phẩm khỏi giỏ hàng');
    }
  });

  list.addEventListener('change', (e) => {
    if (!e.target.matches('[data-cart-qty]')) return;
    const item = e.target.closest('.cart-item');
    const id = item.getAttribute('data-id');
    const val = parseInt(e.target.value) || 1;
    updateCartQty(id, val);
    renderCartPage();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (typeof onFreshdrinkReady === 'function') {
    onFreshdrinkReady(renderCartPage);
  } else {
    renderCartPage();
  }
});