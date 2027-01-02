(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Home");
  UI.renderFooter();
  UI.bindProductCardEvents();

  
  let products = [];
  try {
    const res = await fetch(`${window.CONFIG.apiBase}/api/products`);
    if (!res.ok) throw new Error("Product request failed");
    const result = await res.json();
    if (!Array.isArray(result)) throw new Error("Product response was invalid");
    products = result;
    window.__PRODUCTS = products;
  } catch {
    UI.toast("Products could not be loaded. Please refresh the page.");
  }

  
const categories = [
    { label: "Luxury", query: "Luxury Abaya", img: "/images/luxury.jpeg" },
    { label: "Dubai", query: "Dubai Abaya", img: "/images/dubai.jpeg" },
    { label: "Hijab", query: "Hijab", img: "/images/hijab.jpeg" },
    { label: "Turkish", query: "Turkey Wears", img: "/images/turkish.jpeg" },
  ];
  document.getElementById("categories").innerHTML = categories
    .map(
      (c, i) => `
      <a href="/shop?category=${encodeURIComponent(c.query)}" class="cat-card reveal reveal-delay-${i + 1}">
        <img src="${c.img}" alt="${c.label}" loading="lazy" />
        <div class="cat-card-label">
          <h3>${c.label}</h3>
          <span>Explore →</span>
        </div>
      </a>`
    )
    .join("");
  document.getElementById("categories").classList.add("stagger");

  UI.observeReveals();

  
  document.getElementById("newsletterForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = e.target.email.value.trim();
    try {
      const res = await fetch(`${window.CONFIG.apiBase}/api/newsletter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      UI.toast("Welcome to the luxury circle!");
      e.target.reset();
    } catch (err) {
      UI.toast(err.message || "Something went wrong");
    }
  });
})();
