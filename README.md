# 🥤 FreshDrink — Web bán nước giải khát

Demo website bán nước giải khát với **HTML/CSS/JS thuần**, không cần build, không cần npm install. Hoạt động 100% phía client, dữ liệu giỏ hàng lưu trong `localStorage`.

---

## ✨ Tính năng

- 🏠 **Trang chủ** — Hero, sản phẩm nổi bật, danh mục nổi bật, CTA
- 🛍️ **Danh sách sản phẩm** — lọc theo danh mục, sắp xếp (giá, rating, tên)
- 📄 **Chi tiết sản phẩm** — mô tả, thành phần, chọn số lượng, mua ngay
- 🛒 **Giỏ hàng** — thêm/sửa/xoá, lưu localStorage, miễn phí ship từ 200K
- 💳 **Thanh toán** — form nhận hàng, chọn COD / Bank / MoMo / ZaloPay
- ✅ **Đặt hàng thành công** — hiển thị mã đơn, chi tiết đơn
- 📱 **Responsive** — desktop, tablet, mobile
- 🎨 **Modern UI** — gradient, animation, hover effects

---

## 📂 Cấu trúc thư mục

```
beverage-shop/
├── index.html          ← Trang chủ
├── products.html       ← Danh sách sản phẩm
├── product.html        ← Chi tiết sản phẩm
├── cart.html           ← Giỏ hàng
├── checkout.html       ← Thanh toán
├── success.html        ← Đặt hàng thành công
├── css/
│   └── style.css       ← Stylesheet chính
├── js/
│   ├── data.js         ← Danh sách sản phẩm + helpers
│   ├── common.js       ← Header, footer, cart badge, render SVG
│   └── cart.js         ← Logic trang giỏ hàng
└── README.md
```

---

## 🚀 Phần 1 — Chạy ở local

### Cách 1: Mở trực tiếp (đơn giản nhất)

Double-click file `index.html` để mở bằng trình duyệt.

> ⚠️ Một số trình duyệt (Chrome/Edge) sẽ chặn `localStorage` khi mở file `file://`. Nếu gặp lỗi, dùng **Cách 2**.

### Cách 2: Dùng Python (khuyến nghị)

Đã có Python sẵn trên Mac/Linux. Trên Windows dùng `python` thay cho `python3`:

```bash
cd beverage-shop
python3 -m http.server 8080
```

Mở trình duyệt: **http://localhost:8080**

### Cách 3: Dùng Node.js

```bash
# Cài 1 lần
npm install -g http-server

# Chạy
cd beverage-shop
http-server -p 8080
```

### Cách 4: Dùng VS Code

Cài extension **Live Server** → click chuột phải vào `index.html` → **Open with Live Server**.

---

## 🌐 Phần 2 — Deploy lên server

Vì đây là web tĩnh (chỉ HTML/CSS/JS), bạn có **4 cách** từ dễ → nâng cao:

---

### 🥇 Cách A — Netlify (dễ nhất, FREE, kéo-thả)

Phù hợp: muốn có link public ngay trong 30 giây, không cần Git.

1. Vào https://app.netlify.com/drop
2. **Kéo cả thư mục `beverage-shop`** thả vào ô "Drag and drop your site output folder here"
3. Đợi 5 giây → Netlify trả về link dạng `https://random-name-123.netlify.app`
4. (Tuỳ chọn) Vào **Site settings → Domain management** để đổi tên miền.

**Ưu điểm:** HTTPS miễn phí, CDN toàn cầu, custom domain dễ.
**Nhược điểm:** Mỗi lần sửa phải kéo lại.

---

### 🥈 Cách B — GitHub Pages (FREE, cần biết Git)

Phù hợp: dự án dài hạn, muốn CI/CD tự động.

1. Tạo repo mới trên GitHub, ví dụ `freshdrink-web`.
2. Push code lên:

   ```bash
   cd beverage-shop
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<username>/freshdrink-web.git
   git push -u origin main
   ```

3. Vào **Settings → Pages**:
   - **Source:** Deploy from a branch
   - **Branch:** `main`, **Folder:** `/ (root)`
4. Đợi 1-2 phút → truy cập `https://<username>.github.io/freshdrink-web/`

> 💡 Nếu muốn dùng custom domain: thêm file `CNAME` chứa tên miền vào root.

---

