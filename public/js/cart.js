(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Cart");
  UI.renderFooter();

  const DELIVERY_FEE = 0;

  let productsById = {};
  try {
    const pr = await fetch(`${window.CONFIG.apiBase}/api/products`);
    if (pr.ok) productsById = Object.fromEntries((await pr.json()).map((p) => [p.id, p]));
  } catch (e) {}

  function stockOf(item) {
    const p = productsById[item.id];
    return Number(p?.stock || 0);
  }

  function render() {
    const cart = Store.getCart();
    const itemsEl = document.getElementById("cartItems");
    const summaryEl = document.getElementById("orderSummary");

    if (!cart.length) {
      document.getElementById("cartLayout").innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          ${Icons.cartEmpty}
          <h3>Your cart is empty</h3>
          <p>Discover our luxury collection and find something you love.</p>
          <a href="/shop" class="btn btn-gold">Continue Shopping</a>
        </div>`;
      return;
    }

    itemsEl.innerHTML = `
      <div class="cart-items">
        ${cart
          .map(
            (item) => `
          <div class="cart-item" data-key="${item.key}">
            <div class="cart-item-media">
              ${item.image ? `<a href="/product?slug=${item.slug}"><img src="${item.image}" alt="${item.name}" /></a>` : ""}
            </div>
            <div class="cart-item-info">
              <h3><a href="/product?slug=${item.slug}">${item.name}</a></h3>
              <p class="meta">${item.size ? "Size: " + item.size : ""}${item.color ? " · " + item.color : ""}</p>
              <span class="cart-item-price">${window.CONFIG.formatPrice(item.price)}</span>
              <p style="font-size:0.75rem;color:#8a6d2b;margin:0.25rem 0 0">${
                stockOf(item) <= 0
                  ? "Out of stock"
                  : item.qty >= stockOf(item)
                    ? `Only ${stockOf(item)} available`
                    : `${stockOf(item)} in stock`
              }</p>
            </div>
            <div class="cart-item-controls">
              <div class="qty-selector">
                <button class="qty-dec" data-key="${item.key}">${Icons.minus}</button>
                <span>${item.qty}</span>
                <button class="qty-inc" data-key="${item.key}">${Icons.plus}</button>
              </div>
              <button class="remove-btn" data-key="${item.key}">${Icons.trash} Remove</button>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;

    const subtotal = Store.cartSubtotal();
    const delivery = DELIVERY_FEE;
    const total = subtotal;

    summaryEl.innerHTML = `
      <h3>Order Summary</h3>
      <div class="summary-row"><span>Subtotal</span><span>${window.CONFIG.formatPrice(subtotal)}</span></div>
      <div class="summary-row total"><span>Total</span><span>${window.CONFIG.formatPrice(total)}</span></div>
      <a href="/checkout" class="btn btn-gold btn-block" style="margin-top:1.25rem;justify-content:center">Proceed to Checkout</a>
      <a href="/shop" class="btn btn-outline btn-block" style="margin-top:0.75rem;justify-content:center">Continue Shopping</a>
    `;

    
    itemsEl.querySelectorAll(".qty-inc").forEach((b) =>
      b.addEventListener("click", () => {
        const item = Store.getCart().find((i) => i.key === b.dataset.key);
        const stock = stockOf(item);
        if (item.qty >= stock) {
          UI.toast(`Only ${stock} available`);
          return;
        }
        Store.updateQty(b.dataset.key, item.qty + 1);
        render();
      })
    );
    itemsEl.querySelectorAll(".qty-dec").forEach((b) =>
      b.addEventListener("click", () => {
        const item = Store.getCart().find((i) => i.key === b.dataset.key);
        Store.updateQty(b.dataset.key, item.qty - 1);
        render();
      })
    );
    itemsEl.querySelectorAll(".remove-btn").forEach((b) =>
      b.addEventListener("click", () => {
        Store.removeFromCart(b.dataset.key);
        UI.toast("Removed from cart");
        render();
      })
    );

    UI.updateCartCount();
  }

  document.addEventListener("cart:updated", render);
  render();
})();
