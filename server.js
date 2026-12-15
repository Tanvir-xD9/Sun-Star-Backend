import cookieParser from "cookie-parser";
import cors from "cors";
import "dotenv/config";
import express from "express";
import fs from "fs";
import https from "https";
import routes from "./routes/index.js";
import { migrate } from "./database/migrate.js";
import path from "path";

await migrate();

const app = express();
const PORT = process.env.PORT || 5000;

// Required on Render & cPanel so secure cookies work behind their HTTPS proxy
app.set("trust proxy", 1);

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// On cPanel the built website sits in ./public and this app serves it too.
// The website calls the API as /path/api/..., so drop that prefix here
// (on Vercel a rewrite rule does the same job).
const siteDir = path.join(process.cwd(), "public");
const servesSite = fs.existsSync(path.join(siteDir, "index.html"));

app.use((req, res, next) => {
  if (req.url === "/path" || req.url.startsWith("/path/")) {
    req.url = req.url.slice("/path".length) || "/";
  }
  next();
});

app.get("/health", (req, res) => res.json({ status: "ok" }));
if (!servesSite) {
  app.get("/", (req, res) => res.json({ status: "ok" }));
}
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use(routes);

if (servesSite) {
  app.use(express.static(siteDir));
  // Any other page address (e.g. /product/abc) loads the website, which routes it.
  app.get("/{*page}", (req, res) => res.sendFile(path.join(siteDir, "index.html")));
}

const isProduction = process.env.NODE_ENV === "production";
const hasLocalCerts =
  fs.existsSync("./cert/server.key") && fs.existsSync("./cert/server.crt");

if (isProduction || !hasLocalCerts) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HTTP Server running on port ${PORT}`);
  });
} else {
  const sslOptions = {
    key: fs.readFileSync("./cert/server.key"),
    cert: fs.readFileSync("./cert/server.crt"),
  };

  https.createServer(sslOptions, app).listen(PORT, "0.0.0.0", () => {
    console.log(`Local HTTPS Server running on port ${PORT}`);
  });
}