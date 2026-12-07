require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let storeData = {
  settings: {
    storeName: "Estehh Store",
    tagline: "Segarnya Bikin Nagih, Praktis Tinggal Klik!",
    whatsappNumber: "6281234567890",
    bankInfo: "BCA 1234567890 a.n. Estehh Store • DANA / GoPay / QRIS tersedia saat konfirmasi WhatsApp"
  },
  products: [
    {
      id: "prod-1",
      name: "Es Teh Original Jumbo",
      category: "Es Teh Klasik",
      price: 5000,
      stock: 50,
      desc: "Racikan teh melati pilihan dengan gula murni dan es batu kristal.",
      image: "https://placehold.co/600x420/18181b/e4e4e7?text=Es+Teh+Original"
    },
    {
      id: "prod-2",
      name: "Es Teh Lemon Segar",
      category: "Fruit Tea",
      price: 8000,
      stock: 40,
      desc: "Perpaduan teh melati dingin dengan perasan lemon California segar.",
      image: "https://placehold.co/600x420/27272a/f4f4f5?text=Es+Teh+Lemon"
    },
    {
      id: "prod-3",
      name: "Es Teh Leci Manis",
      category: "Fruit Tea",
      price: 10000,
      stock: 35,
      desc: "Es teh manis dengan buah leci utuh dan sirup leci premium.",
      image: "https://placehold.co/600x420/1f1f23/e4e4e7?text=Es+Teh+Leci"
    },
    {
      id: "prod-4",
      name: "Thai Tea Creamy",
      category: "Milk Tea",
      price: 12000,
      stock: 30,
      desc: "Teh Thailand autentik diracik dengan susu evaporasi creamy.",
      image: "https://placehold.co/600x420/262626/f5f5f5?text=Thai+Tea+Creamy"
    },
    {
      id: "prod-5",
      name: "Es Teh Tarik Malaka",
      category: "Milk Tea",
      price: 12000,
      stock: 25,
      desc: "Teh tarik khas dengan busa lembut dan rasa manis yang pas.",
      image: "https://placehold.co/600x420/1c1c1e/e5e5e5?text=Es+Teh+Tarik"
    },
    {
      id: "prod-6",
      name: "Paket Bundling 5 Cup",
      category: "Paket Hemat",
      price: 22000,
      stock: 20,
      desc: "Lebih hemat buat rame-rame! 5 Cup Es Teh Original Jumbo.",
      image: "https://placehold.co/600x420/121214/ffffff?text=Bundling+5+Cup"
    }
  ],
  orders: []
};

function checkAdmin(req, res, next) {
  const token = req.headers["x-admin-token"];
  if (!token || token !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: "Akses ditolak: Silakan login terlebih dahulu." });
  }
  next();
}

app.get("/api/settings", (req, res) => {
  res.json(storeData.settings);
});

app.get("/api/products", (req, res) => {
  res.json(storeData.products);
});

