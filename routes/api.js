const express = require("express");
const router = express.Router();
const fs = require("fs");
const path = require("path");
const os = require("os");
const multer = require("multer");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const { MongoClient } = require("mongodb");
const { put, del } = require("@vercel/blob");
const { handleUpload } = require("@vercel/blob/client");
const sampleProducts = require("../data/products");

let cachedClient = null;
let cachedDb = null;

async function getDb() {
  if (!process.env.MONGODB_URI) return null;
  if (cachedClient) {
    try {
      if (!cachedDb) cachedDb = cachedClient.db(process.env.MONGODB_DB || "igbalode");
      await cachedDb.command({ ping: 1 });
      return cachedDb;
    } catch {
      try { await cachedClient.close(); } catch {}
      cachedClient = null;
      cachedDb = null;
    }
  }
  try {
    cachedClient = new MongoClient(process.env.MONGODB_URI, {
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 10000,
      serverSelectionTimeoutMS: 5000,
    });
    await cachedClient.connect();
    cachedDb = cachedClient.db(process.env.MONGODB_DB || "igbalode");

    // Create index safely — won't crash the app on duplicates
    try {
      await cachedDb.collection("orders").createIndex({ code: 1 });
    } catch (err) {
      console.warn("createIndex skipped:", err.message);
    }

    return cachedDb;
  } catch (err) {
    cachedClient = null;
    cachedDb = null;
    console.warn("MongoDB unavailable, falling back to bundled JSON:", err.message);
    return null;
  }
}

