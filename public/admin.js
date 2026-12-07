let adminToken = localStorage.getItem("admin_token") || "";
const rupiah = (n) => "Rp " + Number(n).toLocaleString("id-ID");

function checkAuthUI() {
  if (adminToken) {
    document.getElementById("login-view").classList.add("hidden");
    document.getElementById("dashboard-view").classList.remove("hidden");
    document.getElementById("btn-logout").classList.remove("hidden");
    loadOrders();
    loadAdminProducts();
    loadSettingsForm();
  } else {
    document.getElementById("login-view").classList.remove("hidden");
    document.getElementById("dashboard-view").classList.add("hidden");
    document.getElementById("btn-logout").classList.add("hidden");
  }
}

document.getElementById("btn-login").addEventListener("click", async () => {
  const password = document.getElementById("admin-pass").value;
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password })
  });
  const data = await res.json();
  if (res.ok) {
    adminToken = data.token;
    localStorage.setItem("admin_token", adminToken);
    checkAuthUI();
  } else {
    alert(data.error);
  }
});

document.getElementById("btn-logout").addEventListener("click", () => {
  adminToken = "";
  localStorage.removeItem("admin_token");
  checkAuthUI();
});

// Tab Switcher
function switchTab(active) {
  ["orders", "products", "settings"].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== active);
    document.getElementById(`tab-${t}-btn`).className = t === active ? "btn btn-primary" : "btn btn-outline";
  });
}

document.getElementById("tab-orders-btn").addEventListener("click", () => { switchTab("orders"); loadOrders(); });
document.getElementById("tab-products-btn").addEventListener("click", () => { switchTab("products"); loadAdminProducts(); });
document.getElementById("tab-settings-btn").addEventListener("click", () => { switchTab("settings"); loadSettingsForm(); });

async function loadOrders() {
  const res = await fetch("/api/admin/orders", {
    headers: { "x-admin-token": adminToken }
  });
  if (res.status === 401) return document.getElementById("btn-logout").click();
  const orders = await res.json();

  const tbody = document.getElementById("orders-tbody");
  if (orders.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#64748b;">Belum ada pesanan masuk.</td></tr>`;
    return;
  }

  tbody.innerHTML = orders.map(o => `
    <tr>
      <td><strong>#${o.orderId}</strong><br><small style="color:#64748b;">${new Date(o.createdAt).toLocaleString("id-ID")}</small></td>
      <td>${o.customer.name}<br><small>${o.customer.phone || "-"}</small><br><small style="color:#64748b;">${o.customer.address || ""}</small></td>
      <td>${o.items.map(i => `${i.name} (x${i.quantity})`).join("<br>")}</td>
      <td><strong>${rupiah(o.total)}</strong></td>
      <td><span class="status-pill status-${o.status}">${o.status.replace("_", " ")}</span></td>
      <td>
        <select onchange="updateOrderStatus('${o.orderId}', this.value)" style="padding:6px; border-radius:6px;">
          <option value="MENUNGGU_TRANSFER" ${o.status === "MENUNGGU_TRANSFER" ? "selected" : ""}>MENUNGGU TRANSFER</option>
          <option value="LUNAS" ${o.status === "LUNAS" ? "selected" : ""}>LUNAS (Potong Stok)</option>
          <option value="DIKIRIM" ${o.status === "DIKIRIM" ? "selected" : ""}>DIKIRIM</option>
          <option value="BATAL" ${o.status === "BATAL" ? "selected" : ""}>BATAL</option>
        </select>
      </td>
    </tr>
  `).join("");
}

async function updateOrderStatus(orderId, status) {
  await fetch(`/api/admin/orders/${orderId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
    body: JSON.stringify({ status })
  });
  loadOrders();
}

async function loadAdminProducts() {
  const res = await fetch("/api/products");
  const products = await res.json();
  const tbody = document.getElementById("products-tbody");

  tbody.innerHTML = products.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td>${p.category}</td>
      <td>${rupiah(p.price)}</td>
      <td>
        <input type="number" value="${p.stock}" style="width:75px; padding:5px;" onchange="updateStock('${p.id}', this.value)" />
      </td>
      <td>
        <button class="btn btn-danger" onclick="deleteProduct('${p.id}')">Hapus</button>
      </td>
    </tr>
  `).join("");
}

document.getElementById("btn-add-product").addEventListener("click", async () => {
  const name = document.getElementById("p-name").value.trim();
  const category = document.getElementById("p-cat").value.trim();
  const price = document.getElementById("p-price").value;
  const stock = document.getElementById("p-stock").value;
  const image = document.getElementById("p-img").value.trim();

  if (!name || !price) return alert("Nama dan harga produk wajib diisi!");

  const res = await fetch("/api/admin/products", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
    body: JSON.stringify({ name, category, price, stock, image })
  });

  if (res.ok) {
    document.getElementById("p-name").value = "";
    document.getElementById("p-price").value = "";
    document.getElementById("p-stock").value = "";
    document.getElementById("p-img").value = "";
    loadAdminProducts();
  }
});

async function updateStock(id, stock) {
  await fetch(`/api/admin/products/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
    body: JSON.stringify({ stock: Number(stock) })
  });
}

async function deleteProduct(id) {
  if (!confirm("Yakin hapus produk ini?")) return;
  await fetch(`/api/admin/products/${id}`, {
    method: "DELETE",
    headers: { "x-admin-token": adminToken }
  });
  loadAdminProducts();
}

async function loadSettingsForm() {
  const res = await fetch("/api/settings");
  const s = await res.json();
  document.getElementById("s-name").value = s.storeName || "";
  document.getElementById("s-wa").value = s.whatsappNumber || "";
  document.getElementById("s-bank").value = s.bankInfo || "";
}

document.getElementById("btn-save-settings").addEventListener("click", async () => {
  const storeName = document.getElementById("s-name").value.trim();
  const whatsappNumber = document.getElementById("s-wa").value.trim();
  const bankInfo = document.getElementById("s-bank").value.trim();

  const res = await fetch("/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
    body: JSON.stringify({ storeName, whatsappNumber, bankInfo })
  });

  if (res.ok) alert("Pengaturan toko & WhatsApp berhasil disimpan!");
});

checkAuthUI();