app.post("/api/checkout", (req, res) => {
  const { customer, items } = req.body;
  if (!customer || !customer.name || !items || items.length === 0) {
    return res.status(400).json({ error: "Nama pembeli dan keranjang wajib diisi." });
  }

  let total = 0;
  const orderItems = [];

  for (const item of items) {
    const product = storeData.products.find(p => p.id === item.id);
    if (!product) {
      return res.status(404).json({ error: `Produk tidak ditemukan: ${item.id}` });
    }
    if (product.stock < item.qty) {
      return res.status(400).json({ error: `Stok ${product.name} tidak mencukupi.` });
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

  const orderId = "EST-" + Date.now().toString().slice(-6);
  const newOrder = {
    orderId,
    customer,
    items: orderItems,
    total,
    status: "MENUNGGU_TRANSFER",
    createdAt: new Date().toISOString()
  };

  storeData.orders.unshift(newOrder);

  let msg = `Halo *${storeData.settings.storeName}*, saya mau pesan:\n`;
  msg += `No. Order: *#${orderId}*\n\n`;
  orderItems.forEach((item, idx) => {
    msg += `${idx + 1}. ${item.name} (${item.quantity}x) - Rp ${item.subtotal.toLocaleString("id-ID")}\n`;
  });
  msg += `\n*Total Bayar: Rp ${total.toLocaleString("id-ID")}*\n`;
  msg += `-------------------------\n`;
  msg += `*Nama:* ${customer.name}\n`;
  if (customer.phone) msg += `*No. HP:* ${customer.phone}\n`;
  if (customer.address) msg += `*Alamat/Catatan:* ${customer.address}\n`;
  if (storeData.settings.bankInfo) {
    msg += `-------------------------\n`;
    msg += `Info Pembayaran: ${storeData.settings.bankInfo}\n`;
  }
  msg += `\nMohon konfirmasi pesanannya ya kak!`;

  const waNumber = (storeData.settings.whatsappNumber || "").replace(/[^0-9]/g, "");
  const waUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;

  res.json({ success: true, orderId, waUrl });
});

app.post("/api/admin/login", (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    return res.json({ success: true, token: ADMIN_PASSWORD });
  }
  res.status(401).json({ error: "Password admin salah!" });
});

app.put("/api/admin/settings", checkAdmin, (req, res) => {
  storeData.settings = {
    storeName: req.body.storeName ?? storeData.settings.storeName,
    tagline: req.body.tagline ?? storeData.settings.tagline,
    whatsappNumber: req.body.whatsappNumber ?? storeData.settings.whatsappNumber,
    bankInfo: req.body.bankInfo ?? storeData.settings.bankInfo
  };
  res.json(storeData.settings);
});

app.post("/api/admin/products", checkAdmin, (req, res) => {
  const { name, category, price, stock, desc, image } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: "Nama dan harga produk wajib diisi" });
  }
  const newProduct = {
    id: "prod-" + Date.now(),
    name,
    category: category || "Es Teh Klasik",
    price: Number(price),
    stock: Number(stock || 0),
    desc: desc || "Minuman segar berkualitas pilihan.",
    image: image || "https://placehold.co/600x420/1c1c1e/e5e5e5?text=" + encodeURIComponent(name)
  };
  storeData.products.push(newProduct);
  res.json(newProduct);
});

app.put("/api/admin/products/:id", checkAdmin, (req, res) => {
  const idx = storeData.products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Produk tidak ditemukan" });

  storeData.products[idx] = {
    ...storeData.products[idx],
    ...req.body,
    price: Number(req.body.price ?? storeData.products[idx].price),
    stock: Number(req.body.stock ?? storeData.products[idx].stock)
  };
  res.json(storeData.products[idx]);
});

app.delete("/api/admin/products/:id", checkAdmin, (req, res) => {
  storeData.products = storeData.products.filter(p => p.id !== req.params.id);
  res.json({ success: true });
});

app.get("/api/admin/orders", checkAdmin, (req, res) => {
  res.json(storeData.orders);
});

app.patch("/api/admin/orders/:orderId", checkAdmin, (req, res) => {
  const order = storeData.orders.find(o => o.orderId === req.params.orderId);
  if (!order) return res.status(404).json({ error: "Order tidak ditemukan" });

  const prevStatus = order.status;
  const nextStatus = req.body.status;

  if (nextStatus === "LUNAS" && prevStatus !== "LUNAS" && !order.stockDeducted) {
    for (const item of order.items) {
      const prod = storeData.products.find(p => p.id === item.id);
      if (prod) prod.stock = Math.max(0, prod.stock - item.quantity);
    }
    order.stockDeducted = true;
  }

  order.status = nextStatus || order.status;
  res.json(order);
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server jalan di http://localhost:${PORT}`);
    console.log(`Admin Panel: http://localhost:${PORT}/admin.html`);
  });
}

module.exports = app;
