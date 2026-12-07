// =========================================================
// LENIS SMOOTH SCROLL INIT
// =========================================================
let lenis;
if (window.Lenis) {
  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true
  });
  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
}

// =========================================================
// STORE DATA & STATE
// =========================================================
let products = [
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
];

let selectedCategory = "all";
let currentView = "beranda";
let cart = JSON.parse(localStorage.getItem("estehh_ios_cart")) || [];
const rupiah = (n) => "Rp " + Number(n).toLocaleString("id-ID");

// =========================================================
// iOS LIQUID GLASS DOCK SPRING ANIMATION & TAB SWITCHER
// =========================================================
function moveDockLiquidPill(activeBtn, instant = false) {
  const pill = document.getElementById("dock-liquid-pill");
  const dock = document.getElementById("ios-dock");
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

  // Liquid stretch & spring settle menggunakan GSAP
  gsap.to(pill, {
    x: targetX,
    width: targetW,
    duration: 0.55,
    ease: "elastic.out(1, 0.72)",
    overwrite: "auto"
  });

  // Efek liquid squish pada pill saat berpindah
  gsap.fromTo(
    pill,
    { scaleY: 0.86, scaleX: 1.08 },
    { scaleY: 1, scaleX: 1, duration: 0.45, ease: "back.out(2)" }
  );
}

function switchView(viewName) {
  if (currentView === viewName && document.getElementById(`view-${viewName}`).classList.contains("active")) {
    return;
  }
  currentView = viewName;

  // Update active dock button
  document.querySelectorAll(".dock-item").forEach(btn => {
    const isMatch = btn.dataset.view === viewName;
    btn.classList.toggle("active", isMatch);
    if (isMatch) {
      moveDockLiquidPill(btn);
      if (window.gsap) {
        gsap.fromTo(btn.querySelector("svg"), { scale: 0.8 }, { scale: 1.1, duration: 0.3, yoyo: true, repeat: 1 });
      }
    }
  });

  // Switch tab view dengan GSAP stagger entrance
  document.querySelectorAll(".tab-view").forEach(sec => {
    sec.classList.remove("active");
  });

  const targetSection = document.getElementById(`view-${viewName}`);
  if (targetSection) {
    targetSection.classList.add("active");
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);

    if (window.gsap) {
      gsap.fromTo(
        targetSection,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }
      );
      const staggers = targetSection.querySelectorAll(".stagger-item, .product-card");
      if (staggers.length > 0) {
        gsap.fromTo(
          staggers,
          { opacity: 0, y: 22, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.06, ease: "back.out(1.4)", clearProps: "transform" }
        );
      }
    }
  }
}

// =========================================================
// LOAD DATA & SKELETON SHIMMER
// =========================================================
async function loadSettings() {
  try {
    const res = await fetch("/api/settings");
    if (!res.ok) return;
    const settings = await res.json();
    document.title = `${settings.storeName} • Liquid Glass`;
    document.getElementById("brand-name").textContent = settings.storeName;
    if (settings.tagline) document.getElementById("hero-tagline").textContent = settings.tagline;
    const bankText = settings.bankInfo || "BCA 1234567890 a.n. Estehh Store • QRIS via WhatsApp";
    document.getElementById("bank-info-box").innerHTML = `<strong>Info Pembayaran:</strong><br>${bankText}`;
    document.getElementById("tab-bank-info").textContent = bankText;
  } catch (e) {}
}

async function loadProducts() {
  const skeleton = document.getElementById("skeleton-grid");
  const grid = document.getElementById("product-grid");

  // Tampilkan Skeleton Shimmer sebentar agar transisi terasa smooth
  skeleton.style.display = "grid";
  grid.style.display = "none";

  try {
    const res = await fetch("/api/products");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) products = data;
    }
  } catch (e) {}

  setTimeout(() => {
    skeleton.style.display = "none";
    grid.style.display = "grid";
    renderCategories();
    renderProducts();
  }, 320);
}

function renderCategories() {
  const cats = ["all", ...new Set(products.map(p => p.category))];
  const container = document.getElementById("category-pills");
  container.innerHTML = cats.map(c => `
    <button class="cat-pill ${selectedCategory === c ? "active" : ""}" onclick="selectCategory('${c}')">
      ${c === "all" ? "Semua" : c}
    </button>
  `).join("");
}

function selectCategory(cat) {
  selectedCategory = cat;
  renderCategories();
  renderProducts();
}

