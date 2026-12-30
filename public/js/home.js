(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Home");
  UI.renderFooter();
  UI.bindProductCardEvents();

  // Fetch products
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

  // Categories
  const categories = [
    { name: "Luxury Abaya", image: "" },
    { name: "Dubai Abaya", image: "" },
    { name: "Hijab", image: "" },
    { name: "Turkey Wears", image: "" },
  ];
  document.getElementById("categories").innerHTML = categories
    .map(
      (c, i) => `
      <a href="/shop.html?category=${encodeURIComponent(c.name)}" class="cat-card reveal reveal-delay-${i + 1}">
        <img src="${c.image}" alt="${c.name}" loading="lazy" />
        <div class="cat-card-label">
          <h3>${c.name}</h3>
          <span>Explore →</span>
        </div>
      </a>`
    )
    .join("");
  document.getElementById("categories").classList.add("stagger");

  UI.observeReveals();

  // Newsletter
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