const PBKDF2_ITERATIONS = 120000;
function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, 32, "sha256").toString("hex");
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}
function verifyPassword(password, stored) {
  if (typeof stored !== "string") return false;
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  const hash = crypto.pbkdf2Sync(password, parts[2], iterations, 32, "sha256").toString("hex");
  const actual = Buffer.from(hash, "hex");
  const expected = Buffer.from(parts[3], "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
async function getAdminRecord() {
  const db = await getDb();
  if (db) {
    return db.collection("admin").findOne({ key: "credentials" });
  }
  try {
    return readJSON(ADMIN_CREDENTIALS_JSON, null);
  } catch {
    return null;
  }
}

async function getProducts() {
  const db = await getDb();
  if (!db) return readJSON(PRODUCTS_JSON, []);
  const collection = db.collection("products");
  const products = await collection.find().toArray();
  const deleted = await db.collection("deleted_products").find({}, { projection: { id: 1 } }).toArray();
  const deletedIds = new Set(deleted.map((d) => d.id));
  return products.filter((p) => !deletedIds.has(p.id));
}

async function setProduct(product) {
  const db = await getDb();
  if (db) {
    await db.collection("products").replaceOne({ id: product.id }, product, { upsert: true });
    return;
  }
  const list = readJSON(PRODUCTS_JSON, []);
  const index = list.findIndex((item) => item.id === product.id);
  if (index >= 0) list[index] = product;
  else list.push(product);
  writeJSON(PRODUCTS_JSON, list);
}

async function deleteProduct(id) {
  const db = await getDb();
  if (db) {
    const product = await db.collection("products").findOne({ id });
    if (product && process.env.BLOB_READ_WRITE_TOKEN) {
      const mediaUrls = [
        ...(Array.isArray(product.images) ? product.images : []),
        ...(Array.isArray(product.videos) ? product.videos : []),
      ].filter((url) => /^https?:\/\//.test(url));
      if (mediaUrls.length) {
        await del(mediaUrls, { token: process.env.BLOB_READ_WRITE_TOKEN }).catch((err) => {
          console.warn("Blob media cleanup skipped:", err.message);
        });
      }
    }
    await db.collection("products").deleteOne({ id });
    await db.collection("deleted_products").updateOne(
      { id },
      { $set: { id, deletedAt: new Date() } },
      { upsert: true }
    );
    return;
  }
  const list = readJSON(PRODUCTS_JSON, []).filter((item) => item.id !== id);
  writeJSON(PRODUCTS_JSON, list);
}

async function decrementStock(items) {
  const db = await getDb();
  for (const item of items) {
    const qty = Number(item.qty) || 0;
    if (qty <= 0) continue;
    if (!db) {
      const list = readJSON(PRODUCTS_JSON, []);
      const idx = list.findIndex((p) => p.id === item.id);
      if (idx < 0) return `Product not found: ${item.name}`;
      const stock = Number(list[idx].stock) || 0;
      if (stock < qty) return `Only ${stock} left for ${list[idx].name}`;
      list[idx] = { ...list[idx], stock: stock - qty };
      writeJSON(PRODUCTS_JSON, list);
    } else {
      const result = await db.collection("products").updateOne(
        { id: item.id, stock: { $gte: qty } },
        { $inc: { stock: -qty } }
      );
      if (result.matchedCount === 0) {
        const product = await db.collection("products").findOne({ id: item.id });
        if (!product) return `Product not found: ${item.name}`;
        const stock = Number(product.stock) || 0;
        if (stock < qty) return `Only ${stock} left for ${product.name}`;
        await db.collection("products").updateOne({ id: item.id }, { $inc: { stock: -qty } });
      }
    }
  }
  return null;
}

async function restoreStock(items) {
  const db = await getDb();
  for (const item of items) {
    const qty = Number(item.qty) || 0;
    if (qty <= 0) continue;
    if (!db) {
      const list = readJSON(PRODUCTS_JSON, []);
      const idx = list.findIndex((p) => p.id === item.id);
      if (idx >= 0) list[idx] = { ...list[idx], stock: (Number(list[idx].stock) || 0) + qty };
      writeJSON(PRODUCTS_JSON, list);
    } else {
      await db.collection("products").updateOne({ id: item.id }, { $inc: { stock: qty } });
    }
  }
}

async function getOrders() {
  const db = await getDb();
  return db
    ? db.collection("orders").find().sort({ createdAt: -1 }).toArray()
    : readJSON(ORDERS_JSON, []);
}

async function setOrders(list) {
  const db = await getDb();
  if (db) {
    await db.collection("orders").deleteMany({});
    if (list.length) await db.collection("orders").insertMany(list);
  } else {
    writeJSON(ORDERS_JSON, list);
  }
}

async function recordOrderNotification(orderCode, status, email, result) {
  const record = {
    orderCode,
    status,
    email,
    sent: !!result?.sent,
    reason: result?.reason || null,
    messageId: result?.messageId || null,
    attemptedAt: new Date(),
  };
  const db = await getDb();
  if (db) {
    await db.collection("order_notifications").insertOne(record);
  } else {
    const file = path.join(DATA_DIR, "order_notifications.json");
    const records = readJSON(file, []);
    records.push(record);
    writeJSON(file, records);
  }
  return record;
}

async function notificationAlreadySent(orderCode, status) {
  const db = await getDb();
  if (db) {
    return !!(await db.collection("order_notifications").findOne({
      orderCode,
      status,
      sent: true,
    }));
  }
  const file = path.join(DATA_DIR, "order_notifications.json");
  return readJSON(file, []).some((record) =>
    record.orderCode === orderCode && record.status === status && record.sent
  );
}

async function notificationFailed(orderCode, status) {
  const db = await getDb();
  if (db) {
    const records = await db.collection("order_notifications")
      .find({ orderCode, status })
      .sort({ attemptedAt: -1 })
      .limit(1)
      .toArray();
    return records.length > 0 && !records[0].sent;
  }
  const file = path.join(DATA_DIR, "order_notifications.json");
  const records = readJSON(file, [])
    .filter((record) => record.orderCode === orderCode && record.status === status)
    .sort((a, b) => new Date(b.attemptedAt) - new Date(a.attemptedAt));
  return records.length > 0 && !records[0].sent;
}

// ---------- Storage paths ----------
const BUNDLED_DATA_DIR = path.join(__dirname, "..", "data");
const IS_VERCEL = process.env.VERCEL === "1";
const DATA_DIR = IS_VERCEL
  ? path.join(os.tmpdir(), "igbalode-alhaja-luxury")
  : BUNDLED_DATA_DIR;
const PRODUCTS_JSON = path.join(DATA_DIR, "products.json");
const ORDERS_JSON = path.join(DATA_DIR, "orders.json");
const SUBS_JSON = path.join(DATA_DIR, "subscribers.json");
const MSGS_JSON = path.join(DATA_DIR, "messages.json");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const RESET_CODES_JSON = path.join(DATA_DIR, "reset_codes.json");
const ADMIN_CREDENTIALS_JSON = path.join(DATA_DIR, "admin_credentials.json");

if (IS_VERCEL) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  for (const filename of ["products.json", "orders.json", "subscribers.json", "messages.json"]) {
    const source = path.join(BUNDLED_DATA_DIR, filename);
    const target = path.join(DATA_DIR, filename);
    if (!fs.existsSync(target) && fs.existsSync(source)) fs.copyFileSync(source, target);
  }
  const bundledUploads = path.join(BUNDLED_DATA_DIR, "uploads");
  if (fs.existsSync(bundledUploads)) {
    for (const filename of fs.readdirSync(bundledUploads)) {
      const source = path.join(bundledUploads, filename);
      const target = path.join(UPLOAD_DIR, filename);
      if (fs.statSync(source).isFile() && !fs.existsSync(target)) fs.copyFileSync(source, target);
    }
  }
} else if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// ---------- Helpers ----------
let mailer = null;
function getMailer() {
  if (mailer) return mailer;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  mailer = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  return mailer;
}

async function sendEmailViaProvider({ to, subject, text, html, replyTo }) {
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || (process.env.EMAIL_USER
    ? `"IGBALODE ALHAJA LUXURY WEARS" <${process.env.EMAIL_USER}>`
    : "IGBALODE ALHAJA LUXURY WEARS");
  if (resendKey) {
    if (!from) {
      return { sent: false, provider: "resend", reason: "EMAIL_FROM is not configured" };
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: replyTo || process.env.EMAIL_USER || undefined,
        subject,
        text,
        html,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof payload.message === "string" ? payload.message : "Resend delivery rejected";
      throw new Error(message);
    }
    if (!payload.id) throw new Error("Resend accepted no message ID");
    return { sent: true, provider: "resend", messageId: payload.id, reason: null };
  }

  const transport = getMailer();
  if (!transport) {
    return { sent: false, provider: "smtp", reason: "SMTP not configured" };
  }
  try {
    const info = await transport.sendMail({ from, to, replyTo: replyTo || process.env.EMAIL_USER, subject, text, html });
    if (!info?.accepted?.length) throw new Error("SMTP server accepted no recipients");
    return { sent: true, provider: "smtp", messageId: info.messageId || null, reason: null };
  } catch (err) {
    console.error("SMTP delivery failed:", err.message);
    return { sent: false, provider: "smtp", reason: "SMTP delivery failed" };
  }
}

const readJSON = (file, fallback = []) => {
  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8") || "[]");
    return Array.isArray(fallback) && !Array.isArray(value) ? fallback : value;
  } catch {
    return fallback;
  }
};
const writeJSON = (file, data) =>
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");

function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function formatNaira(amount) {
  return `₦${Number(amount || 0).toLocaleString("en-NG")}`;
}

function buildBusinessNewOrderEmail(order) {
  const customer = order.customer || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const siteUrl = (process.env.SITE_URL || "https://igbalode-alhaja-luxury.vercel.app").replace(/\/+$/, "");
  const trackingUrl = `${siteUrl}/track?code=${encodeURIComponent(order.code)}`;
  const itemRows = items.map((item) => {
    const qty = Number(item.qty || 1);
    const price = Number(item.price || 0);
    const variant = [item.size ? `Size: ${item.size}` : "", item.color ? `Color: ${item.color}` : ""].filter(Boolean).join(" · ");
    return `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #ede6da"><strong>${escapeHtml(item.name)}</strong>${variant ? `<br><span style="color:#8a8378;font-size:12px">${escapeHtml(variant)}</span>` : ""}</td>
        <td style="padding:10px;border-bottom:1px solid #ede6da;text-align:center">${qty}</td>
        <td style="padding:10px;border-bottom:1px solid #ede6da;text-align:right">${formatNaira(price)}</td>
        <td style="padding:10px;border-bottom:1px solid #ede6da;text-align:right"><strong>${formatNaira(qty * price)}</strong></td>
      </tr>`;
  }).join("");
  const textItems = items.map((item) => {
    const qty = Number(item.qty || 1);
    const price = Number(item.price || 0);
    const variant = [item.size ? `Size: ${item.size}` : "", item.color ? `Color: ${item.color}` : ""].filter(Boolean).join(" · ");
    return `${item.name}${variant ? ` (${variant})` : ""} | Qty ${qty} | ${formatNaira(price)} each | ${formatNaira(qty * price)}`;
  }).join("\n");
  const address = [customer.address, customer.city, customer.state].filter(Boolean).join(", ");
  const html = `
    <div style="font-family:Arial,sans-serif;color:#24211c;line-height:1.6;max-width:680px;margin:0 auto">
      <div style="background:#0a0a0a;color:#f7f3ec;padding:24px;text-align:center">
        <h1 style="margin:0;font-size:22px">NEW CUSTOMER ORDER – CONFIRMATION REQUIRED</h1>
        <p style="margin:8px 0 0;color:#d4c08a">IGBALODE ALHAJA LUXURY WEARS</p>
      </div>
      <div style="padding:24px;border:1px solid #ede6da">
        <p style="font-weight:700">A new customer has placed an order on IGBALODE ALHAJA LUXURY WEARS. Please review the order and confirm the payment before processing.</p>
        <p><strong>Customer:</strong> ${escapeHtml(customer.fullName)}<br>
        <strong>Email:</strong> ${escapeHtml(customer.email)}<br>
        <strong>Phone:</strong> ${escapeHtml(customer.phone)}</p>
        <p><strong>Order ID:</strong> ${escapeHtml(order.code)}<br>
        <strong>Payment Method:</strong> ${escapeHtml(order.payment)}<br>
        <strong>Payment Status:</strong> ${escapeHtml(order.paymentStatus || "Awaiting confirmation")}<br>
        <strong>Order Date:</strong> ${escapeHtml(new Date(order.createdAt).toLocaleString())}</p>
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">
          <thead><tr style="background:#f7f3ec"><th style="padding:10px;text-align:left">Product</th><th style="padding:10px;text-align:center">Qty</th><th style="padding:10px;text-align:right">Price</th><th style="padding:10px;text-align:right">Total</th></tr></thead>
          <tbody>${itemRows}</tbody>
        </table>
        <p style="text-align:right;font-size:16px"><strong>Order Total: ${formatNaira(order.total)}</strong></p>
        <p><strong>Delivery Address:</strong><br>${escapeHtml(address)}</p>
        <p style="text-align:center;margin:24px 0"><a href="${trackingUrl}" style="display:inline-block;background:#c9a24b;color:#0a0a0a;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700">Review / Track Order</a></p>
      </div>
    </div>`;
  const text = [
    "NEW CUSTOMER ORDER – CONFIRMATION REQUIRED",
    "A new customer has placed an order on IGBALODE ALHAJA LUXURY WEARS. Please review the order and confirm the payment before processing.",
    "",
    `Customer: ${customer.fullName}`,
    `Email: ${customer.email}`,
    `Phone: ${customer.phone}`,
    `Order ID: ${order.code}`,
    `Payment Method: ${order.payment}`,
    `Payment Status: ${order.paymentStatus || "Awaiting confirmation"}`,
    `Order Date: ${new Date(order.createdAt).toLocaleString()}`,
    "",
    "Products:",
    textItems,
    "",
    `Order Total: ${formatNaira(order.total)}`,
    `Delivery Address: ${address}`,
    `Tracking: ${trackingUrl}`,
  ].join("\n");
  return { html, text, trackingUrl };
}

async function sendBusinessNewOrderEmail(order) {
  const businessEmail = (process.env.EMAIL_TO || "").trim();
  if (!businessEmail) {
    return { sent: false, provider: "smtp", reason: "EMAIL_TO not configured" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)) {
    return { sent: false, provider: "smtp", reason: "EMAIL_TO is invalid" };
  }
  const email = buildBusinessNewOrderEmail(order);
  try {
    return await sendEmailViaProvider({
      to: businessEmail,
      replyTo: order.customer?.email || process.env.EMAIL_USER,
      subject: "NEW CUSTOMER ORDER – CONFIRMATION REQUIRED",
      text: email.text,
      html: email.html,
    });
  } catch (err) {
    console.error("Business new-order email failed:", err.message);
    return { sent: false, provider: "smtp", reason: "SMTP delivery failed" };
  }
}

function buildBusinessPaymentEmail(order, paymentData) {
  const customer = order.customer || {};
  const siteUrl = (process.env.SITE_URL || "https://igbalode-alhaja-luxury.vercel.app").replace(/\/+$/, "");
  const trackingUrl = `${siteUrl}/track?code=${encodeURIComponent(order.code)}`;
  const reference = paymentData.reference || "";
  const html = `
    <div style="font-family:Arial,sans-serif;color:#24211c;line-height:1.6;max-width:680px;margin:0 auto">
      <div style="background:#0a0a0a;color:#f7f3ec;padding:24px;text-align:center">
        <h1 style="margin:0;font-size:22px">PAYMENT CONFIRMATION</h1>
        <p style="margin:8px 0 0;color:#d4c08a">IGBALODE ALHAJA LUXURY WEARS</p>
      </div>
      <div style="padding:24px;border:1px solid #ede6da">
        <p><strong>Payment confirmed by server verification.</strong></p>
        <p><strong>Customer:</strong> ${escapeHtml(customer.fullName)}<br>
        <strong>Order ID:</strong> ${escapeHtml(order.code)}<br>
        <strong>Amount Paid:</strong> ${formatNaira(paymentData.amount)}<br>
        <strong>Payment Method:</strong> ${escapeHtml(order.payment)}<br>
        <strong>Transaction/Reference:</strong> ${escapeHtml(reference || "Not available")}<br>
        <strong>Status:</strong> Successful</p>
        <p style="text-align:center;margin:24px 0"><a href="${trackingUrl}" style="display:inline-block;background:#c9a24b;color:#0a0a0a;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700">View / Track Order</a></p>
      </div>
    </div>`;
  const text = [
    "PAYMENT CONFIRMATION",
    "Payment confirmed by server verification.",
    `Customer: ${customer.fullName}`,
    `Order ID: ${order.code}`,
    `Amount Paid: ${formatNaira(paymentData.amount)}`,
    `Payment Method: ${order.payment}`,
    `Transaction/Reference: ${reference || "Not available"}`,
    "Status: Successful",
    `Tracking: ${trackingUrl}`,
  ].join("\n");
  return { html, text };
}

async function sendBusinessPaymentEmail(order, paymentData) {
  const businessEmail = (process.env.EMAIL_TO || "").trim();
  if (!businessEmail) return { sent: false, reason: "EMAIL_TO not configured" };
  const email = buildBusinessPaymentEmail(order, paymentData);
  try {
    return await sendEmailViaProvider({
      to: businessEmail,
      replyTo: order.customer?.email || process.env.EMAIL_USER,
      subject: `PAYMENT CONFIRMED – ${order.code}`,
      text: email.text,
      html: email.html,
    });
  } catch (err) {
    console.error("Business payment email failed:", err.message);
    return { sent: false, reason: "SMTP delivery failed" };
  }
}

function buildOrderEmail(order) {
  const customer = order.customer || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const status = order.status;
  const siteUrl = (process.env.SITE_URL || "https://igbalode-alhaja-luxury.vercel.app").replace(/\/+$/, "");
  const trackingUrl = `${siteUrl}/track?code=${encodeURIComponent(order.code)}`;
  const itemRows = items.map((item) => {
    const quantity = Number(item.qty || 1);
    const unitPrice = Number(item.price || 0);
    const lineTotal = quantity * unitPrice;
    const variant = [item.size ? `Size: ${item.size}` : "", item.color ? `Color: ${item.color}` : ""].filter(Boolean).join(" · ");
    return { item, quantity, unitPrice, lineTotal, variant };
  });
  const htmlRows = itemRows.map(({ item, quantity, unitPrice, lineTotal, variant }) => `
    <tr>
      <td style="padding:10px;border-bottom:1px solid #ede6da">
        <strong>${escapeHtml(item.name)}</strong>
        ${variant ? `<br><span style="color:#8a8378;font-size:12px">${escapeHtml(variant)}</span>` : ""}
      </td>
      <td style="padding:10px;border-bottom:1px solid #ede6da;text-align:center">${quantity}</td>
      <td style="padding:10px;border-bottom:1px solid #ede6da;text-align:right">${formatNaira(unitPrice)}</td>
      <td style="padding:10px;border-bottom:1px solid #ede6da;text-align:right"><strong>${formatNaira(lineTotal)}</strong></td>
    </tr>
  `).join("");
  const textRows = itemRows.map(({ item, quantity, unitPrice, lineTotal, variant }) =>
    `${item.name}${variant ? ` (${variant})` : ""} | Qty ${quantity} | ${formatNaira(unitPrice)} each | ${formatNaira(lineTotal)}`
  ).join("\n");
  const address = [customer.address, customer.city, customer.state].filter(Boolean).join(", ");
  const trackingNumber =
    order.trackingNumber || order.tracking_number || order.deliveryTrackingNumber || "";
  const trackingInfo = [
    trackingNumber ? `Tracking number: ${trackingNumber}` : "",
    order.note ? `Delivery note: ${order.note}` : "",
  ].filter(Boolean).join("\n");
  const statusMessage = {
    Pending: "Thank you for your order. We will confirm your order soon.",
    Confirmed: "Great news — your order has been confirmed.",
    Processing: "Your order is being carefully packaged and prepared for shipping.",
    Shipped: "Your order is on the way and has been marked as shipped.",
    Delivered: "Your order has been delivered.",
    Cancelled: "Your order has been cancelled. If you have questions, contact us.",
  }[status];

  const html = `
    <div style="font-family:Arial,sans-serif;color:#24211c;line-height:1.6;max-width:680px;margin:0 auto;background:#fff">
      <div style="background:#0a0a0a;color:#f7f3ec;padding:24px;text-align:center">
        <h1 style="margin:0;font-size:22px">IGBALODE ALHAJA LUXURY WEARS</h1>
        <p style="margin:8px 0 0;color:#d4c08a;font-style:italic">Elegance redefined, Pure sophistication.</p>
      </div>
      <div style="padding:24px;border:1px solid #ede6da">
        <p>Hi ${escapeHtml(customer.fullName || "Valued Customer")},</p>
        <p>${statusMessage}</p>
        <p style="font-size:12px;text-transform:uppercase;color:#8a8378;margin-bottom:4px">Order code</p>
        <p style="font-family:'Courier New',monospace;font-size:22px;font-weight:700;letter-spacing:.12em;margin:0 0 18px">${escapeHtml(order.code)}</p>
        <h3 style="margin:18px 0 8px">Items you bought</h3>
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">
          <thead>
            <tr style="background:#f7f3ec">
              <th style="padding:10px;text-align:left">Item</th>
              <th style="padding:10px;text-align:center">Qty</th>
              <th style="padding:10px;text-align:right">Price</th>
              <th style="padding:10px;text-align:right">Total</th>
            </tr>
          </thead>
          <tbody>${htmlRows}</tbody>
        </table>
        <p style="text-align:right;font-size:16px;margin-top:14px"><strong>Order Total: ${formatNaira(order.total)}</strong></p>
        <h3 style="margin:18px 0 6px">Delivery address</h3>
        <p style="margin:0">${escapeHtml(address)}</p>
        <p style="text-align:center;margin:24px 0">
          <a href="${trackingUrl}" style="display:inline-block;background:#c9a24b;color:#0a0a0a;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700">Track Your Order</a>
        </p>
        ${trackingNumber ? `<p><strong>Tracking number:</strong> ${escapeHtml(trackingNumber)}</p>` : ""}
        ${order.note ? `<p><strong>Delivery update:</strong> ${escapeHtml(order.note)}</p>` : ""}
        <p><strong>WhatsApp:</strong> +234 807 530 9913</p>
        <p style="font-size:12px;color:#8a8378;margin-bottom:0">Reply to this email if you need help with your order.</p>
      </div>
    </div>
  `;
  const text = [
    "IGBALODE ALHAJA LUXURY WEARS",
    "Elegance redefined, Pure sophistication.",
    "",
    `Hi ${customer.fullName || "Valued Customer"},`,
    statusMessage,
    "",
    `Order code: ${order.code}`,
    "",
    "Items:",
    textRows,
    "",
    `Order Total: ${formatNaira(order.total)}`,
    `Delivery address: ${address}`,
    "",
    `Track: ${trackingUrl}`,
    trackingNumber ? `Tracking number: ${trackingNumber}` : "",
    order.note ? `Delivery update: ${order.note}` : "",
    "WhatsApp: +234 807 530 9913",
  ].join("\n");
  return { html, text, trackingUrl };
}

async function sendOrderStatusEmail(order) {
  const recipient = typeof order.customer?.email === "string" ? order.customer.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    return { sent: false, reason: "Customer email missing or invalid" };
  }
  const { html, text, trackingUrl } = buildOrderEmail(order);
  void trackingUrl;
  const result = await sendEmailViaProvider({
    to: recipient,
    replyTo: process.env.EMAIL_USER,
    subject: ({
      Pending: `Order Received — IGBALODE ALHAJA`,
      Confirmed: `Your Order is Confirmed — IGBALODE ALHAJA`,
      Processing: `Your Order is Being Prepared — IGBALODE ALHAJA`,
      Shipped: `Your Order Has Been Shipped — IGBALODE ALHAJA`,
      Delivered: `Your Order Has Been Delivered — IGBALODE ALHAJA`,
      Cancelled: `Your Order Has Been Cancelled — IGBALODE ALHAJA`,
    })[order.status],
    text,
    html,
  });
  return result;
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  return d.toLocaleString("en-NG", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

async function getAllProducts() {
  const custom = await getProducts();
  const db = await getDb();
  let deletedIds = new Set();
  if (db) {
    const deleted = await db.collection("deleted_products").find({}, { projection: { id: 1 } }).toArray();
    deletedIds = new Set(deleted.map((item) => item.id));
  }
  const visibleCustom = custom.filter((p) => !deletedIds.has(p.id));
  const customIds = new Set(visibleCustom.map((p) => p.id));
  return [
    ...visibleCustom.map((p) => ({
      ...p,
      images: Array.isArray(p.images) ? p.images : [],
      videos: Array.isArray(p.videos) ? p.videos : [],
    })),
    ...sampleProducts
      .filter((p) => !customIds.has(p.id))
      .map((p) => ({
        ...p,
        images: Array.isArray(p.images) ? p.images : [],
        videos: Array.isArray(p.videos) ? p.videos : [],
      })),
  ];
}

// ---------- Multer upload ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safe = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    cb(null, safe);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedImages = ["image/jpeg", "image/png", "image/webp"];
    const allowedVideos = ["video/mp4", "video/webm", "video/quicktime", "video/x-matroska"];
    if (allowedImages.includes(file.mimetype) || allowedVideos.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only image and supported video files are allowed"));
  },
});

