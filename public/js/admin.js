window.CONFIG.load().then(() => { UI.renderNavbar("Admin"); UI.renderFooter(); });
const ADMIN_KEY = "igb_admin_token";
const getToken = () => localStorage.getItem(ADMIN_KEY);
const setToken = (t) => localStorage.setItem(ADMIN_KEY, t);
const clearToken = () => localStorage.removeItem(ADMIN_KEY);

const api = async (url, opts = {}) => {
  const token = getToken();
  const headers = { ...(opts.headers || {}) };
  if (token) headers.Authorization = token;
  if (opts.body && !(opts.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${window.CONFIG.apiBase}${url}`, { ...opts, headers });
  if (res.status === 401) { clearToken(); showLogin(); throw new Error("Session expired"); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
};

const toast = (msg) => {
  let c = document.querySelector(".toast-container");
  if (!c) { c = document.createElement("div"); c.className = "toast-container"; document.body.appendChild(c); }
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 400); }, 2500);
};

const loginView = document.getElementById("loginView");
const adminView = document.getElementById("adminView");
function showLogin() { loginView.classList.remove("hidden"); adminView.classList.add("hidden"); }
function showAdmin() { loginView.classList.add("hidden"); adminView.classList.remove("hidden"); loadAll(); }

function setInlineError(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message || "";
  el.style.display = message ? "block" : "none";
}

function clearInlineError(id) {
  setInlineError(id, "");
}

document.getElementById("loginBtn").addEventListener("click", async () => {
  const username = document.getElementById("loginUser").value.trim();
  const password = document.getElementById("loginPass").value;
  clearInlineError("loginError");
  if (!username || !password) {
    setInlineError("loginError", "Invalid credentials");
    return;
  }
  try {
    const res = await fetch(`${window.CONFIG.apiBase}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Invalid credentials");
    setToken(data.token);
    showAdmin();
  } catch (e) {
    setInlineError("loginError", e.message || "Invalid credentials");
  }
});

document.getElementById("loginUser").addEventListener("input", () => clearInlineError("loginError"));
document.getElementById("loginPass").addEventListener("input", () => clearInlineError("loginError"));

document.getElementById("forgotPasswordBtn").addEventListener("click", () => {
  document.getElementById("forgotPasswordPanel").classList.toggle("hidden");
});

document.getElementById("sendResetCodeBtn").addEventListener("click", async () => {
  const email = document.getElementById("resetIdentity").value.trim();
  clearInlineError("resetEmailError");
  if (!email) { setInlineError("resetEmailError", "Email not registered"); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setInlineError("resetEmailError", "Email not registered");
    return;
  }
  try {
    const res = await fetch(`${window.CONFIG.apiBase}/api/admin/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Email not registered");
    document.getElementById("resetCodeFields").classList.remove("hidden");
  } catch (e) { setInlineError("resetEmailError", e.message || "Email not registered"); }
});

document.getElementById("resetIdentity").addEventListener("input", () => clearInlineError("resetEmailError"));
document.getElementById("resetCode").addEventListener("input", () => clearInlineError("resetCodeError"));
document.getElementById("resetNewPassword").addEventListener("input", () => clearInlineError("resetPasswordError"));

document.getElementById("resetPasswordBtn").addEventListener("click", async () => {
  const code = document.getElementById("resetCode").value.trim();
  const password = document.getElementById("resetNewPassword").value;
  clearInlineError("resetCodeError");
  clearInlineError("resetPasswordError");
  if (!/^\d{6}$/.test(code)) { setInlineError("resetCodeError", "Incorrect code"); return; }
  if (password.length < 6) { setInlineError("resetPasswordError", "Password must be at least 6 characters"); return; }
  try {
    const res = await fetch(`${window.CONFIG.apiBase}/api/admin/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Incorrect code");
    document.getElementById("resetCode").value = "";
    document.getElementById("resetNewPassword").value = "";
    document.getElementById("resetCodeFields").classList.add("hidden");
    setInlineError("resetCodeError", "");
    setInlineError("resetPasswordError", "");
  } catch (e) {
    const message = e.message || "Incorrect code";
    if (/expired/i.test(message)) setInlineError("resetCodeError", "Code expired");
    else if (/at least 6/i.test(message)) setInlineError("resetPasswordError", "Password must be at least 6 characters");
    else setInlineError("resetCodeError", message === "Invalid reset code" ? "Incorrect code" : message);
  }
});

document.getElementById("logoutBtn").addEventListener("click", () => { clearToken(); showLogin(); });

document.querySelectorAll(".tab-btn").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((x) => x.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((x) => x.classList.remove("active"));
    b.classList.add("active");
    document.getElementById("panel-" + b.dataset.tab).classList.add("active");
    if (b.dataset.tab === "messages") loadMessages();
  })
);