### 🥉 Cách C — Vercel (FREE, cực nhanh)

Phù hợp: cần tốc độ nhanh nhất, support tốt.

**Cách 1: Qua GitHub**
1. Vào https://vercel.com → đăng nhập bằng GitHub
2. **New Project** → Import repo → Vercel tự detect là static site
3. Bấm **Deploy** → xong.

**Cách 2: Qua CLI**
```bash
npm install -g vercel
cd beverage-shop
vercel        # làm theo hướng dẫn
```

Link output: `https://freshdrink-xxx.vercel.app`

---

### 🏆 Cách D — VPS riêng (Nginx + domain riêng)

Phù hợp: muốn dùng domain `freshdrink.vn` riêng, kiểm soát hoàn toàn.

#### Bước 1 — Chuẩn bị VPS

Mua VPS Ubuntu 22.04 (DigitalOcean, Vultr, Hostinger... giá từ ~$5/tháng).

SSH vào server:
```bash
ssh root@<IP_SERVER>
```

#### Bước 2 — Cài Nginx

```bash
sudo apt update
sudo apt install -y nginx
sudo systemctl enable nginx
sudo systemctl start nginx
```

#### Bước 3 — Upload code lên server

**Cách A — dùng SCP (local):**
```bash
scp -r beverage-shop/* root@<IP_SERVER>:/var/www/freshdrink/
```

**Cách B — dùng Git (khuyến nghị):**
```bash
# Trên VPS:
sudo apt install -y git
sudo git clone https://github.com/<username>/freshdrink-web.git /var/www/freshdrink
```

#### Bước 4 — Cấu hình Nginx

```bash
sudo nano /etc/nginx/sites-available/freshdrink
```

Dán nội dung:

```nginx
server {
    listen 80;
    server_name freshdrink.vn www.freshdrink.vn;  # đổi thành domain của bạn

    root /var/www/freshdrink;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache tĩnh
    location ~* \.(css|js|svg|png|jpg|jpeg|gif|ico)$ {
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
    }

    # Gzip
    gzip on;
    gzip_types text/css application/javascript text/html;
}
```

Kích hoạt:
```bash
sudo ln -s /etc/nginx/sites-available/freshdrink /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### Bước 5 — Trỏ domain về VPS

Tại nhà cung cấp domain (Namecheap, Cloudflare, VNPT...):
- Tạo bản ghi **A** trỏ `@` và `<IP_SERVER>`
- Tạo bản ghi **CNAME** trỏ `www` về `@`

Đợi 5-30 phút cho DNS propagate.

#### Bước 6 — Bật HTTPS miễn phí (Let's Encrypt)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d freshdrink.vn -d www.freshdrink.vn
```

Certbot tự động thêm cấu hình HTTPS + auto-renew.

✅ Xong! Truy cập **https://freshdrink.vn** là chạy được.

---

## 🛠️ Tuỳ chỉnh sản phẩm

Mở `js/data.js`, sửa mảng `PRODUCTS`:

```javascript
{
  id: 'p13',                          // id duy nhất
  name: 'Trà Xanh Nhật Bản',
  category: 'tea',                    // tea | juice | soda | smoothie
  price: 45000,
  oldPrice: 55000,                    // hoặc null
  badge: 'Mới',                       // Hot, Mới, Sale, Best, Healthy, hoặc null
  description: '...',
  ingredients: '...',
  volume: '500 ml',
  color1: '#a7c957',                  // màu sáng (gradient)
  color2: '#386641',                  // màu đậm
  icon: '🍵',                          // emoji minh hoạ
  rating: 4.7,
  stock: 30,
}
```

---

## 🔄 Nâng cấp thêm (tuỳ chọn)

| Ý tưởng | Gợi ý |
|---------|--------|
| Backend đơn hàng thật | Node.js + Express + SQLite, hoặc Firebase |
| Thanh toán online | Tích hợp Stripe / MoMo / VNPay |
| Admin panel | Thêm `admin.html` + xác thực |
| Tìm kiếm sản phẩm | Thêm input search trên header |
| Đa ngôn ngữ | Dùng `i18next` |
| Tracking đơn hàng | Thêm trang `track.html?id=...` |

---

## 📜 License

Mã nguồn mở, dùng tự do cho mục đích học tập & thương mại.

---

**Chúc bạn bán nước vui vẻ 🥤🚀**