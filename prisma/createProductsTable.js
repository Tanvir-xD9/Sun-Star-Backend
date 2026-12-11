import "dotenv/config";
import fs from "fs";
import prisma from "../config/dbConfig.js";

async function runProductsMigration() {
  console.log("Creating 'products' and 'product_images' tables in PostgreSQL...");

  const sql = fs.readFileSync("prisma/migrations/20261129_add_products.sql", "utf8");

  await prisma.$executeRawUnsafe(sql);

  console.log("Tables 'products' and 'product_images' created successfully!");
  process.exit(0);
}

runProductsMigration().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
