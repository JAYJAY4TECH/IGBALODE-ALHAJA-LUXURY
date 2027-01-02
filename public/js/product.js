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
        <a href="/shop" class="btn btn-gold">Continue Shopping</a>
      </div>`;
    return;
  }

  document.title = `${product.name} — IGBALODE ALHAJA LUXURY WEARS`;
  const productImages = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const productVideos = Array.isArray(product.videos) ? product.videos.filter(Boolean) : [];
  const media = [
    ...productImages.map((url) => ({ type: "image", url })),
    ...productVideos.map((url) => ({ type: "video", url })),
  ];

  
  const stock = Number(product.stock || 0);
  const stockInfo = stock <= 0
    ? { label: "Out of Stock", cls: "stock-out" }
    : stock < 5
      ? { label: `Low Stock: ${stock} left`, cls: "stock-low" }
      : { label: `In Stock (${stock})`, cls: "stock-in" };
  const selected = {
    size: product.sizes[0],
    color: product.colors[0],
    qty: 1,
  };

  document.getElementById("productDetail").innerHTML = `
    <div class="reveal">
      <div class="gallery-main">
        <div id="galleryStage" class="gallery-stage"></div>
      </div>
      <div class="gallery-thumbs">
        ${media
          .map(
            (item, i) => `
          <div class="gallery-thumb ${i === 0 ? "active" : ""}" data-media-index="${i}">
            ${item.type === "image"
              ? `<img src="${item.url}" alt="${product.name} ${i + 1}" />`
              : `<video src="${item.url}" muted preload="metadata"></video><span class="play-overlay">▶</span>`}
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
      <div style="margin:0.75rem 0"><span class="product-stock ${stockInfo.cls}">${stockInfo.label}</span>${stock < 5 && stock > 0 ? `<span style="font-size:0.8rem;color:#8a6d2b;margin-left:0.5rem">Only ${stock} left</span>` : ""}</div>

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
        <button class="btn btn-dark" id="addToCart" ${stock <= 0 ? "disabled" : ""}>Add to Cart</button>
        <button class="btn btn-gold" id="buyNow" ${stock <= 0 ? "disabled" : ""}>Buy Now</button>
      </div>
      <a href="${window.CONFIG.whatsappLink(`Hello! I'd like to order: ${product.name} (${window.CONFIG.formatPrice(product.price)}).`)}" target="_blank" rel="noopener" class="btn btn-outline btn-block" style="justify-content:center">
        ${Icons.whatsapp} Order via WhatsApp
      </a>
    </div>
  `;

  // Gallery
  const galleryStage = document.getElementById("galleryStage");
  let mediaIndex = 0;
  let swipeStartX = null;

  function renderMedia(index) {
    if (!media.length) {
      galleryStage.innerHTML = '<div class="gallery-image-blank" aria-hidden="true"></div>';
      return;
    }
    galleryStage.querySelectorAll("video").forEach((video) => video.pause());
    mediaIndex = (index + media.length) % media.length;
    const item = media[mediaIndex];
    galleryStage.innerHTML = `
      ${item.type === "image"
        ? `<img id="galleryMain" src="${item.url}" alt="${product.name}" />`
        : `<video id="galleryVideo" src="${item.url}" muted loop autoplay playsinline preload="metadata" style="pointer-events:none"></video><span class="video-badge">▶ Video</span>`}
      ${media.length > 1 ? `
        <button type="button" class="media-arrow prev" aria-label="Previous media">‹</button>
        <button type="button" class="media-arrow next" aria-label="Next media">›</button>
        <span class="media-counter">${mediaIndex + 1} / ${media.length}</span>
        <div class="media-dots">
          ${media.map((_, i) => `<button type="button" class="media-dot ${i === mediaIndex ? "active" : ""}" data-media-dot="${i}" aria-label="Go to media ${i + 1}"></button>`).join("")}
        </div>
      ` : ""}
    `;
    document.querySelectorAll(".gallery-thumb").forEach((thumb, i) =>
      thumb.classList.toggle("active", i === mediaIndex)
    );
    galleryStage.querySelector(".media-arrow.prev")?.addEventListener("click", () => renderMedia(mediaIndex - 1));
    galleryStage.querySelector(".media-arrow.next")?.addEventListener("click", () => renderMedia(mediaIndex + 1));
    galleryStage.querySelectorAll(".media-dot").forEach((dot) =>
      dot.addEventListener("click", () => renderMedia(Number(dot.dataset.mediaDot)))
    );
    galleryStage.querySelector("video")?.play().catch(() => {});
  }

  renderMedia(0);
  document.querySelectorAll(".gallery-thumb").forEach((thumb) =>
    thumb.addEventListener("click", () => renderMedia(Number(thumb.dataset.mediaIndex)))
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") renderMedia(mediaIndex - 1);
    if (e.key === "ArrowRight") renderMedia(mediaIndex + 1);
  });
  galleryStage.addEventListener("pointerdown", (e) => { swipeStartX = e.clientX; });
  galleryStage.addEventListener("pointermove", (e) => {
    if (swipeStartX === null) return;
  });
  galleryStage.addEventListener("pointerup", (e) => {
    if (swipeStartX === null) return;
    const distance = e.clientX - swipeStartX;
    swipeStartX = null;
    if (distance <= -40) renderMedia(mediaIndex + 1);
    if (distance >= 40) renderMedia(mediaIndex - 1);
  });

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
    selected.qty = Math.min(Math.max(1, stock), selected.qty + 1);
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
    window.location.href = "/checkout";
  });

  
  const related = all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);
  const relatedFallback = all.filter((p) => p.id !== product.id).slice(0, 4);
  const relatedList = related.length ? related : relatedFallback;
  document.getElementById("related").innerHTML = relatedList.map(UI.productCard).join("");

  UI.bindProductCardEvents();
  UI.observeReveals();
})();