let uploadedImages = [];
const uploadZone = document.getElementById("uploadZone");
const fileInput = document.getElementById("fileInput");
const previewGrid = document.getElementById("previewGrid");

uploadZone.addEventListener("click", () => fileInput.click());
uploadZone.addEventListener("dragover", (e) => { e.preventDefault(); uploadZone.classList.add("drag"); });
uploadZone.addEventListener("dragleave", () => uploadZone.classList.remove("drag"));
uploadZone.addEventListener("drop", (e) => { e.preventDefault(); uploadZone.classList.remove("drag"); handleFiles(e.dataTransfer.files); });
fileInput.addEventListener("change", (e) => handleFiles(e.target.files));

async function compressUploadImage(file) {
  if (!file.type.startsWith("image/")) return file;
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
      const width = Math.max(1, Math.round(bitmap.width * scale));
      const height = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0, width, height);
      bitmap.close();
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
      if (!blob) return file;
      const baseName = file.name.replace(/\.[^.]+$/, "") || "product";
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    } catch (_) {}
  }

  return new Promise((resolve) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url);
        if (!blob) return resolve(file);
        const baseName = file.name.replace(/\.[^.]+$/, "") || "product";
        resolve(new File([blob], `${baseName}.jpg`, { type: "image/jpeg" }));
      }, "image/jpeg", 0.8);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    image.src = url;
  });
}

async function handleFiles(files) {
  const originalFiles = Array.from(files);
  const selected = [];
  if (!originalFiles.length) return;
  const maxImages = 6;
  if (uploadedImages.length + originalFiles.length > maxImages) {
    toast("You can upload up to 6 images");
    return;
  }
  let beforeBytes = 0;
  let afterBytes = 0;
  for (const file of originalFiles) {
    beforeBytes += file.size;
    const compressed = await compressUploadImage(file);
    afterBytes += compressed.size;
    selected.push(compressed);
  }
  if (afterBytes < beforeBytes) {
    const beforeMB = (beforeBytes / 1024 / 1024).toFixed(1);
    const afterMB = (afterBytes / 1024 / 1024).toFixed(1);
    toast(`Images compressed: ${beforeMB} MB -> ${afterMB} MB`);
  }
  const saveButton = document.getElementById("saveProductBtn");
  const progress = document.getElementById("imageUploadProgress");
  const bar = document.getElementById("imageUploadBar");
  const status = document.getElementById("imageUploadStatus");
  progress.style.display = "block";
  status.textContent = "Uploading images...";
  window.__mediaUploadCount = (window.__mediaUploadCount || 0) + 1;
  saveButton.disabled = true;
  try {
    const fd = new FormData();
    selected.forEach((file) => fd.append("images", file));
    let data;
    try {
      data = await uploadBlobFiles(selected, "images", bar, status);
    } catch (blobError) {
      const fdFallback = new FormData();
      selected.forEach((file) => fdFallback.append("images", file));
      data = await uploadWithProgress("/api/admin/upload", fdFallback, bar, status);
    }
    uploadedImages = [...uploadedImages, ...(data.urls || [])];
    renderPreviews();
    status.textContent = "Images uploaded";
    toast(`${(data.urls || []).length} image(s) uploaded`);
  } catch (e) {
    status.textContent = "Image upload failed";
    toast(e.message || "Upload failed");
  } finally {
    window.__mediaUploadCount = Math.max(0, (window.__mediaUploadCount || 0) - 1);
    saveButton.disabled = window.__mediaUploadCount > 0;
  }
}

