require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "db.json");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function readDB() {
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

function checkAdmin(req, res, next) {
  const token = req.headers["x-admin-token"];
  if (token !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Unauthorized: Password admin salah" });
  }
  next();
}

// ==================== PUBLIC ROUTES ====================

// Ambil pengaturan toko (Nama toko, Nomor WA, Info Rekening)
app.get("/api/settings", (req, res) => {
  const db = readDB();
  res.json(db.settings);
});

// Ambil semua produk
app.get("/api/products", (req, res) => {
  const db = readDB();
  res.json(db.products);
});

// Checkout: Simpan pesanan ke database Admin & buat link WhatsApp
app.post("/api/checkout", (req, res) => {
  const { customer, items } = req.body;
  if (!customer || !customer.name || !items || items.length === 0) {
    return res.status(400).json({ error: "Nama pembeli dan keranjang wajib diisi." });
  }

  const db = readDB();
  let total = 0;
  const orderItems = [];

  for (const item of items) {
    const product = db.products.find(p => p.id === item.id);
    if (!product) {
      return res.status(404).json({ error: `Produk tidak ditemukan: ${item.id}` });
    }
    if (product.stock < item.qty) {
      return res.status(400).json({ error: `Stok ${product.name} tidak mencukupi (sisa ${product.stock}).` });
    }
    const subtotal = product.price * item.qty;
    total += subtotal;
    orderItems.push({
      id: product.id,
      name: product.name,
      price: product.price,
      quantity: item.qty,
      subtotal
    });
  }

  const orderId = "ORD-" + Date.now().toString().slice(-6);
  const newOrder = {
    orderId,
    customer,
    items: orderItems,
    total,
    status: "MENUNGGU_TRANSFER",
    createdAt: new Date().toISOString()
  };

  db.orders.unshift(newOrder);
  writeDB(db);

  // Susun format pesan WhatsApp otomatis
  let msg = `Halo *${db.settings.storeName}*, saya mau order:\n`;
  msg += `No. Order: *#${orderId}*\n\n`;
  orderItems.forEach((item, idx) => {
    msg += `${idx + 1}. ${item.name} (${item.quantity}x) - Rp ${item.subtotal.toLocaleString("id-ID")}\n`;
  });
  msg += `\n*Total Bayar: Rp ${total.toLocaleString("id-ID")}*\n`;
  msg += `-------------------------\n`;
  msg += `*Nama:* ${customer.name}\n`;
  if (customer.phone) msg += `*No. HP:* ${customer.phone}\n`;
  if (customer.address) msg += `*Alamat/Catatan:* ${customer.address}\n`;
  if (db.settings.bankInfo) {
    msg += `-------------------------\n`;
    msg += `Info Pembayaran: ${db.settings.bankInfo}\n`;
  }
  msg += `\nMohon info total ongkir / konfirmasi ketersediaan ya min!`;

  const waNumber = (db.settings.whatsappNumber || "").replace(/[^0-9]/g, "");
  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;

  res.json({
    success: true,
    orderId,
    waUrl
  });
});

// ==================== ADMIN ROUTES ====================

app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    return res.json({ success: true, token: ADMIN_PASSWORD });
  }
  res.status(401).json({ error: "Password admin salah!" });
});

// Update Pengaturan Toko (Nomor WA Admin, Nama Toko, Info Rekening)
app.put("/api/admin/settings", checkAdmin, (req, res) => {
  const db = readDB();
  db.settings = {
    storeName: req.body.storeName ?? db.settings.storeName,
    whatsappNumber: req.body.whatsappNumber ?? db.settings.whatsappNumber,
    bankInfo: req.body.bankInfo ?? db.settings.bankInfo
  };
  writeDB(db);
  res.json(db.settings);
});

// Tambah Produk
app.post("/api/admin/products", checkAdmin, (req, res) => {
  const { name, category, price, stock, image } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: "Nama dan harga produk wajib diisi" });
  }
  const db = readDB();
  const newProduct = {
    id: "prod-" + Date.now(),
    name,
    category: category || "Umum",
    price: Number(price),
    stock: Number(stock || 0),
    image: image || "https://placehold.co/400x300/1e293b/ffffff?text=Produk"
  };
  db.products.push(newProduct);
  writeDB(db);
  res.json(newProduct);
});

// Edit Produk / Stok
app.put("/api/admin/products/:id", checkAdmin, (req, res) => {
  const db = readDB();
  const idx = db.products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Produk tidak ditemukan" });

  db.products[idx] = {
    ...db.products[idx],
    ...req.body,
    price: Number(req.body.price ?? db.products[idx].price),
    stock: Number(req.body.stock ?? db.products[idx].stock)
  };
  writeDB(db);
  res.json(db.products[idx]);
});

// Hapus Produk
app.delete("/api/admin/products/:id", checkAdmin, (req, res) => {
  const db = readDB();
  db.products = db.products.filter(p => p.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// Lihat Semua Pesanan
app.get("/api/admin/orders", checkAdmin, (req, res) => {
  const db = readDB();
  res.json(db.orders);
});

// Update Status Pesanan (Otomatis potong stok saat dikonfirmasi LUNAS)
app.patch("/api/admin/orders/:orderId", checkAdmin, (req, res) => {
  const db = readDB();
  const order = db.orders.find(o => o.orderId === req.params.orderId);
  if (!order) return res.status(404).json({ error: "Order tidak ditemukan" });

  const prevStatus = order.status;
  const nextStatus = req.body.status;

  // Potong stok otomatis jika admin mengonfirmasi pembayaran jadi LUNAS
  if (nextStatus === "LUNAS" && prevStatus !== "LUNAS" && !order.stockDeducted) {
    for (const item of order.items) {
      const prod = db.products.find(p => p.id === item.id);
      if (prod) prod.stock = Math.max(0, prod.stock - item.quantity);
    }
    order.stockDeducted = true;
  }

  order.status = nextStatus || order.status;
  writeDB(db);
  res.json(order);
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
  console.log(`Admin Panel: http://localhost:${PORT}/admin.html`);
});