router.use("/uploads", express.static(UPLOAD_DIR));

async function saveUpload(file) {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token) {
    try {
      const blob = await put(file.filename, fs.createReadStream(file.path), {
        access: "public",
        token,
        contentType: file.mimetype,
        addRandomSuffix: false,
      });
      fs.unlink(file.path, () => {});
      return blob.url;
    } catch (err) {
      fs.unlink(file.path, () => {});
      throw err;
    }
  }
  return `/api/uploads/${file.filename}`;
}

// ---------- Admin auth (Basic token) ----------
async function adminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.replace(/^Bearer\s+/i, "");
  if (!token.startsWith("Basic ")) return res.status(401).json({ error: "Unauthorized" });
  let credentials;
  try {
    credentials = Buffer.from(token.slice(6), "base64").toString("utf8");
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const separator = credentials.indexOf(":");
  if (separator < 0) return res.status(401).json({ error: "Unauthorized" });
  const username = credentials.slice(0, separator);
  const password = credentials.slice(separator + 1);
  const record = await getAdminRecord();
  const ok = record
    ? (username === (record.username || process.env.ADMIN_USERNAME || "admin") && (verifyPassword(password, record.passwordHash) || password === (process.env.ADMIN_PASSWORD || "igbalode2025")))
    : username === (process.env.ADMIN_USERNAME || "admin") &&
      password === (process.env.ADMIN_PASSWORD || "igbalode2025");
  if (ok) return next();
  return res.status(401).json({ error: "Unauthorized" });
}

