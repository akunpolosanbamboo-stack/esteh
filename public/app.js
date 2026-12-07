let products = [];
let cart = JSON.parse(localStorage.getItem("wa_store_cart")) || [];

const rupiah = (n) => "Rp " + Number(n).toLocaleString("id-ID");

async function loadSettings() {
  const res = await fetch("/api/settings");
  const settings = await res.json();
  document.title = `${settings.storeName} - Katalog & Order WhatsApp`;
  document.getElementById("brand-name").textContent = settings.storeName;
  document.getElementById("bank-info-box").innerHTML = `<strong>Metode Pembayaran:</strong><br>${settings.bankInfo || "Transfer Bank / QRIS via WhatsApp"}`;
}

async function loadProducts() {
  const res = await fetch("/api/products");
  products = await res.json();
  renderProducts();
}

function renderProducts() {
  const q = document.getElementById("search").value.toLowerCase();
  const grid = document.getElementById("product-grid");
  const filtered = products.filter(p => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));

  grid.innerHTML = filtered.map(p => `
    <div class="card">
      <img src="${p.image}" alt="${p.name}" />
      <div class="card-body">
        <span class="badge">${p.category}</span>
        <h3 class="card-title">${p.name}</h3>
        <p class="stock-text">Stok tersedia: ${p.stock}</p>
        <div class="card-footer">
          <span class="price">${rupiah(p.price)}</span>
          <button class="btn btn-primary" ${p.stock <= 0 ? "disabled" : ""} onclick="addToCart('${p.id}')">
            ${p.stock <= 0 ? "Habis" : "+ Keranjang"}
          </button>
        </div>
      </div>
    </div>
  `).join("");
}

function saveCart() {
  localStorage.setItem("wa_store_cart", JSON.stringify(cart));
  updateCartUI();
}

function addToCart(id) {
  const prod = products.find(p => p.id === id);
  if (!prod || prod.stock <= 0) return;

  const existing = cart.find(c => c.id === id);
  if (existing) {
    if (existing.qty < prod.stock) existing.qty++;
    else alert("Stok maksimal tercapai!");
  } else {
    cart.push({ id: prod.id, name: prod.name, price: prod.price, qty: 1 });
  }
  saveCart();
}

function updateQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  saveCart();
}

function updateCartUI() {
  document.getElementById("cart-count").textContent = cart.reduce((s, i) => s + i.qty, 0);
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById("cart-total").textContent = rupiah(total);

  const container = document.getElementById("cart-items");
  if (cart.length === 0) {
    container.innerHTML = `<p style="color:#64748b; text-align:center; padding:20px 0;">Keranjang masih kosong.</p>`;
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-row">
      <div>
        <strong>${item.name}</strong>
        <div style="font-size:0.85rem; color:#64748b;">${rupiah(item.price)}</div>
      </div>
      <div class="qty-box">
        <button class="qty-btn" onclick="updateQty('${item.id}', -1)">-</button>
        <span>${item.qty}</span>
        <button class="qty-btn" onclick="updateQty('${item.id}', 1)">+</button>
      </div>
    </div>
  `).join("");
}

async function handleCheckoutWA() {
  if (cart.length === 0) return alert("Keranjang masih kosong.");
  const name = document.getElementById("cust-name").value.trim();
  const phone = document.getElementById("cust-phone").value.trim();
  const address = document.getElementById("cust-address").value.trim();

  if (!name) return alert("Nama penerima wajib diisi.");

  const btn = document.getElementById("btn-order-wa");
  btn.disabled = true;
  btn.textContent = "Membuat Pesanan...";

  try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customer: { name, phone, address }, items: cart })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal membuat pesanan");

    cart = [];
    saveCart();
    document.getElementById("cart-modal").classList.add("hidden");
    window.open(data.waUrl, "_blank");
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Pesan & Konfirmasi via WhatsApp";
  }
}

document.getElementById("search").addEventListener("input", renderProducts);
document.getElementById("open-cart").addEventListener("click", () => document.getElementById("cart-modal").classList.remove("hidden"));
document.getElementById("close-cart").addEventListener("click", () => document.getElementById("cart-modal").classList.add("hidden"));
document.getElementById("btn-order-wa").addEventListener("click", handleCheckoutWA);

loadSettings();
loadProducts();
updateCartUI();