function uploadWithProgress(url, formData, bar, status) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${window.CONFIG.apiBase}${url}`);
    const token = getToken();
    if (token) xhr.setRequestHeader("Authorization", token);
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const percent = Math.round((event.loaded / event.total) * 100);
      bar.value = percent;
      status.textContent = `Uploading... ${percent}%`;
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error || "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.send(formData);
  });
}

async function uploadBlobFiles(files, mediaType, bar, status) {
  const blobClient = await import("/vercel-blob/client.js");
  const token = getToken();
  const urls = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const pathname = `products/${Date.now()}-${i}-${file.name}`;
    const blob = await blobClient.upload(pathname, file, {
      access: "public",
      handleUploadUrl: "/api/admin/blob-upload",
      multipart: file.size > 5 * 1024 * 1024,
      headers: token ? { Authorization: token } : {},
      contentType: file.type,
      onUploadProgress: (progress) => {
        bar.value = progress.percentage;
        status.textContent = `Uploading ${mediaType} ${i + 1}/${files.length}... ${progress.percentage}%`;
      },
    });
    urls.push(blob.url);
  }
  return mediaType === "videos" ? { videos: urls } : { urls };
}

function renderPreviews() {
  previewGrid.innerHTML = uploadedImages.map((u, i) => `
    <div class="preview-item">
      <img src="${u}" alt="preview" />
      <button type="button" onclick="removeImage(${i})" style="position:absolute;top:-6px;right:-6px;background:#c0392b;color:#fff;border:none;border-radius:50%;width:22px;height:22px;cursor:pointer;font-size:12px;line-height:1">×</button>
    </div>
  `).join("");
}
window.removeImage = (i) => { uploadedImages.splice(i, 1); renderPreviews(); };

document.getElementById("productForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (window.__mediaUploadCount > 0) {
    toast("Please wait for uploads to finish");
    return;
  }
  if (!uploadedImages.length && !(typeof uploadedVideos !== "undefined" && uploadedVideos.length)) {
    toast("Upload at least one image or video");
    return;
  }
  const parseList = (value) =>
    value
      .split(/[,\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  const payload = {
    id: document.getElementById("pId").value || undefined,
    name: document.getElementById("pName").value.trim(),
    category: document.getElementById("pCategory").value,
    price: document.getElementById("pPrice").value,
    stock: document.getElementById("pStock").value,
    colors: parseList(document.getElementById("pColors").value),
    sizes: parseList(document.getElementById("pSizes").value),
    description: document.getElementById("pDescription").value.trim(),
    images: uploadedImages,
    videos: typeof uploadedVideos !== "undefined" ? uploadedVideos : [],
    isNew: true,
  };
  try {
    await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
    toast("Product saved ✓");
    resetForm();
    loadProducts();
    loadStats();
  } catch (err) { toast(err.message); }
});

function resetForm() {
  document.getElementById("productForm").reset();
  document.getElementById("pId").value = "";
  uploadedImages = [];
  renderPreviews();
  if (typeof uploadedVideos !== "undefined") {
    uploadedVideos = [];
    uploadedVideoMeta = [];
    if (typeof renderVideoPreviews === "function") renderVideoPreviews();
  }
}
document.getElementById("resetFormBtn").addEventListener("click", resetForm);

window.editProduct = async (id) => {
  const res = await fetch(`${window.CONFIG.apiBase}/api/products`);
  const all = await res.json();
  const p = all.find((x) => x.id === id);
  if (!p) return;
  document.getElementById("pId").value = p.id;
  document.getElementById("pName").value = p.name;
  document.getElementById("pCategory").value = p.category;
  document.getElementById("pPrice").value = p.price;
  document.getElementById("pStock").value = p.stock ?? 0;
  document.getElementById("pColors").value = (p.colors || []).join(", ");
  document.getElementById("pSizes").value = (p.sizes || []).join(", ");
  document.getElementById("pDescription").value = p.description || "";
  uploadedImages = [...(p.images || [])];
  renderPreviews();
  if (typeof uploadedVideos !== "undefined") uploadedVideos = [...(p.videos || [])];
  window.scrollTo({ top: 0, behavior: "smooth" });
};

async function loadStats() {
  try {
    const s = await api("/api/admin/stats");
    document.getElementById("statsGrid").innerHTML = `
      <div class="stat"><strong>${s.orders}</strong><span>Total Orders</span></div>
      <div class="stat"><strong>${s.pending}</strong><span>Pending</span></div>
      <div class="stat"><strong>₦${(s.revenue||0).toLocaleString()}</strong><span>Revenue</span></div>
      <div class="stat"><strong>${s.products}</strong><span>Products</span></div>
    `;
  } catch (e) {}
}

async function loadProducts() {
  const res = await fetch(`${window.CONFIG.apiBase}/api/products`);
  const all = await res.json();
  const products = Array.isArray(all) ? all : [];
  const custom = products.filter((p) => p.id && p.id.startsWith("custom-"));
  const listEl = document.getElementById("adminProductList");
  if (!custom.length) {
    listEl.innerHTML = `<p style="color:#8a8378;font-size:0.85rem">No uploaded products yet. Add your first one above.</p>`;
    return;
  }
  listEl.innerHTML = custom.map((p) => `
    <div class="product-row">
      <img src="${p.images[0] || ''}" alt="${p.name}" />
      <div class="info">
        <h4>${p.name}</h4>
        <span>${p.category} · ₦${Number(p.price).toLocaleString()} · Stock: ${p.stock ?? 0}</span>
      </div>
      <button class="btn btn-sm btn-dark" onclick="editProduct('${p.id}')">Edit</button>
      <button class="btn btn-danger" onclick="deleteProduct('${p.id}')">Delete</button>
    </div>
  `).join("");
}

window.deleteProduct = async (id) => {
  if (!confirm("Delete this product?")) return;
  try {
    await api(`/api/admin/products/${id}`, { method: "DELETE" });
    toast("Deleted");
    loadProducts();
    loadStats();
  } catch (e) { toast(e.message); }
};

async function loadOrders() {
  try {
    const orders = await api("/api/admin/orders");
    const body = document.getElementById("ordersBody");
    if (!orders.length) {
      body.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#8a8378;padding:2rem">No orders yet</td></tr>`;
      return;
    }
    body.innerHTML = orders.map((o) => `
      <tr>
        <td data-label="Code"><strong>${o.code}</strong></td>
        <td data-label="Customer">${o.customer.fullName}<br><span style="color:#8a8378;font-size:0.72rem">${o.customer.phone}</span></td>
        <td data-label="Total">₦${Number(o.total).toLocaleString()}</td>
        <td data-label="Payment">${o.payment === "banktransfer" ? "Bank Transfer" : o.payment}</td>
        <td data-label="Status"><span class="status-pill status-${o.status}">${o.status}</span></td>
        <td data-label="Date">${new Date(o.createdAt).toLocaleDateString()}</td>
        <td data-label="Actions"><button class="btn btn-sm btn-dark" onclick="openOrder('${o.code}')">Manage</button></td>
      </tr>
    `).join("");
  } catch (e) {}
}

