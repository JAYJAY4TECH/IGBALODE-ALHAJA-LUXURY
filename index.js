require("dotenv").config();
const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");

const apiRoutes = require("./routes/api");

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
const frontendOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || !frontendOrigins.length || frontendOrigins.includes(origin))
      return callback(null, true);
    return callback(null, false);
  },
}));
app.use(morgan("dev"));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// API
app.use("/api", apiRoutes);
app.use((err, req, res, next) => {
  if (req.path.startsWith("/api/")) {
    const status = Number(err.status || err.statusCode) || 500;
    return res.status(status).json({ error: err.message || "Invalid request" });
  }
  return next(err);
});

app.get("/index.html", (req, res) => res.redirect(301, "/"));

// Static frontend
app.use("/vercel-blob", express.static(path.join(__dirname, "node_modules", "@vercel", "blob", "dist"), {
  fallthrough: true,
  maxAge: "1d",
  setHeaders(res) {
    res.setHeader("Cache-Control", "public, max-age=86400");
  },
}));
app.use(express.static(path.join(__dirname, "public"), {
  maxAge: "1d",
  setHeaders(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if ([".html", ".js", ".css"].includes(ext)) {
      if (ext === ".html") res.setHeader("Content-Type", "text/html; charset=utf-8");
      if (ext === ".js") res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      if (ext === ".css") res.setHeader("Content-Type", "text/css; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache");
    }
  },
}));

const cleanRoutes = {
  "/shop": "shop.html",
  "/product": "product.html",
  "/cart": "cart.html",
  "/checkout": "checkout.html",
  "/about": "about.html",
  "/contact": "contact.html",
  "/wishlist": "wishlist.html",
  "/track": "track.html",
  "/admin": "admin.html",
};
Object.entries(cleanRoutes).forEach(([route, file]) => {
  app.get(route, (req, res) => {
    res.sendFile(path.join(__dirname, "public", file));
  });
});

// SPA-ish fallback for clean URLs
app.get(/.*/, (req, res) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "API route not found" });
  if (path.extname(req.path)) return res.status(404).send("Not found");
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3245;
  app.listen(PORT, () => {
    console.log(`\n✨ IGBALODE ALHAJA LUXURY WEARS running → http://localhost:${PORT}\n`);
  });
}

module.exports = app;