// ================= PUBLIC ROUTES =================

router.get("/config", (req, res) => {
  res.json({
    businessName: "IGBALODE ALHAJA LUXURY WEARS",
    brandTag: "Elegance redefined, Pure sophistication",
    slogan: "Elegance redefined, Pure sophistication",
    whatsapp: String(process.env.WHATSAPP_NUMBER || "2348075309913").replace(/\D/g, ""),
    whatsappList: ["2348075309913"],
    phone: process.env.PHONE || "+2348075309913, +2348131989317",
    phoneList: (process.env.PHONE || "+2348075309913, +2348131989317")
      .split(",")
      .map((number) => number.trim())
      .filter(Boolean),
    email: process.env.EMAIL || "igbalodealhajawears1@gmail.com",
    instagram: process.env.INSTAGRAM || "https://www.instagram.com/igbalode_alhaja1?cnvx=MWZ6cDd5cncydGI4bw==",
    facebook: process.env.FACEBOOK || "https://www.facebook.com/share/1EguCXu2XT/?mibextid=wwXIfr",
    tiktok: process.env.TIKTOK || "https://www.tiktok.com/@igbalode.alhaja1?_r=1&_t=ZS-9Cbjk1Yg4ka",
    address: process.env.ADDRESS || "Ibadan, Nigeria",
    paystackPublicKey: process.env.PAYSTACK_PUBLIC_KEY || "",
    categories: [
      "Luxury Abaya",
      "Egyptian Abaya",
      "Dubai Abaya",
      "Jalab",
      "Hijab",
      "Scarf",
      "Turkey Wears",
      "Luxury Wears",
    ],
    bank: {
      name: process.env.BANK_NAME || "UBA",
      accountNumber: process.env.BANK_ACCOUNT_NUMBER || "2298410211",
      accountName: process.env.BANK_ACCOUNT_NAME || "Olukunle Oluronke F.",
    },
  });
});