const STATUSES = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];
let currentOrder = null;

window.openOrder = async (code) => {
  const orders = await api("/api/admin/orders");
  const o = orders.find((x) => x.code === code);
  if (!o) return;
  currentOrder = o;
  document.getElementById("omTitle").textContent = "Order " + o.code;
  const c = o.customer;
  document.getElementById("omBody").innerHTML = `
    <div style="font-size:0.85rem;color:#5a544b;margin-bottom:1rem;line-height:1.7">
      <strong>${c.fullName}</strong><br>
      ${c.phone} · ${c.email}<br>
      ${c.address}, ${c.city}, ${c.state}${c.notes ? "<br><em>Notes: " + c.notes + "</em>" : ""}
    </div>
    <div style="background:#f7f3ec;border-radius:10px;padding:1rem;margin-bottom:1rem">
      ${o.items.map(i => `<div style="display:flex;justify-content:space-between;padding:0.3rem 0;font-size:0.85rem"><span>${i.name}${i.size ? " · " + i.size : ""}${i.color ? " · " + i.color : ""} × ${i.qty}</span><span>₦${Number(i.price * i.qty).toLocaleString()}</span></div>`).join("")}
      <div style="border-top:1px solid #ede6da;margin-top:0.5rem;padding-top:0.5rem;display:flex;justify-content:space-between;font-weight:700"><span>Total</span><span>₦${Number(o.total).toLocaleString()}</span></div>
    </div>
    <label style="display:block;font-size:0.78rem;font-weight:600;color:#5a544b;margin-bottom:0.35rem">Status</label>
    <select id="omStatus" style="width:100%;padding:0.7rem;border-radius:10px;border:1.5px solid #ede6da;background:#f7f3ec;font-family:inherit;font-size:0.9rem;margin-bottom:1rem">
      ${STATUSES.map(s => `<option value="${s}" ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}
    </select>
    <label style="display:block;font-size:0.78rem;font-weight:600;color:#5a544b;margin-bottom:0.35rem">Note to customer (optional)</label>
    <textarea id="omNote" style="width:100%;padding:0.7rem;border-radius:10px;border:1.5px solid #ede6da;background:#f7f3ec;font-family:inherit;font-size:0.9rem;min-height:70px;margin-bottom:1rem" placeholder="e.g. Shipped via DHL — arriving Thursday">${o.note || ""}</textarea>
    <label style="display:block;font-size:0.78rem;font-weight:600;color:#5a544b;margin-bottom:0.35rem">Tracking number (optional)</label>
    <input id="omTracking" type="text" value="${o.trackingNumber || ""}" style="width:100%;padding:0.7rem;border-radius:10px;border:1.5px solid #ede6da;background:#f7f3ec;font-family:inherit;font-size:0.9rem;margin-bottom:1rem" placeholder="e.g. DHL-123456789" />
    <button class="btn btn-gold" style="width:100%" id="omSave">Save Changes</button>
  `;
  document.getElementById("omSave").addEventListener("click", async () => {
    const status = document.getElementById("omStatus").value;
    const note = document.getElementById("omNote").value;
    const trackingNumber = document.getElementById("omTracking").value.trim();
    try {
      const response = await api(`/api/admin/orders/${code}`, {
        method: "PATCH",
        body: JSON.stringify({ status, note, trackingNumber }),
      });
      if (response.email?.sent) {
        toast(response.email.reason === "Already sent for this status" ? "Order updated ✓ Email already sent" : "Order updated ✓ Email sent");
      } else if (response.email?.reason) {
        toast(`Order updated ✓ Email not sent: ${response.email.reason}`);
      } else {
        toast("Order updated ✓");
      }
      document.getElementById("orderModal").classList.remove("open");
      loadOrders();
      loadStats();
    } catch (e) { toast(e.message); }
  });
  document.getElementById("orderModal").classList.add("open");
};

document.getElementById("omClose").addEventListener("click", () => {
  document.getElementById("orderModal").classList.remove("open");
});
document.getElementById("orderModal").addEventListener("click", (e) => {
  if (e.target.id === "orderModal") document.getElementById("orderModal").classList.remove("open");
});

async function loadMessages() {
  try {
    const msgs = await api("/api/admin/messages");
    const el = document.getElementById("messagesList");
    if (!msgs.length) { el.innerHTML = `<p style="color:#8a8378;font-size:0.85rem">No messages yet.</p>`; return; }
    el.innerHTML = msgs.reverse().map(m => `
      <div style="background:#f7f3ec;border-radius:10px;padding:1rem">
        <div style="display:flex;justify-content:space-between;margin-bottom:0.35rem">
          <strong>${m.name}</strong>
          <span style="font-size:0.72rem;color:#8a8378">${new Date(m.at).toLocaleString()}</span>
        </div>
        <div style="font-size:0.78rem;color:#8a6d2b;margin-bottom:0.5rem">${m.email}</div>
        <div style="font-size:0.85rem;color:#5a544b">${m.message}</div>
      </div>
    `).join("");
  } catch (e) {}
}

async function loadAll() { loadStats(); loadProducts(); loadOrders(); }

if (getToken()) showAdmin(); else showLogin();
