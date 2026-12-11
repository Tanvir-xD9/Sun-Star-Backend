import cookieParser from "cookie-parser";
import cors from "cors";
import "dotenv/config";
import express from "express";
import fs from "fs";
import https from "https";
import routes from "./routes/index.js";
import path from "path";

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

app.get("/", (req, res) => res.json({ status: "ok" }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
app.use(routes);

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