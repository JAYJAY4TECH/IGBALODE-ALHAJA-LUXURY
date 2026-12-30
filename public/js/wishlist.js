(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Wishlist");
  UI.renderFooter();
  const grid = document.getElementById("wishlistGrid");
  let products = [];
  try {
    const response = await fetch(`${window.CONFIG.apiBase}/api/products`);
    if (!response.ok) throw new Error("Could not load products");
    products = await response.json();
  } catch {
    grid.innerHTML = '<p>Wishlist products could not be loaded. Please refresh.</p>';
    return;
  }
  window.__PRODUCTS = products;
  function render() {
    const ids = new Set(Store.getWishlist().map((item) => item.id));
    const items = products.filter((product) => ids.has(product.id));
    grid.innerHTML = items.length ? items.map(UI.productCard).join("") : '<div class="empty-state" style="grid-column:1/-1"><h2>Your wishlist is empty</h2><p>Save pieces you love while browsing the collection.</p><a class="btn btn-gold" href="/shop.html">Explore the collection</a></div>';
    UI.observeReveals();
  }
  UI.bindProductCardEvents();
  document.addEventListener("wishlist:updated", render);
  render();
})();
