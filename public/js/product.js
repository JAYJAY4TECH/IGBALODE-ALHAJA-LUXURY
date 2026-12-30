(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Shop");
  UI.renderFooter();

  const params = new URLSearchParams(location.search);
  const slug = params.get("slug");

  let all = [];
  let product = null;
  try {
    all = await (await fetch(`${window.CONFIG.apiBase}/api/products`)).json();
    window.__PRODUCTS = all;
    product = all.find((p) => p.slug === slug);
  } catch (e) {
    document.getElementById("productDetail").innerHTML = `<p>Failed to load product.</p>`;
    return;
  }

  if (!product) {
    document.getElementById("productDetail").innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <h3>Product not found</h3>
        <p>This product may no longer be available.</p>
        <a href="/shop.html" class="btn btn-gold">Continue Shopping</a>
      </div>`;
    return;
  }

  document.title = `${product.name} — IGBALODE ALHAJA LUXURY WEARS`;
  const productImages = Array.isArray(product.images) ? product.images.filter(Boolean) : [];

  // Render detail
  const selected = {
    size: product.sizes[0],
    color: product.colors[0],
    qty: 1,
  };

  document.getElementById("productDetail").innerHTML = `
    <div class="reveal">
      <div class="gallery-main">
        ${productImages[0] ? `<img id="galleryMain" src="${productImages[0]}" alt="${product.name}" />` : '<div class="gallery-image-blank" aria-hidden="true"></div>'}
      </div>
      <div class="gallery-thumbs">
        ${productImages
          .map(
            (img, i) => `
          <div class="gallery-thumb ${i === 0 ? "active" : ""}" data-img="${img}">
            <img src="${img}" alt="${product.name} ${i + 1}" />
          </div>`
          )
          .join("")}
      </div>
    </div>
    <div class="detail-info reveal reveal-delay-1">
      <span class="product-cat">${product.category}</span>
      <h1>${product.name}</h1>
      <div class="detail-price">
        <span class="current">${window.CONFIG.formatPrice(product.price)}</span>
        ${product.oldPrice ? `<span class="old">${window.CONFIG.formatPrice(product.oldPrice)}</span>` : ""}
      </div>
      <p class="detail-desc">${product.description}</p>

      <div class="detail-option-label">Size</div>
      <div class="size-options" id="sizes">
        ${product.sizes
          .map(
            (s, i) =>
              `<button class="size-btn ${i === 0 ? "active" : ""}" data-size="${s}">${s}</button>`
          )
          .join("")}
      </div>

      <div class="detail-option-label">Colour</div>
      <div class="color-options" id="colors">
        ${product.colors
          .map(
            (c, i) =>
              `<button class="color-btn ${i === 0 ? "active" : ""}" data-color="${c}">${c}</button>`
          )
          .join("")}
      </div>

      <div class="detail-option-label">Quantity</div>
      <div class="qty-selector">
        <button id="qtyMinus">${Icons.minus}</button>
        <span id="qtyVal">1</span>
        <button id="qtyPlus">${Icons.plus}</button>
      </div>

      <div class="detail-actions">
        <button class="btn btn-dark" id="addToCart">Add to Cart</button>
        <button class="btn btn-gold" id="buyNow">Buy Now</button>
      </div>
      <a href="${window.CONFIG.whatsappLink(`Hello! I'd like to order: ${product.name} (${window.CONFIG.formatPrice(product.price)}).`)}" target="_blank" rel="noopener" class="btn btn-outline btn-block" style="justify-content:center">
        ${Icons.whatsapp} Order via WhatsApp
      </a>
    </div>
  `;

  // Gallery
  document.querySelectorAll(".gallery-thumb").forEach((t) =>
    t.addEventListener("click", () => {
      document.getElementById("galleryMain").src = t.dataset.img;
      document.querySelectorAll(".gallery-thumb").forEach((x) => x.classList.remove("active"));
      t.classList.add("active");
    })
  );

  // Size / color
  document.querySelectorAll("#sizes .size-btn").forEach((b) =>
    b.addEventListener("click", () => {
      document.querySelectorAll("#sizes .size-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      selected.size = b.dataset.size;
    })
  );
  document.querySelectorAll("#colors .color-btn").forEach((b) =>
    b.addEventListener("click", () => {
      document.querySelectorAll("#colors .color-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      selected.color = b.dataset.color;
    })
  );

  // Qty
  document.getElementById("qtyMinus").addEventListener("click", () => {
    selected.qty = Math.max(1, selected.qty - 1);
    document.getElementById("qtyVal").textContent = selected.qty;
  });
  document.getElementById("qtyPlus").addEventListener("click", () => {
    selected.qty = Math.min(99, selected.qty + 1);
    document.getElementById("qtyVal").textContent = selected.qty;
  });

  // Actions
  document.getElementById("addToCart").addEventListener("click", () => {
    Store.addToCart(product, selected);
    UI.toast("Added to cart");
    UI.updateCartCount();
  });
  document.getElementById("buyNow").addEventListener("click", () => {
    Store.addToCart(product, selected);
    UI.updateCartCount();
    window.location.href = "/checkout.html";
  });

  
  const related = all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const relatedFallback = all.filter((p) => p.id !== product.id).slice(0, 4);
  const relatedList = related.length ? related : relatedFallback;
  document.getElementById("related").innerHTML = relatedList.map(UI.productCard).join("");

  UI.bindProductCardEvents();
  UI.observeReveals();
})();
