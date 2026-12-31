// Business config — fetched from /api/config at runtime.
// Fallback values are clearly labelled placeholders.
const FALLBACK_CONFIG = {
  apiBase: window.__API_BASE__ || "",
  businessName: "IGBALODE ALHAJA LUXURY WEARS",
  brandTag: "Elegance redefined, Pure sophistication",
  slogan: "Elegance redefined, Pure sophistication",
  whatsapp: "2348075309913",
  whatsappList: ["2348075309913"],
  phone: "+2348075309913, +2348131989317",
  phoneList: ["+2348075309913", "+2348131989317"],
  email: "igbalodealhajawears1@gmail.com",
  instagram: "https://www.instagram.com/igbalode_alhaja1?cnvx=MWZ6cDd5cncydGI4bw==",
  facebook: "https://www.facebook.com/share/1EguCXu2XT/?mibextid=wwXIfr",
  tiktok: "https://www.tiktok.com/@igbalode.alhaja1?_r=1&_t=ZS-9Cbjk1Yg4ka",
  address: "Ibadan, Nigeria",                // PLACEHOLDER
  paystackPublicKey: "",
  bank: {
    name: "UBA",
    accountNumber: "2298410211",
    accountName: "Olukunle Oluronke F.",
  },
  categories: [
    "Luxury Abaya", "Egyptian Abaya", "Dubai Abaya", "Jalab",
    "Hijab", "Scarf", "Turkey Wears", "Luxury Wears",
  ],
};

const CONFIG = {
  ...FALLBACK_CONFIG,
  async load() {
    try {
      const res = await fetch(`${window.CONFIG.apiBase}/api/config`);
      if (res.ok) Object.assign(this, await res.json());
    } catch (e) {
      console.warn("Using fallback config", e);
    }
    return this;
  },
  formatPrice(n) {
    return "₦" + Number(n).toLocaleString("en-NG");
  },
  whatsappLink(message, number = this.whatsapp) {
    const recipient = String(number || this.whatsapp).replace(/\D/g, "");
    return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
  },
};

window.CONFIG = CONFIG;
