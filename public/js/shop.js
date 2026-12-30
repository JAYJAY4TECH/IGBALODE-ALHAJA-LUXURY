(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Shop");
  UI.renderFooter();
  UI.bindProductCardEvents();

  let products = [];
  try {
    const res = await fetch(`${window.CONFIG.apiBase}/api/products`);
    products = await res.json();
    window.__PRODUCTS = products;
  } catch (e) {
    document.getElementById("productGrid").innerHTML = `<p>Failed to load products.</p>`;
    return;
  }

  // --- URL params ---
  const params = new URLSearchParams(location.search);
  const initialCategory = params.get("category") || "";

  // --- State ---
  const state = {
    search: "",
    categories: initialCategory ? [initialCategory] : [],
    price: "all",
    sort: "newest",
  };

  // --- Categories list ---
  const categories = [...new Set(products.map((p) => p.category))];
  document.getElementById("categoryFilters").innerHTML = categories
    .map(
      (c) =>
        `<label><input type="checkbox" value="${c}" ${
          state.categories.includes(c) ? "checked" : ""
        } /><span>${c}</span></label>`
    )
    .join("");

  document.getElementById("categoryFilters").addEventListener("change", (e) => {
    const val = e.target.value;
    if (e.target.checked) state.categories.push(val);
    else state.categories = state.categories.filter((c) => c !== val);
    render();
  });

  document.querySelectorAll('input[name="price"]').forEach((r) =>
    r.addEventListener("change", (e) => {
      state.price = e.target.value;
      render();
    })
  );

  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.search = e.target.value.toLowerCase();
    render();
  });

  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sort = e.target.value;
    render();
  });

  document.getElementById("clearFilters").addEventListener("click", () => {
    state.search = "";
    state.categories = [];
    state.price = "all";
    state.sort = "newest";
    document.getElementById("searchInput").value = "";
    document.querySelectorAll("#categoryFilters input").forEach((i) => (i.checked = false));
    document.querySelector('input[name="price"][value="all"]').checked = true;
    document.getElementById("sortSelect").value = "newest";
    render();
  });

  // Mobile filter toggle
  const filters = document.getElementById("filters");
  document.getElementById("mobileFilterBtn").addEventListener("click", () => {
    filters.classList.add("mobile-open");
  });
  document.getElementById("closeFilters").addEventListener("click", () => {
    filters.classList.remove("mobile-open");
  });
  document.addEventListener("click", (e) => {
    if (
      filters.classList.contains("mobile-open") &&
      !filters.contains(e.target) &&
      e.target.id !== "mobileFilterBtn"
    ) {
      filters.classList.remove("mobile-open");
    }
  });

  // Quick view
  const quickView = document.getElementById("quickView");
  const qvImage = document.getElementById("qvImage");
  const qvBody = document.getElementById("qvBody");

  document.addEventListener("click", (e) => {
    const qvBtn = e.target.closest(".quickview-btn");
    if (!qvBtn) return;
    const product = products.find((p) => p.id === qvBtn.dataset.id);
    if (!product) return;
    openQuickView(product);
  });

  function openQuickView(p) {
    qvImage.onerror = null;
    if (p.images?.[0]) {
      qvImage.src = p.images[0];
      qvImage.hidden = false;
    } else {
      qvImage.removeAttribute("src");
      qvImage.hidden = true;
    }
    qvImage.alt = p.name;
    qvBody.innerHTML = `
      <span class="product-cat">${p.category}</span>
      <h2 style="font-size:1.6rem;margin-bottom:0.75rem">${p.name}</h2>
      <div class="detail-price">
        <span class="current">${window.CONFIG.formatPrice(p.price)}</span>
        ${p.oldPrice ? `<span class="old">${window.CONFIG.formatPrice(p.oldPrice)}</span>` : ""}
      </div>
      <p class="detail-desc">${p.description}</p>
      <div class="detail-option-label">Size</div>
      <div class="size-options" id="qvSizes">
        ${p.sizes.map((s, i) => `<button class="size-btn ${i === 0 ? "active" : ""}" data-size="${s}">${s}</button>`).join("")}
      </div>
      <div class="detail-option-label">Colour</div>
      <div class="color-options" id="qvColors">
        ${p.colors.map((c, i) => `<button class="color-btn ${i === 0 ? "active" : ""}" data-color="${c}">${c}</button>`).join("")}
      </div>
      <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-top:auto">
        <button class="btn btn-gold" id="qvAdd">Add to Cart</button>
        <a href="/product.html?slug=${p.slug}" class="btn btn-outline">View Details</a>
      </div>
    `;
    // Option toggle
    qvBody.querySelectorAll(".size-btn").forEach((b) =>
      b.addEventListener("click", () => {
        qvBody.querySelectorAll(".size-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
      })
    );
    qvBody.querySelectorAll(".color-btn").forEach((b) =>
      b.addEventListener("click", () => {
        qvBody.querySelectorAll(".color-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
      })
    );
    qvBody.querySelector("#qvAdd").addEventListener("click", () => {
      const size = qvBody.querySelector(".size-btn.active")?.dataset.size || null;
      const color = qvBody.querySelector(".color-btn.active")?.dataset.color || null;
      Store.addToCart(p, { size, color, qty: 1 });
      UI.toast("Added to cart");
      UI.updateCartCount();
      quickView.classList.remove("open");
      document.body.style.overflow = "";
    });
    quickView.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  document.getElementById("quickViewClose").addEventListener("click", () => {
    quickView.classList.remove("open");
    document.body.style.overflow = "";
  });
  quickView.addEventListener("click", (e) => {
    if (e.target === quickView) {
      quickView.classList.remove("open");
      document.body.style.overflow = "";
    }
  });

  // --- Filtering ---
  function applyFilters() {
    let list = [...products];
    if (state.search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(state.search) ||
          p.description.toLowerCase().includes(state.search) ||
          p.category.toLowerCase().includes(state.search)
      );
    }
    if (state.categories.length) {
      list = list.filter((p) => state.categories.includes(p.category));
    }
    if (state.price !== "all") {
      const [min, max] = state.price.split("-").map(Number);
      list = list.filter((p) => p.price >= min && p.price <= max);
    }
    // Sort
    if (state.sort === "price-asc") list.sort((a, b) => a.price - b.price);
    else if (state.sort === "price-desc") list.sort((a, b) => b.price - a.price);
    else if (state.sort === "newest") list.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    return list;
  }

  function render() {
    const list = applyFilters();
    document.getElementById("resultCount").textContent = `${list.length} product${list.length !== 1 ? "s" : ""} found`;
    const grid = document.getElementById("productGrid");
    if (!list.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          ${Icons.cartEmpty}
          <h3>No products match your filters</h3>
          <p>Try adjusting your search or filters.</p>
        </div>`;
      return;
    }
    grid.innerHTML = list.map(UI.productCard).join("");
    grid.classList.remove("stagger");
    void grid.offsetWidth;
    grid.classList.add("stagger");
    UI.observeReveals();
  }

  render();
})();
