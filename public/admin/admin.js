// =============================================
// admin.js — Logic trang quan tri FreshDrink
// =============================================

let CATEGORIES_CACHE = [];

function vnd(n) {
  return new Intl.NumberFormat('vi-VN').format(n) + '₫';
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('admin-toast');
  toast.textContent = msg;
  toast.style.background = isError ? '#c1121f' : '#1f2430';
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2600);
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 401) {
    location.href = '/admin/login.html';
    throw new Error('Chua dang nhap');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Co loi xay ra');
  return data;
}

// -------- TAB NAVIGATION --------
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');

    if (btn.dataset.tab === 'dashboard') loadDashboard();
    if (btn.dataset.tab === 'products') loadProducts();
    if (btn.dataset.tab === 'categories') loadCategories();
    if (btn.dataset.tab === 'orders') loadOrders();
    if (btn.dataset.tab === 'settings') loadSettings();
  });
});

// -------- LOGOUT --------
document.getElementById('logout-btn').addEventListener('click', async () => {
  await apiFetch('/api/admin/logout', { method: 'POST' });
  location.href = '/admin/login.html';
});

// =============================================
// DASHBOARD
// =============================================
async function loadDashboard() {
  try {
    const stats = await apiFetch('/api/admin/stats');
    document.getElementById('stat-today-orders').textContent = stats.todayOrders;
    document.getElementById('stat-today-revenue').textContent = vnd(stats.todayRevenue);
    document.getElementById('stat-total-orders').textContent = stats.totalOrders;
    document.getElementById('stat-total-revenue').textContent = vnd(stats.totalRevenue);
    document.getElementById('stat-products').textContent = stats.totalProducts;
    document.getElementById('stat-low-stock').textContent = stats.lowStockProducts;

    const orders = await apiFetch('/api/admin/orders');
    const recent = orders.slice(0, 5);
    const list = document.getElementById('recent-orders-list');
    if (recent.length === 0) {
      list.innerHTML = '<p style="color:#888; font-size:14px">Chưa có đơn hàng nào.</p>';
    } else {
      list.innerHTML = `
        <table class="data-table">
          <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Tổng tiền</th><th>Thời gian</th></tr></thead>
          <tbody>
            ${recent.map((o) => `
              <tr>
                <td>${o.id}</td>
                <td>${o.name}</td>
                <td>${vnd(o.total)}</td>
                <td>${new Date(o.createdAt).toLocaleString('vi-VN')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
  } catch (e) {
    showToast(e.message, true);
  }
}

// =============================================
// SAN PHAM
// =============================================
async function loadProducts() {
  try {
    const [products, categories] = await Promise.all([
      apiFetch('/api/admin/products'),
      apiFetch('/api/admin/categories'),
    ]);
    CATEGORIES_CACHE = categories;

    const tbody = document.getElementById('products-tbody');
    tbody.innerHTML = products.map((p) => {
      const cat = categories.find((c) => c.id === p.category);
      return `
        <tr data-id="${p.id}">
          <td class="product-thumb">${p.icon || '🥤'}</td>
          <td>${p.name}</td>
          <td>${cat ? cat.name : p.category}</td>
          <td>${vnd(p.price)}</td>
          <td class="old-price-cell">${p.oldPrice ? vnd(p.oldPrice) : '—'}</td>
          <td>${p.badge ? `<span class="badge-pill">${p.badge}</span>` : '—'}</td>
          <td>${p.stock}</td>
          <td>${p.active !== false ? '✅' : '🚫'}</td>
          <td>
            <button class="btn-icon edit-product" title="Sửa">✏️</button>
            <button class="btn-icon danger delete-product" title="Xoá">🗑️</button>
          </td>
        </tr>
      `;
    }).join('') || '<tr><td colspan="9" style="text-align:center; color:#888; padding:30px">Chưa có sản phẩm nào.</td></tr>';

    tbody.querySelectorAll('.edit-product').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = e.target.closest('tr').dataset.id;
        const product = products.find((p) => p.id === id);
        openProductModal(product);
      });
    });
    tbody.querySelectorAll('.delete-product').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.closest('tr').dataset.id;
        const product = products.find((p) => p.id === id);
        if (!confirm(`Xoá sản phẩm "${product.name}"? Hành động này không thể hoàn tác.`)) return;
        try {
          await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
          showToast('Đã xoá sản phẩm');
          loadProducts();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  } catch (e) {
    showToast(e.message, true);
  }
}