function renderProducts() {
  const q = document.getElementById("search").value.toLowerCase();
  const grid = document.getElementById("product-grid");
  const filtered = products.filter(p => {
    const matchCat = selectedCategory === "all" || p.category === selectedCategory;
    const matchQuery = p.name.toLowerCase().includes(q) || (p.desc || "").toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:var(--text-muted); padding:32px;">Varian tidak ditemukan.</p>`;
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <article class="product-card">
      <div class="product-card-img-wrap">
        <img src="${p.image}" alt="${p.name}" loading="lazy" />
      </div>
      <div class="product-body">
        <span class="product-tag">${p.category}</span>
        <h3 class="product-title">${p.name}</h3>
        <p class="product-desc">${p.desc || ""}</p>
        <div class="product-meta">Tersedia ${p.stock} cup</div>
        <div class="product-foot">
          <span class="product-price">${rupiah(p.price)}</span>
          <button class="ios-btn ios-btn-primary" style="padding:8px 16px; font-size:0.84rem;" ${p.stock <= 0 ? "disabled" : ""} onclick="addToCart('${p.id}', this)">
            ${p.stock <= 0 ? "Habis" : "+ Tambah"}
          </button>
        </div>
      </div>
    </article>
  `).join("");

  bindInteractiveAnimations();
}

// =========================================================
// BUTTON SPRING, CARD HOVER & FLOATING ANIMATIONS (GSAP + MOTION)
// =========================================================
function bindInteractiveAnimations() {
  if (!window.gsap) return;

  // Stagger entrance untuk product cards
  gsap.fromTo(
    ".product-card",
    { opacity: 0, y: 20, scale: 0.96 },
    { opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.05, ease: "power3.out", clearProps: "transform" }
  );

  // Smooth Card Hover lift
  document.querySelectorAll(".product-card, .bento-card").forEach(card => {
    card.onmouseenter = () => {
      gsap.to(card, { y: -5, borderColor: "rgba(255,255,255,0.24)", duration: 0.28, ease: "power2.out" });
    };
    card.onmouseleave = () => {
      gsap.to(card, { y: 0, borderColor: "rgba(255,255,255,0.11)", duration: 0.28, ease: "power2.out" });
    };
  });

  // Spring Tactile Button Press (iOS Haptic Feel)
  document.querySelectorAll(".ios-btn, .header-cart-pill, .cat-pill").forEach(btn => {
    btn.onpointerdown = () => {
      gsap.to(btn, { scale: 0.93, duration: 0.12, ease: "power2.out" });
    };
    btn.onpointerup = () => {
      gsap.to(btn, { scale: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" });
    };
    btn.onpointerleave = () => {
      gsap.to(btn, { scale: 1, duration: 0.25 });
    };
  });
}

function initFloatingAmbient() {
  if (!window.gsap) return;
  gsap.to(".orb-1", {
    x: 40,
    y: 30,
    duration: 7,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });
  gsap.to(".orb-2", {
    x: -35,
    y: -25,
    duration: 8.5,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });
}

// =========================================================
// CART & SHEET MODAL
// =========================================================
function saveCart() {
  localStorage.setItem("estehh_ios_cart", JSON.stringify(cart));
  updateCartUI();
}

function addToCart(id, btnEl) {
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

  // Spring bounce pada badge keranjang
  if (window.gsap) {
    gsap.fromTo("#open-cart", { scale: 0.9 }, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.45)" });
  }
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
    container.innerHTML = `<p style="color:var(--text-muted); text-align:center; padding:24px 0; font-size:0.9rem;">Keranjang masih kosong. Pilih varian di tab Menu dulu!</p>`;
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item-pill">
      <div>
        <strong style="font-size:0.94rem;">${item.name}</strong>
        <div style="font-size:0.82rem; color:var(--text-secondary);">${rupiah(item.price)}</div>
      </div>
      <div class="qty-pill-group">
        <button class="qty-circle" onclick="updateQty('${item.id}', -1)">-</button>
        <span style="font-weight:700; font-size:0.88rem;">${item.qty}</span>
        <button class="qty-circle" onclick="updateQty('${item.id}', 1)">+</button>
      </div>
    </div>
  `).join("");
}

function openCartSheet() {
  const backdrop = document.getElementById("cart-modal");
  const panel = document.getElementById("ios-sheet-panel");
  backdrop.classList.remove("hidden");
  if (window.gsap) {
    gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.25 });
    gsap.fromTo(panel, { y: 80, scale: 0.96 }, { y: 0, scale: 1, duration: 0.45, ease: "back.out(1.4)" });
  }
}

function closeCartSheet() {
  const backdrop = document.getElementById("cart-modal");
  const panel = document.getElementById("ios-sheet-panel");
  if (window.gsap) {
    gsap.to(panel, {
      y: 60,
      opacity: 0,
      duration: 0.22,
      onComplete: () => {
        backdrop.classList.add("hidden");
        gsap.set(panel, { y: 0, opacity: 1 });
      }
    });
  } else {
    backdrop.classList.add("hidden");
  }
}

async function handleCheckoutWA() {
  if (cart.length === 0) return alert("Keranjang masih kosong.");
  const name = document.getElementById("cust-name").value.trim();
  const phone = document.getElementById("cust-phone").value.trim();
  const address = document.getElementById("cust-address").value.trim();

  if (!name) return alert("Nama penerima wajib diisi.");

  const btn = document.getElementById("btn-order-wa");
  btn.disabled = true;
  btn.textContent = "Menyiapkan Pesanan...";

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
    closeCartSheet();
    window.open(data.waUrl, "_blank");
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Pesan & Konfirmasi WhatsApp";
  }
}

// =========================================================
// INIT
// =========================================================
document.getElementById("search").addEventListener("input", renderProducts);
document.getElementById("open-cart").addEventListener("click", openCartSheet);
document.getElementById("close-cart").addEventListener("click", closeCartSheet);
document.getElementById("cart-modal").addEventListener("click", (e) => {
  if (e.target.id === "cart-modal") closeCartSheet();
});
document.getElementById("btn-order-wa").addEventListener("click", handleCheckoutWA);

window.addEventListener("resize", () => {
  const activeDock = document.querySelector(".dock-item.active");
  if (activeDock) moveDockLiquidPill(activeDock, true);
});

window.addEventListener("DOMContentLoaded", () => {
  const firstDock = document.querySelector(".dock-item.active");
  if (firstDock) moveDockLiquidPill(firstDock, true);
  initFloatingAmbient();
  bindInteractiveAnimations();
});

loadSettings();
loadProducts();
updateCartUI();
