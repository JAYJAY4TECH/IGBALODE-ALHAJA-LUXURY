(async function () {
  await window.CONFIG.load();
  UI.renderNavbar("Contact");
  UI.renderFooter();
  UI.observeReveals();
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
  document.getElementById("contactInfo").innerHTML = `
    ${phoneList.map((phone, i) => `<div class="contact-item">${Icons.phone}<div><strong>Phone ${i + 1}</strong><a href="tel:+${String(phone).replace(/\D/g, "")}">${formatPhone(phone)}</a></div></div>`).join("")}
    ${whatsappList.slice(0, 1).map((number) => `<div class="contact-item social-whatsapp">${Icons.whatsapp}<div><strong>WhatsApp</strong><a href="${c.whatsappLink("Hello, I have a question.", number)}" target="_blank" rel="noopener">${formatPhone(number)}</a></div></div>`).join("")}
    <div class="contact-item">${Icons.pin}<div><strong>Bank Transfer</strong><span>UBA · 2298410211 · Olukunle Oluronke F.</span></div></div>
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
      const response = await fetch(`${window.CONFIG.apiBase}/api/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Message could not be sent.");
      UI.toast(result.message || "Thank you. We will be in touch.");
      form.reset();
    } catch (error) { UI.toast(error.message || "Message could not be sent."); }
  });
})();

