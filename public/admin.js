let adminToken = sessionStorage.getItem("estehh_admin_token") || "";
const rupiah = (n) => "Rp " + Number(n).toLocaleString("id-ID");

function moveAdminDockPill(activeBtn, instant = false) {
  const pill = document.getElementById("admin-dock-pill");
  const dock = document.getElementById("admin-ios-dock");
  if (!pill || !activeBtn || !dock) return;

  const dockRect = dock.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const targetX = btnRect.left - dockRect.left - 8;
  const targetW = btnRect.width;

  if (instant || !window.gsap) {
    pill.style.width = `${targetW}px`;
    pill.style.transform = `translateX(${targetX}px)`;
    return;
  }

  gsap.to(pill, {
    x: targetX,
    width: targetW,
    duration: 0.55,
    ease: "elastic.out(1, 0.72)",
    overwrite: "auto"
  });
}

async function verifyAndRenderAdmin() {
  const loginView = document.getElementById("login-view");
  const dashView = document.getElementById("dashboard-view");
  const dockWrap = document.getElementById("admin-dock-wrapper");
  const btnLogout = document.getElementById("btn-logout");

  if (!adminToken) {
    loginView.style.display = "block";
    dashView.style.display = "none";
    dockWrap.style.display = "none";
    btnLogout.style.display = "none";
    return;
  }

  try {
    const res = await fetch("/api/admin/orders", {
      headers: { "x-admin-token": adminToken }
    });
    if (!res.ok) throw new Error("Unauthorized");

    loginView.style.display = "none";
    dashView.style.display = "block";
    dockWrap.style.display = "block";
    btnLogout.style.display = "inline-flex";

    const firstBtn = document.querySelector("#admin-ios-dock .dock-item.active");
    if (firstBtn) moveAdminDockPill(firstBtn, true);

    const orders = await res.json();
    renderOrdersList(orders);
    loadAdminProducts();
    loadSettingsForm();
  } catch (err) {
    adminToken = "";
    sessionStorage.removeItem("estehh_admin_token");
    loginView.style.display = "block";
    dashView.style.display = "none";
    dockWrap.style.display = "none";
    btnLogout.style.display = "none";
  }
}

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = document.getElementById("admin-pass").value;
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password })
  });
  const data = await res.json();
  if (res.ok) {
    adminToken = data.token;
    sessionStorage.setItem("estehh_admin_token", adminToken);
    document.getElementById("admin-pass").value = "";
    verifyAndRenderAdmin();
  } else {
    alert(data.error || "Password admin salah!");
  }
});

document.getElementById("btn-logout").addEventListener("click", () => {
  adminToken = "";
  sessionStorage.removeItem("estehh_admin_token");
  verifyAndRenderAdmin();
});

function switchAdminTab(tabName) {
  document.querySelectorAll("#admin-ios-dock .dock-item").forEach(btn => {
    const isMatch = btn.dataset.tab === tabName;
    btn.classList.toggle("active", isMatch);
    if (isMatch) moveAdminDockPill(btn);
  });

  ["orders", "products", "settings"].forEach(t => {
    const el = document.getElementById(`admin-tab-${t}`);
    el.classList.toggle("active", t === tabName);
    if (t === tabName && window.gsap) {
      gsap.fromTo(el, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" });
    }
  });

  if (tabName === "orders") loadOrders();
  if (tabName === "products") loadAdminProducts();
  if (tabName === "settings") loadSettingsForm();
}

async function loadOrders() {
  const res = await fetch("/api/admin/orders", {
    headers: { "x-admin-token": adminToken }
  });
  if (res.status === 401) return verifyAndRenderAdmin();
  const orders = await res.json();
  renderOrdersList(orders);
}

function renderOrdersList(orders) {
  const container = document.getElementById("orders-list");
  if (!orders || orders.length === 0) {
    container.innerHTML = `<p style="text-align:center; color:var(--text-muted); padding:24px;">Belum ada pesanan masuk.</p>`;
    return;
  }

  container.innerHTML = orders.map(o => `
    <div class="ios-list-item">
      <div>
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
          <strong>#${o.orderId}</strong>
          <span class="status-badge status-${o.status}">${o.status.replace("_", " ")}</span>
        </div>
        <div style="font-size:0.86rem; color:var(--text-secondary);">
          ${o.customer.name} • ${o.customer.phone || "-"}
        </div>
        <div style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">
          ${o.items.map(i => `${i.name} (x${i.quantity})`).join(", ")}
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:12px;">
        <strong>${rupiah(o.total)}</strong>
        <select class="ios-select" onchange="updateOrderStatus('${o.orderId}', this.value)">
          <option value="MENUNGGU_TRANSFER" ${o.status === "MENUNGGU_TRANSFER" ? "selected" : ""}>MENUNGGU TRANSFER</option>
          <option value="LUNAS" ${o.status === "LUNAS" ? "selected" : ""}>LUNAS (Potong Stok)</option>
          <option value="DIKIRIM" ${o.status === "DIKIRIM" ? "selected" : ""}>DIKIRIM</option>
          <option value="BATAL" ${o.status === "BATAL" ? "selected" : ""}>BATAL</option>
        </select>
      </div>
    </div>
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
  const container = document.getElementById("products-list");

  container.innerHTML = products.map(p => `
    <div class="ios-list-item">
      <div>
        <strong>${p.name}</strong>
        <div style="font-size:0.82rem; color:var(--text-secondary);">${p.category} • ${rupiah(p.price)}</div>
      </div>
      <div style="display:flex; align-items:center; gap:10px;">
        <span style="font-size:0.8rem; color:var(--text-muted);">Stok:</span>
        <input type="number" class="ios-input" value="${p.stock}" style="width:76px; padding:6px 12px; text-align:center;" onchange="updateStock('${p.id}', this.value)" />
        <button class="ios-btn ios-btn-danger" onclick="deleteProduct('${p.id}')">Hapus</button>
      </div>
    </div>
  `).join("");
}

document.getElementById("btn-add-product").addEventListener("click", async () => {
  const name = document.getElementById("p-name").value.trim();
  const category = document.getElementById("p-cat").value.trim();
  const price = document.getElementById("p-price").value;
  const stock = document.getElementById("p-stock").value;
  const desc = document.getElementById("p-desc").value.trim();
  const image = document.getElementById("p-img").value.trim();

  if (!name || !price) return alert("Nama dan harga menu wajib diisi!");

  const res = await fetch("/api/admin/products", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
    body: JSON.stringify({ name, category, price, stock, desc, image })
  });

  if (res.ok) {
    document.getElementById("p-name").value = "";
    document.getElementById("p-price").value = "";
    document.getElementById("p-stock").value = "";
    document.getElementById("p-desc").value = "";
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
  if (!confirm("Yakin hapus menu ini?")) return;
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
  document.getElementById("s-tagline").value = s.tagline || "";
  document.getElementById("s-wa").value = s.whatsappNumber || "";
  document.getElementById("s-bank").value = s.bankInfo || "";
}

document.getElementById("btn-save-settings").addEventListener("click", async () => {
  const storeName = document.getElementById("s-name").value.trim();
  const tagline = document.getElementById("s-tagline").value.trim();
  const whatsappNumber = document.getElementById("s-wa").value.trim();
  const bankInfo = document.getElementById("s-bank").value.trim();

  const res = await fetch("/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json", "x-admin-token": adminToken },
    body: JSON.stringify({ storeName, tagline, whatsappNumber, bankInfo })
  });

  if (res.ok) alert("Pengaturan toko berhasil disimpan!");
});

verifyAndRenderAdmin();
