// =============================================
// db.js — Lop quan ly du lieu (dung lowdb, luu file JSON)
// =============================================
// Khong can cai dat database rieng (MySQL/Postgres...), du lieu duoc
// luu trong file data/db.json. Phu hop quy mo shop nho/vua.

const { JSONFilePreset } = require('lowdb/node');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_FILE = path.join(__dirname, 'data', 'db.json');

const DEFAULT_DATA = {
  categories: [
    { id: 'tea', name: 'Trà' },
    { id: 'juice', name: 'Nước ép' },
    { id: 'soda', name: 'Soda' },
    { id: 'smoothie', name: 'Sinh tố' },
  ],
  products: [
    {
      id: 'p01', name: 'Trà Đào Cam Sả', category: 'tea',
      price: 32000, oldPrice: 40000, badge: 'Hot',
      description: 'Trà đào thơm lừng kết hợp với cam vàng và sả tươi, vị chua ngọt hài hoà, giải nhiệt mùa hè cực đã.',
      ingredients: 'Trà đen, đào tươi, cam vàng, sả, đường mía, đá viên',
      volume: '500 ml', color1: '#ffb347', color2: '#ff6b35', icon: '🍑',
      rating: 4.8, stock: 50, active: true,
    },
    {
      id: 'p02', name: 'Trà Vải Hoa Hồng', category: 'tea',
      price: 35000, oldPrice: null, badge: 'Mới',
      description: 'Vải thiều Bắc Giang chín mọng ngâm cùng trà hoa hồng thơm dịu, mang hương vị thanh tao, sang trọng.',
      ingredients: 'Trà xanh, vải tươi, sirô hoa hồng, đá viên',
      volume: '500 ml', color1: '#ff5e7e', color2: '#c9184a', icon: '🌹',
      rating: 4.9, stock: 40, active: true,
    },
    {
      id: 'p03', name: 'Trà Sen Tuyết', category: 'tea',
      price: 30000, oldPrice: null, badge: null,
      description: 'Trà sen truyền thống Việt Nam, ướp hương sen tươi tự nhiên, vị thanh nhẹ, êm dịu tâm hồn.',
      ingredients: 'Trà sen, đường phèn, đá viên',
      volume: '450 ml', color1: '#a8dadc', color2: '#457b9d', icon: '🪷',
      rating: 4.7, stock: 35, active: true,
    },
    {
      id: 'p04', name: 'Nước Ép Cam Tươi', category: 'juice',
      price: 28000, oldPrice: null, badge: 'Best',
      description: 'Cam Navel nhập khẩu, ép tươi 100% không đường, giàu vitamin C giúp tăng đề kháng.',
      ingredients: 'Cam Navel tươi, đá viên (tuỳ chọn)',
      volume: '400 ml', color1: '#ffb627', color2: '#ff9505', icon: '🍊',
      rating: 4.9, stock: 60, active: true,
    },
    {
      id: 'p05', name: 'Nước Ép Dưa Hấu', category: 'juice',
      price: 25000, oldPrice: null, badge: null,
      description: 'Dưa hấu đỏ mọng ép lạnh giữ trọn vị ngọt tự nhiên, bổ sung nước và điện giải cho ngày dài.',
      ingredients: 'Dưa hấu tươi, muối Himalaya, đá viên',
      volume: '450 ml', color1: '#ff5e5b', color2: '#c9184a', icon: '🍉',
      rating: 4.8, stock: 45, active: true,
    },
    {
      id: 'p06', name: 'Nước Ép Cà Rốt Mật Ong', category: 'juice',
      price: 30000, oldPrice: null, badge: 'Healthy',
      description: 'Cà rốt Đà Lạt kết hợp mật ong rừng Tây Bắc, tốt cho mắt và làn da, không chất bảo quản.',
      ingredients: 'Cà rốt tươi, mật ong rừng, chanh vàng',
      volume: '400 ml', color1: '#ff8c42', color2: '#e76f51', icon: '🥕',
      rating: 4.6, stock: 30, active: true,
    },
    {
      id: 'p07', name: 'Soda Chanh Dây', category: 'soda',
      price: 27000, oldPrice: 32000, badge: 'Sale',
      description: 'Soda sủi bọt kết hợp chanh dây Đồng Nai chua thanh, thêm chút muối biển cho vị đậm đà.',
      ingredients: 'Soda, chanh dây, muối biển, đường, đá viên',
      volume: '400 ml', color1: '#f9c74f', color2: '#f9844a', icon: '🥤',
      rating: 4.5, stock: 55, active: true,
    },
    {
      id: 'p08', name: 'Soda Việt Quất', category: 'soda',
      price: 35000, oldPrice: null, badge: 'Mới',
      description: 'Việt quất Bắc Mỹ mix cùng soda và lá bạc hà tươi, màu tím đẹp mắt, vị chua nhẹ sảng khoái.',
      ingredients: 'Soda, việt quất, bạc hà, đường, đá viên',
      volume: '400 ml', color1: '#7b2cbf', color2: '#3c096c', icon: '🫐',
      rating: 4.7, stock: 38, active: true,
    },
    {
      id: 'p09', name: 'Soda Dâu Tằm', category: 'soda',
      price: 32000, oldPrice: null, badge: null,
      description: 'Dâu tằm Đà Lạt chín đỏ mọng, vị chua ngọt tự nhiên hòa quyện cùng soda mát lạnh.',
      ingredients: 'Soda, dâu tằm, đường, đá viên',
      volume: '400 ml', color1: '#e63946', color2: '#9d0208', icon: '🍓',
      rating: 4.6, stock: 42, active: true,
    },
    {
      id: 'p10', name: 'Sinh Tố Xoài', category: 'smoothie',
      price: 38000, oldPrice: null, badge: 'Best',
      description: 'Xoài cát Hòa Lộc chín thơm xay nhuyễn cùng sữa tươi và sữa đặc, béo ngậy khó cưỡng.',
      ingredients: 'Xoài cát Hòa Lộc, sữa tươi, sữa đặc, đá xay',
      volume: '500 ml', color1: '#ffb627', color2: '#fb8500', icon: '🥭',
      rating: 4.9, stock: 32, active: true,
    },
    {
      id: 'p11', name: 'Sinh Tố Bơ', category: 'smoothie',
      price: 40000, oldPrice: null, badge: 'Hot',
      description: 'Bơ sáp Đắk Lắk béo mịn xay cùng sữa đặc và đá xay, hương vị đặc trưng khó quên.',
      ingredients: 'Bơ sáp, sữa đặc, sữa tươi, đá xay',
      volume: '500 ml', color1: '#a7c957', color2: '#386641', icon: '🥑',
      rating: 4.8, stock: 28, active: true,
    },
    {
      id: 'p12', name: 'Sinh Tố Chuối Yến Mạch', category: 'smoothie',
      price: 35000, oldPrice: null, badge: 'Healthy',
      description: 'Sinh tố healthy với chuối, yến mạch, sữa hạt điều — bữa sáng nhanh gọn đầy năng lượng.',
      ingredients: 'Chuối, yến mạch, sữa hạt điều, mật ong',
      volume: '450 ml', color1: '#fefae0', color2: '#dda15e', icon: '🍌',
      rating: 4.7, stock: 40, active: true,
    },
  ],
  orders: [],
  admins: [
    // Mat khau mac dinh: admin123 (BAM DOI NGAY sau khi cai dat lan dau!)
    { username: 'admin', passwordHash: bcrypt.hashSync('admin123', 10) },
  ],
  settings: {
    freeShipThreshold: 200000,
    shippingFee: 15000,
    shopName: 'FreshDrink',
  },
};

let dbInstance = null;

async function getDb() {
  if (dbInstance) return dbInstance;
  const isFirstRun = !require('fs').existsSync(DB_FILE);
  dbInstance = await JSONFilePreset(DB_FILE, DEFAULT_DATA);
  if (isFirstRun) {
    // Ghi ngay file db.json voi du lieu mau, tranh truong hop server bi tat
    // truoc khi co thay doi dau tien (don hang/sua san pham) duoc luu.
    await dbInstance.write();
  }
  return dbInstance;
}

function genId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

module.exports = { getDb, genId };
