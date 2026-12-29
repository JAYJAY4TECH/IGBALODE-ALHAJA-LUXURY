(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Contact");
  UI.renderFooter();
  UI.observeReveals();
  const c = window.CONFIG;
  document.getElementById("contactInfo").innerHTML = `
    <div class="contact-item social-whatsapp">
      ${Icons.whatsapp}
      <div><strong>WhatsApp</strong><a href="${c.whatsappLink("Hello, I have a question.")}" target="_blank" rel="noopener">Chat with us</a></div>
    </div>
    <div class="contact-item">
      ${Icons.phone}
      <div><strong>Phone 1</strong><a href="tel:+2348075309913">+234 807 530 9913</a></div>
    </div>
    <div class="contact-item">
      ${Icons.phone}
      <div><strong>Phone 2</strong><a href="tel:+2348131989311">+234 813 198 9311</a></div>
    </div>
    <div class="contact-item">
      ${Icons.mail}
      <div><strong>Email</strong><a href="mailto:${c.email}">${c.email}</a></div>
    </div>
      <div class="contact-item social-instagram">
      ${Icons.instagram}
      <div><strong>Instagram</strong><a href="${c.instagram}" target="_blank" rel="noopener">@igbalode_alhaja1</a></div>
    </div>
      <div class="contact-item social-facebook">
      ${Icons.facebook}
      <div><strong>Facebook</strong><a href="${c.facebook}" target="_blank" rel="noopener">IGBALODE ALHAJA</a></div>
    </div>
      <div class="contact-item social-tiktok">
      ${Icons.tiktok || ''}
      <div><strong>TikTok</strong><a href="${c.tiktok}" target="_blank" rel="noopener">@igbalode.alhaja1</a></div>
    </div>
    <div class="contact-item">
      ${Icons.pin}
      <div><strong>Location</strong><span>${c.address}</span></div>
    </div>
  `;
  document.getElementById("contactForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = { name: form.name.value.trim(), email: form.email.value.trim(), message: form.message.value.trim() };
    if (!payload.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) || !payload.message) {
      UI.toast("Please complete all fields with a valid email.");
      return;
    }
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Message could not be sent.");
      UI.toast(result.message || "Thank you. We will be in touch.");
      form.reset();
    } catch (error) { UI.toast(error.message || "Message could not be sent."); }
  });
})();

