(async function () {
      await window.CONFIG.load();
      UI.renderNavbar("");
      UI.renderFooter();

      const params = new URLSearchParams(location.search);
      const preset = params.get("code");
      if (preset) {
        document.getElementById("code").value = preset;
        lookup(preset);
      }

      document.getElementById("trackForm").addEventListener("submit", (e) => {
        e.preventDefault();
        lookup(document.getElementById("code").value.trim());
      });

      async function lookup(code) {
        const el = document.getElementById("trackResult");
        el.innerHTML = `<div class="loader"><div class="spinner"></div></div>`;
        try {
          const res = await fetch(`${window.CONFIG.apiBase}/api/orders/track/${encodeURIComponent(code)}`);
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Order not found");
          renderResult(el, data);
        } catch (err) {
          el.innerHTML = `<div class="empty-state" style="padding:2rem"><h3>Order not found</h3><p>${err.message}</p></div>`;
        }
      }

      function renderResult(el, o) {
        const statuses = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];
        const currentIdx = statuses.indexOf(o.status);
        el.innerHTML = `
          <div class="form-card">
            <h3>Order ${o.code}</h3>
            <p style="font-size:0.85rem;color:#8a8378;margin-bottom:1.25rem">Placed ${new Date(o.createdAt).toLocaleString()}</p>
            <div style="display:flex;justify-content:space-between;margin-bottom:1.5rem;position:relative">
              ${statuses.map((s, i) => `
                <div style="flex:1;text-align:center;position:relative">
                  <div style="width:28px;height:28px;border-radius:50%;margin:0 auto 0.5rem;background:${i <= currentIdx ? 'var(--gold)' : '#ede6da'};color:${i <= currentIdx ? '#0a0a0a' : '#8a8378'};display:grid;place-items:center;font-size:0.7rem;font-weight:700">${i + 1}</div>
                  <span style="font-size:0.68rem;letter-spacing:0.08em;text-transform:uppercase;color:${i <= currentIdx ? 'var(--gold-dark)' : '#8a8378'}">${s}</span>
                </div>
              `).join("")}
            </div>
            ${o.status === "Cancelled" ? `<p style="color:#c0392b;font-weight:600;margin-bottom:1rem">This order was cancelled.</p>` : ""}
            ${o.note ? `<div style="background:#f7f3ec;padding:1rem;border-radius:10px;margin-bottom:1rem;font-size:0.85rem"><strong>Note from us:</strong><br>${o.note}</div>` : ""}
            <h4 style="font-size:0.78rem;letter-spacing:0.15em;text-transform:uppercase;color:#8a8378;margin-bottom:0.75rem">Items</h4>
            ${o.items.map(i => `<div style="display:flex;justify-content:space-between;padding:0.4rem 0;font-size:0.88rem"><span>${i.name} × ${i.qty}</span><span>${window.CONFIG.formatPrice(i.price * i.qty)}</span></div>`).join("")}
            <div style="border-top:1px solid #ede6da;margin-top:1rem;padding-top:1rem;display:flex;justify-content:space-between;font-weight:700">
              <span>Total</span><span>${window.CONFIG.formatPrice(o.total)}</span>
            </div>
          </div>
        `;
      }
    })();
