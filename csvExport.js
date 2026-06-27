// =============================================
// csvExport.js — Ghi don hang & khach hang ra file CSV
// =============================================
// Moi don hang moi se duoc THEM vao cuoi file CSV (khong mat du lieu cu).
// File duoc mo binh thuong bang Excel (ho tro UTF-8 BOM de hien thi dung
// tieng Viet co dau khi mo bang Excel tren Windows).

const fs = require('fs');
const path = require('path');

const ORDERS_CSV = path.join(__dirname, 'data', 'orders.csv');
const CUSTOMERS_CSV = path.join(__dirname, 'data', 'customers.csv');

const ORDERS_HEADER = [
  'Ma don hang', 'Thoi gian dat', 'Ho ten', 'So dien thoai', 'Email',
  'Dia chi', 'Ghi chu', 'Phuong thuc thanh toan', 'Chi tiet san pham',
  'Tam tinh', 'Phi van chuyen', 'Tong cong', 'Trang thai',
];

const CUSTOMERS_HEADER = [
  'Ho ten', 'So dien thoai', 'Email', 'Dia chi', 'Lan dat hang gan nhat',
  'Tong so don', 'Tong chi tieu',
];

// Escape gia tri cho dung chuan CSV (bao quanh dau ngoac kep neu can)
function csvEscape(value) {
  const str = String(value == null ? '' : value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function rowToCsvLine(row) {
  return row.map(csvEscape).join(',') + '\r\n';
}

function ensureFileWithHeader(filepath, header) {
  if (!fs.existsSync(filepath)) {
    // Ghi UTF-8 BOM truoc de Excel doc dung tieng Viet co dau
    fs.writeFileSync(filepath, '\uFEFF' + rowToCsvLine(header), 'utf8');
  }
}

function appendOrderToCsv(order) {
  ensureFileWithHeader(ORDERS_CSV, ORDERS_HEADER);

  const itemsText = order.items
    .map((it) => `${it.name} x${it.qty} (${it.price.toLocaleString('vi-VN')}d)`)
    .join(' | ');

  const row = [
    order.id,
    order.createdAt,
    order.name,
    order.phone,
    order.email || '',
    order.address,
    order.note || '',
    order.paymentLabel || order.payment,
    itemsText,
    order.subtotal,
    order.shipping,
    order.total,
    order.status || 'Moi',
  ];

  fs.appendFileSync(ORDERS_CSV, rowToCsvLine(row), 'utf8');
}

// Doc lai toan bo don hang tu danh sach orders (trong db.json) va ghi de
// lai file customers.csv tong hop theo so dien thoai (gop don trung khach)
function rebuildCustomersCsv(orders) {
  const map = new Map();

  for (const order of orders) {
    const key = order.phone;
    if (!map.has(key)) {
      map.set(key, {
        name: order.name,
        phone: order.phone,
        email: order.email || '',
        address: order.address,
        lastOrderAt: order.createdAt,
        orderCount: 0,
        totalSpent: 0,
      });
    }
    const c = map.get(key);
    c.orderCount += 1;
    c.totalSpent += order.total;
    if (new Date(order.createdAt) > new Date(c.lastOrderAt)) {
      c.lastOrderAt = order.createdAt;
      c.name = order.name;
      c.address = order.address;
      c.email = order.email || c.email;
    }
  }

  let content = '\uFEFF' + rowToCsvLine(CUSTOMERS_HEADER);
  for (const c of map.values()) {
    content += rowToCsvLine([
      c.name, c.phone, c.email, c.address, c.lastOrderAt,
      c.orderCount, c.totalSpent,
    ]);
  }
  fs.writeFileSync(CUSTOMERS_CSV, content, 'utf8');
}

module.exports = { appendOrderToCsv, rebuildCustomersCsv, ORDERS_CSV, CUSTOMERS_CSV };
