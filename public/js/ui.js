
const Icons = {
  search: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  heart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  heartFill: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  cart: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`,
  menu: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>`,
  close: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  eye: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  plus: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
  minus: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>`,
  trash: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  check: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
  whatsapp: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>`,
  instagram: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>`,
  facebook: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`,
  tiktok: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.83a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.26z"/></svg>`,
  phone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  mail: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  pin: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  filter: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
  arrow: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`,
  cartEmpty: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>`,
};

function videoSourceType(url) {
  const lower = String(url || "").toLowerCase();
  if (lower.includes(".webm")) return "video/webm";
  if (lower.includes(".mov")) return "video/quicktime";
  if (lower.includes(".mkv")) return "video/x-matroska";
  return "video/mp4";
}

function stockInfo(p) {
  const stock = Number(p.stock || 0);
  if (stock <= 0) return { label: "Out of Stock", cls: "stock-out", disabled: true };
  if (stock < 5) return { label: `Low Stock: ${stock} left`, cls: "stock-low", disabled: false };
  return { label: `In Stock (${stock})`, cls: "stock-in", disabled: false };
}

const UI = {
  renderNavbar(active = "") {
    const links = [
      { href: "/", label: "Home" },
      { href: "/shop", label: "Shop" },
      { href: "/about", label: "About Us" },
      { href: "/contact", label: "Contact" },
      { href: "/track", label: "Track Order" },
    ];
    const linkHtml = links
      .map((l) => `<a href="${l.href}" class="${active === l.label ? "active" : ""}">${l.label}</a>`)
      .join("");

    const nav = `
      <div class="announcement">
        <div class="announcement-track">
          <span>✦ Elegance redefined, Pure sophistication</span>
          <span>✦ New luxury arrivals — shop now</span>
          <span>✦ Elegance redefined, Pure sophistication</span>
          <span>✦ New luxury arrivals — shop now</span>
        </div>
      </div>
      <header class="navbar" id="navbar">
        <div class="container nav-inner">
          <a href="/" class="brand">
            <span class="brand-logo" aria-hidden="true">IA</span>
            <span class="brand-text"><span class="brand-name">IGBALODE ALHAJA</span><span class="brand-tag">LUXURY WEARS</span></span>
          </a>
          <nav class="nav-links">${linkHtml}</nav>
          <div class="nav-actions">
            <a href="/shop" class="icon-btn" aria-label="Search">${Icons.search}</a>
            <a href="/cart" class="icon-btn" aria-label="Cart">
              ${Icons.cart}
              <span class="cart-count hidden" id="cartCount">0</span>
            </a>
            <button class="icon-btn hamburger" id="hamburger" aria-label="Menu">${Icons.menu}</button>
          </div>
        </div>
      </header>
      <div class="mobile-nav" id="mobileNav">
        <div class="mobile-nav-head">
          <div class="brand">
            <span class="brand-logo" aria-hidden="true">IA</span>
            <span class="brand-text"><span class="brand-name">IGBALODE ALHAJA</span><span class="brand-tag">LUXURY WEARS</span></span>
          </div>
          <button class="icon-btn" id="closeNav" style="color:var(--alabaster)">${Icons.close}</button>
        </div>
        <nav class="mobile-nav-links">
          ${links.map((l) => `<a href="${l.href}">${l.label}</a>`).join("")}
          <a href="/track">Track Order</a>
          <a href="https://share.google/COW7aKlgycl7XBoDb" target="_blank" rel="noopener">Visit Our Store</a>
        </nav>
        <div class="mobile-nav-foot">
          <p>Elegance redefined, Pure sophistication.</p>
        </div>
      </div>
    `;
    document.getElementById("nav-root").innerHTML = nav;
    UI.initHeroParallax();

    const navbar = document.getElementById("navbar");
    window.addEventListener("scroll", () => {
      navbar.classList.toggle("scrolled", window.scrollY > 20);
    });

    const mobileNav = document.getElementById("mobileNav");
    document.getElementById("hamburger").addEventListener("click", () => {
      mobileNav.classList.add("open");
      document.body.style.overflow = "hidden";
    });
    document.getElementById("closeNav").addEventListener("click", () => {
      mobileNav.classList.remove("open");
      document.body.style.overflow = "";
    });
    mobileNav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        mobileNav.classList.remove("open");
        document.body.style.overflow = "";
      })
    );

    UI.updateCartCount();
  },

  renderFooter() {
    const c = window.CONFIG;
    const phoneList = Array.isArray(c.phoneList) && c.phoneList.length
      ? c.phoneList
      : String(c.phone || "").split(",").map((phone) => phone.trim()).filter(Boolean);
    const whatsappList = Array.isArray(c.whatsappList) && c.whatsappList.length
      ? c.whatsappList
      : [c.whatsapp];
    const formatPhone = (number) => {
      const digits = String(number).replace(/\D/g, "");
      return digits.replace(/^234(\d{3})(\d{3})(\d{4})$/, "+234 $1 $2 $3");
    };
    const footer = `
      <footer class="footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <div class="brand">
                <span class="brand-logo" aria-hidden="true">IA</span>
                <span class="brand-text"><span class="brand-name">IGBALODE ALHAJA</span><span class="brand-tag">LUXURY WEARS</span></span>
              </div>
              <p>Elegance redefined, Pure sophistication. Luxury fashion crafted for the discerning woman.</p>
              <div class="socials">
                <a href="${c.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${Icons.instagram}</a>
                <a href="${c.facebook}" target="_blank" rel="noopener" aria-label="Facebook">${Icons.facebook}</a>
                <a href="${c.tiktok || "https://www.tiktok.com/@igbalodealhaja"}" target="_blank" rel="noopener" aria-label="TikTok">${Icons.tiktok}</a>
                <a href="${c.whatsappLink("Hello, I'd like to know more about your collections.")}" target="_blank" rel="noopener" aria-label="WhatsApp">${Icons.whatsapp}</a>
              </div>
            </div>
            <div>
              <h4>Shop</h4>
              <ul>
                <li><a href="/shop?category=Luxury%20Abaya">Luxury</a></li>
                <li><a href="/shop?category=Dubai%20Abaya">Dubai</a></li>
                <li><a href="/shop?category=Hijab">Hijab</a></li>
                <li><a href="/shop?category=Turkey%20Wears">Turkish</a></li>
                <li><a href="https://share.google/COW7aKlgycl7XBoDb" target="_blank" rel="noopener">Store Location</a></li>
              </ul>
            </div>
            <div>
              <h4>Company</h4>
              <ul>
                <li><a href="/about">About Us</a></li>
                <li><a href="/contact">Contact</a></li>
                <li><a href="/cart">Cart</a></li>
                <li><a href="/track">Track Order</a></li>
              </ul>
            </div>
            <div>
              <h4>Contact</h4>
              <ul>
                ${phoneList.map((phone) => `<li><a href="tel:+${String(phone).replace(/\D/g, "")}">${formatPhone(phone)}</a></li>`).join("")}
                <li><a href="mailto:${c.email}">${c.email}</a></li>
                ${whatsappList.slice(0, 1).map((number) => `<li><a href="${c.whatsappLink("Hello!", number)}" target="_blank" rel="noopener">WhatsApp: ${formatPhone(number)}</a></li>`).join("")}
                <li>${c.address}</li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© 2027 IGBALODE ALHAJA LUXURY WEARS. All rights reserved.</span>
            <span>Elegance redefined, Pure sophistication.</span>
          </div>
        </div>
      </footer>
    `;
    const el = document.getElementById("footer-root");
    if (el) el.innerHTML = footer;
  },

  updateCartCount() {
    const count = Store.cartCount();
    const el = document.getElementById("cartCount");
    if (!el) return;
    el.textContent = count;
    el.classList.toggle("hidden", count === 0);
    if (count > 0) {
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
      setTimeout(() => el.classList.remove("bump"), 350);
    }
  },

  initHeroParallax() {
    const hero = document.querySelector(".hero");
    const background = hero?.querySelector(".hero-bg");
    if (!hero || !background || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let queued = false;
    const update = () => {
      const progress = Math.min(window.scrollY, hero.offsetHeight);
      background.style.setProperty("--hero-parallax", `${Math.round(progress * 0.045)}px`);
      queued = false;
    };
    window.addEventListener("scroll", () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    update();
  },

  toast(message) {
    let container = document.querySelector(".toast-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `${Icons.check}<span>${message}</span>`;
    container.appendChild(t);
    setTimeout(() => {
      t.classList.add("out");
      setTimeout(() => t.remove(), 400);
    }, 2800);
  },

  observeReveals() {
    const els = document.querySelectorAll(".reveal, .stagger");
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );
    els.forEach((e) => io.observe(e));
  },

productCard(p) {
    const badge = p.badge
      ? `<span class="product-badge ${p.isNew ? "new" : ""}">${p.badge}</span>`
      : "";
    const media = [
      ...(Array.isArray(p.images) ? p.images.filter(Boolean).map((url) => ({ type: "image", url })) : []),
      ...(Array.isArray(p.videos) ? p.videos.filter(Boolean).map((url) => ({ type: "video", url })) : []),
    ];
    const mediaCount = media.length;
    const cover = media[0];
    const imageDots = mediaCount > 1
      ? `<div class="image-dots">${Array.from({ length: Math.min(mediaCount, 4) }).map((_, i) => `<span class="image-dot ${i === 0 ? "active" : ""}"></span>`).join("")}</div>`
      : "";
    const videoIndicator = p.videos && p.videos.length > 0
      ? `<span class="video-indicator" aria-label="${p.videos.length} video(s)">▶</span>`
      : "";
    return `
      <article class="product-card reveal" data-id="${p.id}">
        <div class="product-media">
          ${badge}
          ${videoIndicator}
          <div class="card-media-stage" data-card-id="${p.id}" data-media-index="0">
            ${cover
              ? cover.type === "video"
                ? `<video muted loop playsinline preload="metadata" poster="${p.images?.find(Boolean) || ""}" style="pointer-events:none"><source src="${cover.url}" type="${videoSourceType(cover.url)}"></video>`
                : `<a href="/product?slug=${p.slug}"><img src="${cover.url}" alt="${p.name}" loading="lazy" decoding="async" width="600" height="750" /></a>`
              : ""}
          </div>
          ${mediaCount > 1 ? `
            <button type="button" class="card-media-arrow card-media-prev" data-card-id="${p.id}" aria-label="Previous media">‹</button>
            <button type="button" class="card-media-arrow card-media-next" data-card-id="${p.id}" aria-label="Next media">›</button>
            <span class="card-media-counter" data-card-id="${p.id}">1/${mediaCount}</span>
          ` : ""}
          ${imageDots}
          <div class="product-actions">
            <button class="product-action-btn quickview-btn" data-id="${p.id}" aria-label="Quick view">
              ${Icons.eye}
            </button>
          </div>
        </div>
<div class="product-info">
          <span class="product-cat">${p.category}</span>
          <a href="/product?slug=${p.slug}"><h3 class="product-name">${p.name}</h3></a>
          <div class="product-price-row">
            <span class="product-price">${window.CONFIG.formatPrice(p.price)}</span>
            ${p.oldPrice ? `<span class="product-old">${window.CONFIG.formatPrice(p.oldPrice)}</span>` : ""}
          </div>
          <span class="product-stock ${stockInfo(p).cls}">${stockInfo(p).label}</span>
          <div class="product-add">
            <button class="btn btn-dark add-to-cart-btn" data-id="${p.id}" ${stockInfo(p).disabled ? "disabled" : ""}>Add to Cart</button>
          </div>
        </div>
      </article>
    `;
  },

  bindProductCardEvents() {
    if ("IntersectionObserver" in window) {
      if (window.__cardVideoObserver) window.__cardVideoObserver.disconnect();
      const videoObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) video.play().catch(() => {});
          else {
            video.pause();
            try { video.currentTime = 0; } catch (_) {}
          }
        });
      }, { rootMargin: "200px 0px", threshold: 0.15 });
      window.__cardVideoObserver = videoObserver;
      document.querySelectorAll(".card-media-stage video").forEach((video) => videoObserver.observe(video));
    } else {
      document.querySelectorAll(".card-media-stage video").forEach((video) => video.pause());
    }
    if (window.__productCardEventsBound) return;
    window.__productCardEventsBound = true;
    document.addEventListener("click", (e) => {
      const cardArrow = e.target.closest(".card-media-arrow");
      if (cardArrow) {
        e.preventDefault();
        e.stopPropagation();
        const card = cardArrow.closest(".product-card");
        const product = window.__PRODUCTS?.find((p) => p.id === card?.dataset.id);
        if (!product) return;
        const media = [
          ...(Array.isArray(product.images) ? product.images.filter(Boolean).map((url) => ({ type: "image", url })) : []),
          ...(Array.isArray(product.videos) ? product.videos.filter(Boolean).map((url) => ({ type: "video", url })) : []),
        ];
        if (media.length < 2) return;
        const stage = card.querySelector(".card-media-stage");
        const current = Number(stage.dataset.mediaIndex || 0);
        const direction = cardArrow.classList.contains("card-media-next") ? 1 : -1;
        const next = (current + direction + media.length) % media.length;
        stage.dataset.mediaIndex = String(next);
        stage.querySelectorAll("video").forEach((video) => video.pause());
        const item = media[next];
        stage.innerHTML = item.type === "video"
          ? `<video muted loop playsinline preload="metadata" poster="${product.images?.find(Boolean) || ""}" style="pointer-events:none"><source src="${item.url}" type="${videoSourceType(item.url)}"></video>`
          : `<a href="/product?slug=${product.slug}"><img src="${item.url}" alt="${product.name}" loading="lazy" decoding="async" width="600" height="750" /></a>`;
        const counter = card.querySelector(".card-media-counter");
        if (counter) counter.textContent = `${next + 1}/${media.length}`;
        card.querySelectorAll(".image-dot").forEach((dot, i) => dot.classList.toggle("active", i === next));
        const nextVideo = stage.querySelector("video");
        if (nextVideo) {
          window.__cardVideoObserver?.observe(nextVideo);
        }
        return;
      }
      const addBtn = e.target.closest(".add-to-cart-btn");
      if (addBtn) {
        e.preventDefault();
        addBtn.classList.add("pressed");
        setTimeout(() => addBtn.classList.remove("pressed"), 140);
        const id = addBtn.dataset.id;
        const product = window.__PRODUCTS?.find((p) => p.id === id);
        if (!product) return;
        Store.addToCart(product, {
          size: product.sizes?.[0] || null,
          color: product.colors?.[0] || null,
          qty: 1,
        });
        addBtn.classList.remove("cart-added");
        void addBtn.offsetWidth;
        addBtn.classList.add("cart-added");
        UI.toast("Added to cart");
        UI.updateCartCount();
      }
    });
  },
};

document.addEventListener("cart:updated", () => UI.updateCartCount());

window.UI = UI;
window.Icons = Icons;
