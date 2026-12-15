import "dotenv/config";
import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import argon2 from "argon2";

const targetCategories = [
  {
    name: "Flashlight",
    slug: "flashlight",
    description: "Premium high-grade rechargeable flashlights and torches.",
  },
  {
    name: "Zoomable Flashlight",
    slug: "zoomable-flashlight",
    description: "Adjustable focal zoom beam flashlights for wide flood or long-range spot.",
  },
  {
    name: "Multifunctional Flashlight",
    slug: "multifunctional-flashlight",
    description: "Multi-purpose torches with work-lights, power-bank feature, or emergency beacons.",
  },
  {
    name: "Searchlight",
    slug: "searchlight",
    description: "Heavy-duty high-power rechargeable long-distance LED searchlights.",
  },
  {
    name: "Head lamps",
    slug: "head-lamps",
    description: "Hands-free wearable headlamps for outdoor, repair, and tactical applications.",
  },
  {
    name: "Battery & accessories",
    slug: "battery-and-accessories",
    description: "High capacity lithium-ion battery packs, chargers, cases, and mount accessories.",
  },
];

async function seed() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? "",
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
    ssl:
      process.env.DB_SSL === "true"
        ? { minVersion: "TLSv1.2", rejectUnauthorized: true }
        : undefined,
  });

  try {
    console.log("Applying MySQL schema.sql...");
    const schemaPath = path.resolve("database/schema.sql");
    // Use DB_NAME instead of the sunstar_db written in schema.sql. On cPanel the
    // database is made in the panel first (with a prefix) and the user may not be
    // allowed to create databases, so that step may fail and is skipped.
    const dbName = process.env.DB_NAME || "sunstar_db";
    const schemaSql = fs
      .readFileSync(schemaPath, "utf8")
      .replace(/^CREATE DATABASE[^;]*;\s*/im, "")
      .replace(/^USE [^;]*;\s*/im, "");
    try {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
      );
    } catch (err) {
      console.log(`Skipping CREATE DATABASE (${err.code}); using existing ${dbName}.`);
    }
    await connection.query(`USE \`${dbName}\``);
    await connection.query(schemaSql);
    console.log(`MySQL tables ready in ${dbName}.`);

    const hashedPassword = await argon2.hash("admin123");
    await connection.query(
      `INSERT INTO users (name, userName, password, role, isActive)
       VALUES (?, ?, ?, 'ADMIN', 1)
       ON DUPLICATE KEY UPDATE
         password = VALUES(password),
         role = 'ADMIN',
         isActive = 1,
         name = VALUES(name)`,
      ["Sunstar Administrator", "admin", hashedPassword],
    );
    console.log("Admin account ready: admin / admin123");

    const catMap = {};
    for (const cat of targetCategories) {
      await connection.query(
        `INSERT INTO categories (name, slug, description, isActive)
         VALUES (?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           description = VALUES(description),
           isActive = 1`,
        [cat.name, cat.slug, cat.description],
      );
      const [rows] = await connection.query(
        "SELECT id FROM categories WHERE slug = ? LIMIT 1",
        [cat.slug],
      );
      catMap[cat.slug] = rows[0].id;
    }
    console.log("Seeded 6 Sunstar categories.");

    const productsToSeed = [
      {
        title: "Sunstar SS-7730N Heavy Duty High-Power Laser Cannon Searchlight",
        slug: "sunstar-ss-7730n-cannon-searchlight",
        sku: "SS-7730N",
        categoryId: catMap["searchlight"],
        price: 3800.0,
        discountPrice: 3250.0,
        stock: 45,
        isFeatured: 1,
        description:
          "High-performance Japanese standard laser cannon searchlight with 15W high-candela LED, producing 1,700 ultra-bright lumens reaching up to 2,000 meters beam distance.",
        thumbnail: "/uploads/news/sunstar-ss7730n-searchlight.jpg",
        images: [
          "/uploads/news/sunstar-ss7730n-searchlight.jpg",
          "/uploads/news/sunstar-specs-packaging.jpg",
          "/uploads/news/sunstar-typec-zoom-features.jpg",
        ],
      },
      {
        title: "Sunstar SS-422ZL 20W Telescopic Zoomable Aluminum Flashlight",
        slug: "sunstar-ss-422zl-telescopic-zoomable-flashlight",
        sku: "SS-422ZL",
        categoryId: catMap["zoomable-flashlight"],
        price: 1950.0,
        discountPrice: 1650.0,
        stock: 60,
        isFeatured: 1,
        description:
          "Premium 20W white laser wick telescopic zoomable flashlight with rapid slide focus mechanism, Type-C fast charging, and IPX5 waterproof casing.",
        thumbnail: "/uploads/news/sunstar-ss422zl-torch.jpg",
        images: [
          "/uploads/news/sunstar-ss422zl-torch.jpg",
          "/uploads/news/sunstar-typec-zoom-features.jpg",
          "/uploads/news/sunstar-specs-packaging.jpg",
        ],
      },
      {
        title: "Sunstar SS-422ZL Dual-Beam Multi-Function Torch with Emergency Sidelight",
        slug: "sunstar-ss-422zl-dual-beam-multifunctional",
        sku: "SS-422ZL-SIDE",
        categoryId: catMap["multifunctional-flashlight"],
        price: 2200.0,
        discountPrice: 1850.0,
        stock: 35,
        isFeatured: 1,
        description:
          "High-lumen front focus beam paired with dual-color White + Red emergency COB sidelight for roadside hazards and tent camping.",
        thumbnail: "/uploads/news/sunstar-sidelight-emergency.jpg",
        images: [
          "/uploads/news/sunstar-sidelight-emergency.jpg",
          "/uploads/news/sunstar-ss422zl-torch.jpg",
        ],
      },
      {
        title: "Sunstar Aviation Aluminum Tactical EDC Flashlight 10W",
        slug: "sunstar-tactical-aluminum-edc-flashlight-10w",
        sku: "SS-101-EDC",
        categoryId: catMap["flashlight"],
        price: 1450.0,
        discountPrice: 1200.0,
        stock: 80,
        isFeatured: 0,
        description:
          "Pocket-sized tactical flashlight with 800 lumens output, aircraft aluminum body, and 500m beam distance.",
        thumbnail: "/uploads/news/sunstar-camping-outdoor.jpg",
        images: [
          "/uploads/news/sunstar-camping-outdoor.jpg",
          "/uploads/news/sunstar-typec-zoom-features.jpg",
        ],
      },
      {
        title: "Sunstar Certified 18650 3.7V 2600mAh Rechargeable Lithium Battery & Cable Set",
        slug: "sunstar-certified-18650-rechargeable-battery-pack",
        sku: "SS-BAT-18650",
        categoryId: catMap["battery-and-accessories"],
        price: 650.0,
        discountPrice: 550.0,
        stock: 120,
        isFeatured: 0,
        description:
          "Genuine Japanese specification high-drain 18650 3.7V rechargeable lithium-ion battery cell with smart PCB protection and Type-C cable.",
        thumbnail: "/uploads/news/sunstar-typec-zoom-features.jpg",
        images: [
          "/uploads/news/sunstar-typec-zoom-features.jpg",
          "/uploads/news/sunstar-specs-packaging.jpg",
        ],
      },
    ];

    for (const item of productsToSeed) {
      await connection.query(
        `INSERT INTO products (title, slug, sku, description, price, discountPrice, stock, thumbnail, isFeatured, isActive, categoryId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           price = VALUES(price),
           discountPrice = VALUES(discountPrice),
           stock = VALUES(stock),
           thumbnail = VALUES(thumbnail),
           categoryId = VALUES(categoryId)`,
        [
          item.title,
          item.slug,
          item.sku,
          item.description,
          item.price,
          item.discountPrice,
          item.stock,
          item.thumbnail,
          item.isFeatured,
          item.categoryId,
        ],
      );

      const [prodRows] = await connection.query(
        "SELECT id FROM products WHERE slug = ? LIMIT 1",
        [item.slug],
      );
      const productId = prodRows[0].id;

      await connection.query("DELETE FROM product_images WHERE productId = ?", [
        productId,
      ]);
      if (item.images.length > 0) {
        const vals = item.images.map((url) => [url, productId]);
        await connection.query(
          "INSERT INTO product_images (url, productId) VALUES ?",
          [vals],
        );
      }
    }

    console.log("Seeded Sunstar products into MySQL!");
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error("MySQL Seed Error:", err);
  process.exit(1);
});