function populateCategorySelect() {
  const select = document.getElementById('p-category');
  select.innerHTML = CATEGORIES_CACHE.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
}

function openProductModal(product) {
  populateCategorySelect();
  document.getElementById('product-modal-title').textContent = product ? 'Sửa sản phẩm' : 'Thêm sản phẩm';
  document.getElementById('p-id').value = product ? product.id : '';
  document.getElementById('p-name').value = product ? product.name : '';
  document.getElementById('p-category').value = product ? product.category : (CATEGORIES_CACHE[0]?.id || '');
  document.getElementById('p-price').value = product ? product.price : '';
  document.getElementById('p-oldprice').value = product && product.oldPrice ? product.oldPrice : '';
  document.getElementById('p-badge').value = product && product.badge ? product.badge : '';
  document.getElementById('p-stock').value = product ? product.stock : 0;
  document.getElementById('p-volume').value = product ? product.volume : '';
  document.getElementById('p-icon').value = product ? product.icon : '🥤';
  document.getElementById('p-color1').value = product ? product.color1 : '#ffb347';
  document.getElementById('p-color2').value = product ? product.color2 : '#ff6b35';
  document.getElementById('p-rating').value = product ? product.rating : 4.8;
  document.getElementById('p-active').checked = product ? product.active !== false : true;
  document.getElementById('p-description').value = product ? product.description : '';
  document.getElementById('p-ingredients').value = product ? product.ingredients : '';

  document.getElementById('product-modal').classList.add('open');
}

function closeProductModal() {
  document.getElementById('product-modal').classList.remove('open');
}

document.getElementById('btn-add-product').addEventListener('click', () => openProductModal(null));
document.getElementById('product-modal-close').addEventListener('click', closeProductModal);
document.getElementById('product-modal-cancel').addEventListener('click', closeProductModal);
document.getElementById('product-modal').addEventListener('click', (e) => {
  if (e.target.id === 'product-modal') closeProductModal();
});

document.getElementById('product-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('p-id').value;
  const payload = {
    name: document.getElementById('p-name').value,
    category: document.getElementById('p-category').value,
    price: Number(document.getElementById('p-price').value),
    oldPrice: document.getElementById('p-oldprice').value ? Number(document.getElementById('p-oldprice').value) : null,
    badge: document.getElementById('p-badge').value || null,
    stock: Number(document.getElementById('p-stock').value),
    volume: document.getElementById('p-volume').value,
    icon: document.getElementById('p-icon').value,
    color1: document.getElementById('p-color1').value,
    color2: document.getElementById('p-color2').value,
    rating: Number(document.getElementById('p-rating').value),
    active: document.getElementById('p-active').checked,
    description: document.getElementById('p-description').value,
    ingredients: document.getElementById('p-ingredients').value,
  };

  try {
    if (id) {
      await apiFetch(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Đã lưu thay đổi sản phẩm');
    } else {
      await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Đã thêm sản phẩm mới');
    }
    closeProductModal();
    loadProducts();
  } catch (err) {
    showToast(err.message, true);
  }
});

