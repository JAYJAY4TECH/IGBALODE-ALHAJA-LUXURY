(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Checkout");
  UI.renderFooter();

  const DELIVERY_FEE = 0;

  function renderSummary() {
    const cart = Store.getCart();
    const summaryEl = document.getElementById("checkoutSummary");

    if (!cart.length) {
      summaryEl.innerHTML = `
        <h3>Your cart is empty</h3>
        <p style="color:#8a8378;font-size:0.88rem;margin-bottom:1rem">Add items to proceed to checkout.</p>
        <a href="/shop" class="btn btn-gold btn-block" style="justify-content:center">Shop Now</a>`;
      return;
    }

    const subtotal = Store.cartSubtotal();
    const delivery = DELIVERY_FEE;
    const total = subtotal;

    summaryEl.innerHTML = `
      <h3>Order Summary</h3>
      <div style="margin-bottom:1rem">
        ${cart
          .map(
            (i) => `
          <div class="summary-row" style="padding:0.4rem 0">
            <span>${i.name} <em style="color:#8a8378;font-style:normal">× ${i.qty}</em></span>
            <span>${window.CONFIG.formatPrice(i.price * i.qty)}</span>
          </div>`
          )
          .join("")}
      </div>
      <div class="summary-row"><span>Subtotal</span><span>${window.CONFIG.formatPrice(subtotal)}</span></div>
      <div class="summary-row total"><span>Total</span><span>${window.CONFIG.formatPrice(total)}</span></div>
    `;
    return { cart, subtotal, delivery, total };
  }

  renderSummary();

  document.querySelectorAll(".payment-method").forEach((m) =>
    m.addEventListener("click", () => {
      document.querySelectorAll(".payment-method").forEach((x) => x.classList.remove("selected"));
      m.classList.add("selected");
      m.querySelector("input").checked = true;
    })
  );

  function validateField(field) {
    const el = field.querySelector("input, select, textarea");
    if (!el) return true;
    let valid = true;
    if (el.hasAttribute("required")) valid = el.value.trim() !== "";
    if (valid && el.type === "email") valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
    if (valid && el.type === "tel") valid = /^[0-9+\s-]{7,15}$/.test(el.value.trim());
    field.classList.toggle("invalid", !valid);
    return valid;
  }

  function validateForm(form) {
    const fields = form.querySelectorAll(".form-field");
    let allValid = true;
    fields.forEach((field) => { if (!validateField(field)) allValid = false; });
    return allValid;
  }

  const form = document.getElementById("checkoutForm");
  const paymentStep = document.getElementById("paymentStep");
  const continueBtn = document.getElementById("continueBtn");
  const confirmBtn = document.getElementById("confirmBtn");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm(form)) { UI.toast("Please check the highlighted fields"); return; }

    paymentStep.classList.remove("hidden");
    requestAnimationFrame(() => paymentStep.classList.add("in"));
    continueBtn.style.display = "none";
    confirmBtn.style.display = "inline-flex";
  });

  async function placeOrder(payment) {
    const data = {
      fullName: form.fullName.value.trim(),
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
      state: form.state.value,
      city: form.city.value.trim(),
      address: form.address.value.trim(),
      notes: form.notes.value.trim(),
      payment: "banktransfer",
    };

const cart = Store.getCart();
    if (!cart.length) { UI.toast("Your cart is empty"); return; }

    let productsById = {};
    try {
      const pr = await fetch(`${window.CONFIG.apiBase}/api/products`);
      if (pr.ok) productsById = Object.fromEntries((await pr.json()).map((p) => [p.id, p]));
    } catch (e) {}
    for (const item of cart) {
      const stock = Number(productsById[item.id]?.stock || 0);
      if (stock <= 0) {
        UI.toast(`${item.name} is out of stock`);
        return;
      }
      if (item.qty > stock) {
        UI.toast(`Only ${stock} available for ${item.name}`);
        return;
      }
    }

    const subtotal = Store.cartSubtotal();
    const delivery = DELIVERY_FEE;
    const total = subtotal;

    
    let orderCode = null;
    try {
      const res = await fetch(`${window.CONFIG.apiBase}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            fullName: data.fullName,
            phone: data.phone,
            email: data.email,
            state: data.state,
            city: data.city,
            address: data.address,
            notes: data.notes,
          },
          items: cart,
          subtotal,
          delivery,
          total,
          payment: data.payment,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save order");
      orderCode = json.code;
    } catch (err) {
      UI.toast("Could not save order");
      return;
    }

    const bank = window.CONFIG.bank || {};
    const proofMessage =
      `Hello, I've made the bank transfer for order ${orderCode}.\n` +
      `Amount: ${window.CONFIG.formatPrice(total)}\n` +
      `Bank: ${bank.name || "UBA"}\n` +
      `Account Number: ${bank.accountNumber || "2298410211"}\n` +
      `Account Name: ${bank.accountName || "Olukunle Oluronke F."}\n` +
      `Sender name: ${data.fullName}\n` +
      `Please confirm.`;
    const whatsappUrl = window.CONFIG.whatsappLink(proofMessage);

    showConfirmation(orderCode, total, whatsappUrl);
    Store.clearCart();
    UI.updateCartCount();
  }

  confirmBtn.addEventListener("click", async () => {
    if (confirmBtn.disabled) return;

    const selectedPayment = form.querySelector('input[name="payment"]:checked');
    if (!selectedPayment) { UI.toast("Please choose a payment method"); return; }
    if (!validateForm(form)) { UI.toast("Please check the highlighted fields"); return; }

    confirmBtn.disabled = true;
    try {
      await placeOrder(selectedPayment.value);
    } finally {
      confirmBtn.disabled = false;
    }
  });

  function showConfirmation(code, total, whatsappUrl) {
    const layout = document.querySelector(".checkout-layout");
    const bank = window.CONFIG.bank || {};
    const bankCard = `
      <div style="margin:0 0 1.25rem;text-align:left;background:#f7f3ec;border-radius:12px;padding:1.5rem;border:1px solid #ede6da">
        <h4 style="font-size:0.78rem;letter-spacing:0.15em;text-transform:uppercase;color:#8a6d2b;margin-bottom:0.75rem">Bank Transfer Details</h4>
        <p style="margin-bottom:0.5rem">Bank: <strong>${bank.name || "UBA"}</strong></p>
        <p style="margin-bottom:0.5rem">Account Number: <span class="bank-number">${bank.accountNumber || "2298410211"}</span>
          <button type="button" class="copy-btn" id="copyBankNumber">Copy account number</button>
        </p>
        <p style="margin-bottom:0.5rem">Account Name: <strong>${bank.accountName || "Olukunle Oluronke F."}</strong></p>
        <p>Amount: <strong>${window.CONFIG.formatPrice(total)}</strong></p>
        <p style="font-size:0.8rem;color:#8a8378;margin-top:1rem">
          Transfer the amount to the account above, then send your payment proof to us on WhatsApp to confirm your order.
        </p>
      </div>
    `;
    layout.innerHTML = `
      <div class="form-card" style="grid-column:1/-1;text-align:center;max-width:560px;margin:0 auto">
        <div style="font-size:3rem;margin-bottom:1rem">✓</div>
        <h3>Order Received!</h3>
        ${bankCard}
        <p style="font-size:0.95rem;color:#5a544b;margin:0 0 1rem;font-weight:600">We will confirm your order soon.</p>
        <p style="color:#5a544b;margin-bottom:1.25rem">Your tracking code is:</p>
        <div style="font-size:1.6rem;font-family:'Playfair Display',serif;font-weight:700;letter-spacing:0.15em;color:var(--gold-dark);margin-bottom:1.5rem">${code}</div>
        <p style="font-size:0.85rem;color:#8a8378;margin-bottom:1.5rem">Total: <strong>${window.CONFIG.formatPrice(total)}</strong></p>
        <div style="display:flex;flex-direction:column;gap:0.75rem">
          <a href="/track?code=${code}" class="btn btn-gold" style="justify-content:center">Track Your Order</a>
          <a href="${whatsappUrl}" target="_blank" rel="noopener" class="btn btn-outline" style="justify-content:center">Send Payment Proof on WhatsApp</a>
          <a href="/shop" class="btn btn-outline" style="justify-content:center">Continue Shopping</a>
        </div>
        <p style="font-size:0.75rem;color:#8a8378;margin-top:1.5rem">Save your tracking code to check status anytime.</p>
      </div>
    `;
    document.getElementById("copyBankNumber")?.addEventListener("click", async () => {
      const number = bank.accountNumber || "2298410211";
      try {
        await navigator.clipboard.writeText(number);
        UI.toast("Account number copied");
      } catch {
        UI.toast("Could not copy account number");
      }
    });
  }
})();