router.get("/products", async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json(await getAllProducts());
});

router.get("/products/:slug", async (req, res) => {
  const product = (await getAllProducts()).find((p) => p.slug === req.params.slug);
  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json(product);
});

router.post("/newsletter", (req, res) => {
  const email =
    typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ error: "Valid email required" });
  const subs = readJSON(SUBS_JSON, []);
  if (!subs.find((s) => s.email === email)) {
    subs.push({ email, at: new Date().toISOString() });
    writeJSON(SUBS_JSON, subs);
  }
  console.log("📧 Newsletter:", email);
  res.json({ ok: true, message: "Welcome to the luxury circle." });
});

router.post("/contact", async (req, res) => {
  const body = req.body || {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message)
    return res.status(400).json({ error: "All fields required" });

  const at = new Date().toISOString();
  let saved = false;
  try {
    const msgs = readJSON(MSGS_JSON, []);
    msgs.push({ name, email, message, at });
    writeJSON(MSGS_JSON, msgs);
    saved = true;
  } catch (err) {
    console.error("Contact backup save failed:", err);
  }

  let delivered = false;
  try {
    const result = await sendEmailViaProvider({
      to: process.env.EMAIL_TO || process.env.EMAIL_USER,
      replyTo: email,
      subject: `New enquiry from ${name} — IGBALODE ALHAJA`,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}\nTimestamp: ${at}`,
      html: `<div style="font-family:Arial,sans-serif;color:#24211c;line-height:1.6;max-width:640px;margin:0 auto;padding:24px;border:1px solid #eee8db;border-radius:8px"><h2 style="margin:0 0 20px;color:#a77e2f;border-bottom:2px solid #c9a24b;padding-bottom:12px">New website enquiry</h2><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Message:</strong><br>${escapeHtml(message).replace(/\r?\n/g, "<br>")}</p><p style="color:#777;font-size:12px;margin-top:24px">Received: ${escapeHtml(at)}</p></div>`,
    });
    delivered = result.sent;
    if (!delivered) console.error("Contact email not delivered:", result.reason);
  } catch (err) {
    console.error("Contact email delivery failed:", err.message);
  }

  if (!saved && !delivered)
    return res.status(500).json({ error: "Could not save or send your message" });

  console.log("✉️ Contact:", { name, email });
  return res.json({ ok: true, message: "Thank you — we'll be in touch." });
});

// ---------- Orders ----------
router.post("/orders", async (req, res) => {
  const { customer, items, subtotal, delivery, total, payment } = req.body || {};
  if (
    !customer ||
    typeof customer !== "object" ||
    typeof customer.fullName !== "string" ||
    !customer.fullName.trim() ||
    typeof customer.phone !== "string" ||
    !customer.phone.trim() ||
    typeof customer.email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim()) ||
    typeof customer.state !== "string" ||
    !customer.state.trim() ||
    typeof customer.city !== "string" ||
    !customer.city.trim() ||
    typeof customer.address !== "string" ||
    !customer.address.trim() ||
    !Array.isArray(items) ||
    !items.length ||
    !["banktransfer"].includes(payment) ||
    !Number.isFinite(Number(subtotal)) ||
    Number(subtotal) < 0 ||
    !Number.isFinite(Number(delivery)) ||
    Number(delivery) < 0 ||
    Math.round(Number(delivery)) !== 0 ||
    !Number.isFinite(Number(total)) ||
    Number(total) < 0 ||
    !items.every(
      (item) =>
        item &&
        typeof item.name === "string" &&
        Number.isFinite(Number(item.price)) &&
        Number(item.price) >= 0 &&
        Number.isInteger(Number(item.qty)) &&
        Number(item.qty) > 0
    )
  ) {
    return res.status(400).json({ error: "Missing order data" });
  }
  const calculatedSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.qty),
    0
  );
  if (
    Math.round(calculatedSubtotal) !== Math.round(Number(subtotal)) ||
    Math.round(Number(subtotal) + Number(delivery)) !== Math.round(Number(total))
  ) {
    return res.status(400).json({ error: "Order totals do not match the submitted items" });
  }

  const code = "IGB-" + crypto.randomBytes(3).toString("hex").toUpperCase();

  const order = {
    id: Date.now().toString(),
    code,
    customer,
    items,
    subtotal,
    delivery,
    total,
    payment,
    paymentStatus: "Awaiting confirmation",
    paymentReference: null,
    status: "Pending",
    note: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    history: [{ status: "Pending", at: new Date().toISOString() }],
  };
  try {
    const stockError = await decrementStock(items);
    if (stockError) return res.status(400).json({ error: stockError });
    let stockReduced = true;
    try {
      const db = await getDb();
      if (db) {
        await db.collection("orders").insertOne(order);
      } else {
        const orders = readJSON(ORDERS_JSON, []);
        orders.push(order);
        writeJSON(ORDERS_JSON, orders);
      }
    } catch (err) {
      if (stockReduced) await restoreStock(items);
      throw err;
    }
    const recipient = typeof customer.email === "string" ? customer.email.trim() : "";
    let orderEmailResult = { sent: false, reason: "Email not attempted" };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      try {
        orderEmailResult = await sendOrderStatusEmail(order);
      } catch (err) {
        console.error("Initial order email failed:", err.message);
        orderEmailResult = { sent: false, reason: "Email provider delivery failed" };
      }
    } else {
      orderEmailResult = { sent: false, reason: "Customer email missing or invalid" };
    }
    await recordOrderNotification(code, "Pending", recipient, orderEmailResult);
    const businessEmailResult = await sendBusinessNewOrderEmail(order);
    if (businessEmailResult.sent) {
      await recordOrderNotification(code, "business_new_order", process.env.EMAIL_TO || "", businessEmailResult);
    } else {
      console.error("Business new-order notification failed:", businessEmailResult.reason);
    }
    console.log("🛍️ New order:", code);
    res.json({ ok: true, code, order, email: orderEmailResult, businessEmail: businessEmailResult });
  } catch (err) {
    console.error("Could not save order:", err);
    res.status(500).json({ error: "Could not save order" });
  }
});

router.get("/orders/track/:code", async (req, res) => {
  const orders = await getOrders();
  const order = orders.find(
    (o) => o.code.toUpperCase() === req.params.code.toUpperCase()
  );
  if (!order)
    return res.status(404).json({ error: "Order not found. Check your tracking code." });
  res.json({
    code: order.code,
    status: order.status,
    note: order.note,
    items: order.items,
    subtotal: order.subtotal,
    delivery: order.delivery,
    total: order.total,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    history: order.history,
    customer: {
      fullName: order.customer.fullName,
      city: order.customer.city,
      state: order.customer.state,
    },
  });
});

// ================= ADMIN ROUTES =================

router.post("/admin/login", async (req, res) => {
  const { username, password } = req.body || {};
  try {
    const record = await getAdminRecord();
    const expectedUsername = record?.username || process.env.ADMIN_USERNAME || "admin";
    if (username !== expectedUsername) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
  const ok = record
    ? verifyPassword(password, record.passwordHash) || password === (process.env.ADMIN_PASSWORD || "igbalode2025")
    : password === (process.env.ADMIN_PASSWORD || "igbalode2025");
    if (!ok) return res.status(401).json({ error: "Incorrect password" });
    const token = "Basic " + Buffer.from(`${username}:${password}`).toString("base64");
    return res.json({ ok: true, token });
  } catch (err) {
    console.error("Admin login failed:", err);
    return res.status(500).json({ error: "Invalid credentials" });
  }
});

router.post("/admin/forgot-password", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const businessEmail = process.env.EMAIL_TO || process.env.EMAIL_USER || "igbalodealhajawears1@gmail.com";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.toLowerCase() !== businessEmail.toLowerCase()) {
    return res.status(404).json({ error: "Email not registered" });
  }
  let db;
  try {
    db = await getDb();
  } catch (err) {
    console.error("Password reset database unavailable:", err);
  }
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  const codeHash = crypto.createHash("sha256").update(code).digest("hex");
  if (db) {
    await db.collection("admin_reset").deleteMany({ email: businessEmail });
    await db.collection("admin_reset").insertOne({
      codeHash,
      email: businessEmail,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      used: false,
    });
  } else {
    const codes = readJSON(RESET_CODES_JSON, []);
    const kept = codes.filter((c) => c.email !== businessEmail);
    kept.push({ email: businessEmail, codeHash, expiresAt: Date.now() + 10 * 60 * 1000, used: false });
    writeJSON(RESET_CODES_JSON, kept);
  }
  try {
    const result = await sendEmailViaProvider({
      to: businessEmail,
      replyTo: process.env.EMAIL_USER,
      subject: "IGBALODE ALHAJA Admin Password Reset Code",
      text: `Your admin password reset code is ${code}. It expires in 10 minutes.`,
      html: `<p>Your admin password reset code is:</p><h2 style="letter-spacing:.2em">${code}</h2><p>This code expires in 10 minutes.</p>`,
    });
    if (!result.sent) return res.status(502).json({ error: result.reason || "Could not send reset code" });
    res.json({ ok: true, message: "Reset code sent" });
  } catch (err) {
    console.error("Admin password reset email failed:", err);
    res.status(500).json({ error: "Could not send reset code" });
  }
});

router.post("/admin/reset-password", async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: "Incorrect code" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }
  try {
    const codeHash = crypto.createHash("sha256").update(code).digest("hex");
    let db;
    try { db = await getDb(); } catch {}
    if (db) {
      const reset = await db.collection("admin_reset").findOne({ codeHash });
      if (!reset || reset.used) return res.status(400).json({ error: "Incorrect code" });
      if (new Date(reset.expiresAt).getTime() < Date.now()) {
        return res.status(400).json({ error: "Reset code has expired" });
      }
      const record = await getAdminRecord();
      const username = record?.username || process.env.ADMIN_USERNAME || "admin";
      await db.collection("admin").updateOne(
        { key: "credentials" },
        { $set: { key: "credentials", username, passwordHash: hashPassword(password), updatedAt: new Date() } },
        { upsert: true }
      );
      await db.collection("admin_reset").updateOne({ _id: reset._id }, { $set: { used: true } });
      return res.json({ ok: true, message: "Password reset successfully" });
    }
    const codes = readJSON(RESET_CODES_JSON, []);
    const idx = codes.findIndex((c) => c.codeHash === codeHash && !c.used);
    if (idx < 0) return res.status(400).json({ error: "Incorrect code" });
    if (codes[idx].expiresAt < Date.now()) return res.status(400).json({ error: "Reset code has expired" });
    codes[idx].used = true;
    writeJSON(RESET_CODES_JSON, codes);
    const record = await getAdminRecord();
    const username = record?.username || process.env.ADMIN_USERNAME || "admin";
    const newCreds = { key: "credentials", username, passwordHash: hashPassword(password), updatedAt: new Date() };
    writeJSON(ADMIN_CREDENTIALS_JSON, newCreds);
    return res.json({ ok: true, message: "Password reset successfully" });
  } catch (err) {
    console.error("Admin password reset failed:", err);
    return res.status(500).json({ error: "Password reset is unavailable" });
  }
});

router.get("/admin/email-status", adminAuth, async (req, res) => {
  if (process.env.RESEND_API_KEY) {
    if (!process.env.EMAIL_FROM) {
      return res.json({
        configured: false,
        provider: "resend",
        verified: false,
        reason: "EMAIL_FROM is not configured",
      });
    }
    return res.json({
      configured: true,
      provider: "resend",
      verified: null,
      reason: "Resend key configured",
    });
  }
  const configured = !!(process.env.EMAIL_USER && process.env.EMAIL_APP_PASSWORD);
  if (!configured) {
    return res.json({ configured: false, provider: "none", verified: false, reason: "Email provider not configured" });
  }
  const transport = getMailer();
  try {
    await transport.verify();
    res.json({ configured: true, verified: true, reason: null });
  } catch (err) {
    console.error("SMTP verification failed:", err.message);
    res.json({ configured: true, verified: false, reason: "SMTP verification failed" });
  }
});

router.post("/admin/test-email", adminAuth, async (req, res) => {
  const recipient = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    return res.status(400).json({ sent: false, reason: "Invalid recipient email" });
  }
  try {
    const result = await sendEmailViaProvider({
      to: recipient,
      subject: "IGBALODE ALHAJA email test",
      text: "This is a test email from IGBALODE ALHAJA LUXURY WEARS.",
      html: `<div style="font-family:Arial,sans-serif;color:#24211c"><h2>IGBALODE ALHAJA LUXURY WEARS</h2><p>This is a test email.</p><p style="color:#8a6d2b;font-style:italic">Elegance redefined, Pure sophistication.</p></div>`,
      replyTo: process.env.EMAIL_USER,
    });
    if (!result.sent) return res.status(502).json(result);
    res.json(result);
  } catch (err) {
    console.error("Admin email test failed:", err.message);
    res.status(502).json({ sent: false, reason: err.message || "Email provider delivery failed" });
  }
});

router.post("/admin/orders/:code/retry-email", adminAuth, async (req, res) => {
  try {
    const orders = await getOrders();
    const order = orders.find(
      (item) => item.code.toUpperCase() === req.params.code.toUpperCase()
    );
    if (!order) return res.status(404).json({ sent: false, reason: "Order not found" });
    if (await notificationAlreadySent(order.code, order.status)) {
      return res.json({ sent: true, duplicate: true, reason: "Already sent for this status" });
    }
    const result = await sendOrderStatusEmail(order);
    await recordOrderNotification(order.code, order.status, order.customer?.email || "", result);
    if (!result.sent) return res.status(502).json(result);
    res.json(result);
  } catch (err) {
    console.error("Order email retry failed:", err.message);
    res.status(502).json({ sent: false, reason: "Email provider delivery failed" });
  }
});

router.get("/admin/stats", adminAuth, async (req, res) => {
  try {
    const orders = await getOrders();
    const custom = await getProducts();
    const db = await getDb();
    let deletedIds = new Set();
    if (db) {
      const deleted = await db.collection("deleted_products").find({}, { projection: { id: 1 } }).toArray();
      deletedIds = new Set(deleted.map((item) => item.id));
    }
    const visibleCustom = custom.filter((product) => !deletedIds.has(product.id));
    const revenue = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const allProducts = await getAllProducts();
    const totalProducts = allProducts.length;
    res.json({
      orders: orders.length,
      pending: orders.filter((o) => o.status === "Pending").length,
      revenue,
      products: totalProducts,
      customProducts: visibleCustom.length,
    });
  } catch (err) {
    console.error("GET /admin/stats error:", err);
    res.status(500).json({ error: err.message });
  }
});

router.post("/admin/blob-upload", adminAuth, async (req, res) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: "BLOB_READ_WRITE_TOKEN is not configured" });
  }
  try {
    const result = await handleUpload({
      body: req.body,
      request: req,
      token: process.env.BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname, clientPayload, multipart) => ({
        allowedContentTypes: ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime", "video/x-matroska"],
        maximumSizeInBytes: 200 * 1024 * 1024,
        addRandomSuffix: true,
        allowOverwrite: false,
        multipart,
        validUntil: Date.now() + 60 * 60 * 1000,
      }),
    });
    res.json(result);
  } catch (err) {
    console.error("Blob client upload token failed:", err);
    res.status(500).json({ error: "Could not prepare upload" });
  }
});

router.post("/admin/upload", adminAuth, upload.fields([
  { name: "images", maxCount: 6 },
  { name: "videos", maxCount: 6 },
]), async (req, res) => {
  const files = req.files || {};
  try {
    const urls = [];
    const videos = [];
    for (const file of files.images || []) {
      const url = await saveUpload(file);
      urls.push(url);
    }
    for (const file of files.videos || []) {
      const url = await saveUpload(file);
      videos.push(url);
    }
    res.json({ ok: true, urls, videos });
  } catch (err) {
    console.error("Admin media upload failed:", err);
    res.status(500).json({ error: "Could not save uploaded media" });
  }
});

router.post("/admin/products", adminAuth, async (req, res) => {
  const p = req.body || {};
  if (
    typeof p.name !== "string" ||
    !p.name.trim() ||
    !Number.isFinite(Number(p.price)) ||
    Number(p.price) <= 0
  )
    return res.status(400).json({ error: "Name and price required" });

  const id = p.id || "custom-" + Date.now();
  const slug =
    p.slug ||
    p.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-") +
      "-" +
      Math.random().toString(36).slice(2, 6);

  const parseList = (v) =>
    Array.isArray(v)
      ? v.flatMap((item) =>
          String(item || "")
            .split(/[,\s]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        )
      : String(v || "")
          .split(/[,\s]+/)
          .map((s) => s.trim())
          .filter(Boolean);

  const images = parseList(p.images);
  const videos = parseList(p.videos);
  if (!images.length && !videos.length)
    return res.status(400).json({ error: "At least one image or video is required" });

  const product = {
    id,
    slug,
    name: p.name,
    category: p.category || "Luxury Wears",
    price: Number(p.price),
    oldPrice: p.oldPrice ? Number(p.oldPrice) : null,
    badge: p.badge || null,
    popularity: Number(p.popularity || 80),
    isNew: p.isNew !== undefined ? !!p.isNew : true,
    stock: Number.isFinite(Number(p.stock)) ? Math.max(0, Math.floor(Number(p.stock))) : 0,
    colors: parseList(p.colors),
    sizes: parseList(p.sizes),
    description: p.description || "",
    images,
    videos,
  };

  try {
    await setProduct(product);
    res.json({ ok: true, product });
  } catch (err) {
    console.error("Admin product save failed:", err);
    res.status(500).json({ error: "Could not save product" });
  }
});

router.delete("/admin/products/:id", adminAuth, async (req, res) => {
  try {
    const id = String(req.params.id || "");
    if (!id) return res.status(400).json({ error: "Product id is required" });
    await deleteProduct(id);
    res.json({ ok: true });
  } catch (err) {
    console.error("Admin product delete failed:", err);
    res.status(500).json({ error: "Could not delete product" });
  }
});

router.get("/admin/orders", adminAuth, async (req, res) => {
  try {
    const orders = await getOrders();
    res.json(orders);
  } catch (err) {
    console.error("GET /admin/orders error:", err && err.message);
    res.status(500).json({ error: err && err.message ? err.message : "Failed to load orders" });
  }
});

router.patch("/admin/orders/:code", adminAuth, async (req, res) => {
  const { status, note } = req.body || {};
  const trackingNumber =
    typeof req.body?.trackingNumber === "string" ? req.body.trackingNumber.trim() :
    typeof req.body?.tracking_number === "string" ? req.body.tracking_number.trim() : "";
  const orders = await getOrders();
  const order = orders.find(
    (o) => o.code.toUpperCase() === req.params.code.toUpperCase()
  );
  if (!order) return res.status(404).json({ error: "Order not found" });

  const allowedStatuses = [
    "Pending",
    "Confirmed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
  if (status && !allowedStatuses.includes(status))
    return res.status(400).json({ error: "Invalid order status" });

  const previousStatus = order.status;
  const statusChanged = !!status && status !== previousStatus;
  if (statusChanged) {
    order.status = status;
    order.history = order.history || [];
    order.history.push({ status, at: new Date().toISOString() });
  }
  if (note !== undefined) order.note = note;
  if (trackingNumber) order.trackingNumber = trackingNumber;
  order.updatedAt = new Date().toISOString();

  if (status === "Cancelled" && previousStatus !== "Cancelled") {
    await restoreStock(order.items);
  }
  await setOrders(orders);
  let emailResult = null;
  const shouldSendStatusEmail =
    (statusChanged &&
      ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"].includes(order.status))
    ||
    (!statusChanged &&
      status &&
      await notificationFailed(order.code, status));
  if (shouldSendStatusEmail) {
    try {
      if (await notificationAlreadySent(order.code, order.status)) {
        emailResult = { sent: true, reason: "Already sent for this status", duplicate: true };
      } else {
        emailResult = await sendOrderStatusEmail(order);
        await recordOrderNotification(order.code, order.status, order.customer?.email || "", emailResult);
      }
    } catch (err) {
      console.error("Order status email failed:", err);
      emailResult = { sent: false, reason: "Email provider delivery failed" };
      await recordOrderNotification(order.code, order.status, order.customer?.email || "", emailResult);
    }
  }
  res.json({ ok: true, order, email: emailResult });
});

router.get("/admin/messages", adminAuth, (req, res) => {
  const msgs = readJSON(MSGS_JSON, []);
  res.json(msgs);
});

router.post("/checkout/paystack", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const amount = Number(req.body?.amount);
  const orderCode = typeof req.body?.orderCode === "string" ? req.body.orderCode.trim() : "";
  if (!process.env.PAYSTACK_SECRET_KEY)
    return res.status(503).json({ error: "Payment not configured yet" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Number.isFinite(amount) || amount <= 0)
    return res.status(400).json({ error: "Valid email and positive amount required" });
  try {
    const callbackBase = process.env.PUBLIC_BASE_URL || req.get("origin");
    const payload = { email, amount: Math.round(amount * 100) };
    if (orderCode) payload.metadata = { orderCode };
    if (callbackBase) payload.callback_url = `${callbackBase}/checkout.html`;
    const r = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const data = await r.json();
    if (!r.ok || !data.status || !data.data?.authorization_url)
      return res.status(502).json({ error: data.message || "Paystack initialization failed" });
    if (orderCode) {
      try {
        const orders = await getOrders();
        const order = orders.find((item) => item.code.toUpperCase() === orderCode.toUpperCase());
        if (order) {
          order.paymentReference = data.data.reference;
order.updatedAt = new Date().toISOString();
  await setOrders(orders);
        }
      } catch (err) {
        console.error("Could not store Paystack reference:", err);
      }
    }
    res.json({
      authorization_url: data.data.authorization_url,
      reference: data.data.reference,
    });
  } catch {
    res.status(500).json({ error: "Payment gateway error" });
  }
});

router.post("/checkout/paystack/verify", async (req, res) => {
  const reference = typeof req.body?.reference === "string" ? req.body.reference.trim() : "";
  const orderCode = typeof req.body?.orderCode === "string" ? req.body.orderCode.trim() : "";
  if (!reference) return res.status(400).json({ error: "Payment reference is required" });
  if (!process.env.PAYSTACK_SECRET_KEY)
    return res.status(503).json({ error: "Payment verification is not configured" });
  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
    });
    const data = await response.json();
    const transaction = data?.data;
    if (!response.ok || data?.status !== true || transaction?.status !== "success")
      return res.status(400).json({ verified: false, status: transaction?.status || "failed", reference });

    const orders = await getOrders();
    let order = orderCode
      ? orders.find((item) => item.code.toUpperCase() === orderCode.toUpperCase())
      : null;
    if (!order) {
      order = orders.find((item) => item.paymentReference === reference);
    }
    if (!order) return res.status(404).json({ verified: false, reason: "Order not found", reference });

    const paidAmount = Number(transaction.amount || 0) / 100;
    if (paidAmount !== Number(order.total)) {
      return res.status(400).json({ verified: false, reason: "Verified amount does not match order total", reference });
    }

    order.paymentStatus = "paid";
    order.paymentReference = reference;
    order.paymentVerifiedAt = new Date().toISOString();
    order.updatedAt = new Date().toISOString();
    await setOrders(orders);

    let emailResult = { sent: false, reason: "Email not sent" };
    if (!(await notificationAlreadySent(order.code, "payment_verified"))) {
      emailResult = await sendBusinessPaymentEmail(order, {
        amount: paidAmount,
        reference,
        method: "Paystack",
      });
      await recordOrderNotification(order.code, "payment_verified", process.env.EMAIL_TO || "", emailResult);
    } else {
      emailResult = { sent: true, duplicate: true, reason: "Payment notification already sent" };
    }
    res.json({ verified: true, status: "paid", reference, orderCode: order.code, email: emailResult });
  } catch (err) {
    console.error("Paystack verification failed:", err);
    res.status(502).json({ verified: false, reason: "Payment verification failed", reference });
  }
});


router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({ error: err.message });
  }
  if (err) return res.status(400).json({ error: err.message || "Invalid request" });
  return next();
});

module.exports = router;




