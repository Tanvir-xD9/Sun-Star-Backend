import "dotenv/config";
import prisma from "../config/dbConfig.js";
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
  console.log("Starting Sunstar database seed...");

  // 1. Seed or update the Admin Account
  const hashedPassword = await argon2.hash("admin123");

  const admin = await prisma.user.upsert({
    where: { userName: "admin" },
    update: {
      password: hashedPassword,
      role: "ADMIN",
      isActive: true,
      name: "Sunstar Administrator",
    },
    create: {
      name: "Sunstar Administrator",
      userName: "admin",
      password: hashedPassword,
      role: "ADMIN",
      isActive: true,
    },
  });
  console.log("Admin account ready:", admin.userName, "(Role:", admin.role, ")");

  // 2. Remove legacy DN_Noa_Panel user if present
  try {
    const legacyUser = await prisma.user.findUnique({ where: { userName: "DN_Noa_Panel" } });
    if (legacyUser) {
      await prisma.user.delete({ where: { userName: "DN_Noa_Panel" } });
      console.log("Removed legacy user: DN_Noa_Panel");
    }
  } catch (err) {
    console.log("Note on legacy user check:", err.message);
  }

  // 3. Seed the 6 Sunstar Categories
  console.log("Seeding categories...");
  for (const cat of targetCategories) {
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        isActive: true,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        isActive: true,
      },
    });
    console.log(" - Category:", category.name, `[slug: ${category.slug}]`);
  }

  console.log("Seed completed successfully!");
}

seed()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
