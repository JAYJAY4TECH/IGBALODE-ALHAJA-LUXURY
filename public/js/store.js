// Client-side persistence for cart & wishlist (localStorage).
const CART_KEY = "igbalode_cart_v1";
const WISHLIST_KEY = "igbalode_wishlist_v1";

const Store = {
  // ---------- CART ----------
  getCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  },
  saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    document.dispatchEvent(new CustomEvent("cart:updated"));
  },
  addToCart(product, { size = null, color = null, qty = 1 } = {}) {
    const cart = this.getCart();
    const key = `${product.id}__${size || "na"}__${color || "na"}`;
    const existing = cart.find((i) => i.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        key,
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || null,
        size,
        color,
        qty,
      });
    }
    this.saveCart(cart);
    return cart;
  },
  updateQty(key, qty) {
    const cart = this.getCart();
    const item = cart.find((i) => i.key === key);
    if (!item) return cart;
    item.qty = Math.max(1, qty);
    this.saveCart(cart);
    return cart;
  },
  removeFromCart(key) {
    const cart = this.getCart().filter((i) => i.key !== key);
    this.saveCart(cart);
    return cart;
  },
  clearCart() {
    this.saveCart([]);
  },
  cartCount() {
    return this.getCart().reduce((s, i) => s + i.qty, 0);
  },
  cartSubtotal() {
    return this.getCart().reduce((s, i) => s + i.price * i.qty, 0);
  },

  // ---------- WISHLIST ----------
  getWishlist() {
    try {
      return JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
    } catch {
      return [];
    }
  },
  saveWishlist(list) {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
    document.dispatchEvent(new CustomEvent("wishlist:updated"));
  },
  toggleWishlist(product) {
    const list = this.getWishlist();
    const idx = list.findIndex((i) => i.id === product.id);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      list.push({
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || null,
        category: product.category,
      });
    }
    this.saveWishlist(list);
    return list;
  },
  inWishlist(id) {
    return this.getWishlist().some((i) => i.id === id);
  },
};

window.Store = Store;