// =============================================
// DANH MUC
// =============================================
async function loadCategories() {
  try {
    const categories = await apiFetch('/api/admin/categories');
    CATEGORIES_CACHE = categories;
    const tbody = document.getElementById('categories-tbody');
    tbody.innerHTML = categories.map((c) => `
      <tr data-id="${c.id}">
        <td>${c.id}</td>
        <td>${c.name}</td>
        <td><button class="btn-icon danger delete-cat">🗑️</button></td>
      </tr>
    `).join('') || '<tr><td colspan="3" style="text-align:center; color:#888; padding:20px">Chưa có danh mục nào.</td></tr>';

    tbody.querySelectorAll('.delete-cat').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.closest('tr').dataset.id;
        if (!confirm('Xoá danh mục này? Sản phẩm thuộc danh mục sẽ không bị xoá, nhưng sẽ không còn nhóm rõ ràng.')) return;
        try {
          await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
          showToast('Đã xoá danh mục');
          loadCategories();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  } catch (e) {
    showToast(e.message, true);
  }
}

document.getElementById('add-category-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('cat-id').value.trim();
  const name = document.getElementById('cat-name').value.trim();
  try {
    await apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify({ id, name }) });
    showToast('Đã thêm danh mục');
    document.getElementById('add-category-form').reset();
    loadCategories();
  } catch (err) {
    showToast(err.message, true);
  }
});

// =============================================
// DON HANG
// =============================================
const STATUS_OPTIONS = ['Moi', 'Dang xu ly', 'Dang giao', 'Hoan thanh', 'Da huy'];
const STATUS_LABELS = {
  'Moi': 'Mới', 'Dang xu ly': 'Đang xử lý', 'Dang giao': 'Đang giao',
  'Hoan thanh': 'Hoàn thành', 'Da huy': 'Đã huỷ',
};

async function loadOrders() {
  try {
    const orders = await apiFetch('/api/admin/orders');
    const tbody = document.getElementById('orders-tbody');
    tbody.innerHTML = orders.map((o) => `
      <tr data-id="${o.id}">
        <td>${o.id}</td>
        <td>${new Date(o.createdAt).toLocaleString('vi-VN')}</td>
        <td>${o.name}</td>
        <td>${o.phone}</td>
        <td>${vnd(o.total)}</td>
        <td>${o.paymentLabel || o.payment}</td>
        <td>
          <select class="status-select" style="padding:6px 8px; border-radius:6px; font-size:13px">
            ${STATUS_OPTIONS.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${STATUS_LABELS[s]}</option>`).join('')}
          </select>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="7" style="text-align:center; color:#888; padding:30px">Chưa có đơn hàng nào.</td></tr>';

    tbody.querySelectorAll('.status-select').forEach((select) => {
      select.addEventListener('change', async (e) => {
        const id = e.target.closest('tr').dataset.id;
        try {
          await apiFetch(`/api/admin/orders/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: e.target.value }),
          });
          showToast('Đã cập nhật trạng thái đơn hàng');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  } catch (e) {
    showToast(e.message, true);
  }
}

// =============================================
// CAU HINH
// =============================================
async function loadSettings() {
  try {
    const settings = await apiFetch('/api/settings');
    document.getElementById('set-shop-name').value = settings.shopName || '';
    document.getElementById('set-free-ship').value = settings.freeShipThreshold || 0;
    document.getElementById('set-shipping-fee').value = settings.shippingFee || 0;
  } catch (e) {
    showToast(e.message, true);
  }
}

document.getElementById('settings-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        shopName: document.getElementById('set-shop-name').value,
        freeShipThreshold: Number(document.getElementById('set-free-ship').value),
        shippingFee: Number(document.getElementById('set-shipping-fee').value),
      }),
    });
    showToast('Đã lưu cấu hình shop');
  } catch (err) {
    showToast(err.message, true);
  }
});

document.getElementById('password-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msgBox = document.getElementById('password-msg');
  try {
    await apiFetch('/api/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword: document.getElementById('cur-pass').value,
        newPassword: document.getElementById('new-pass').value,
      }),
    });
    msgBox.style.color = '#2d7a3e';
    msgBox.textContent = 'Đã đổi mật khẩu thành công.';
    document.getElementById('password-form').reset();
  } catch (err) {
    msgBox.style.color = '#c1121f';
    msgBox.textContent = err.message;
  }
});

// -------- KHOI DONG --------
loadDashboard();
