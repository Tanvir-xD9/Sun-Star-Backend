import "dotenv/config";
import prisma from "../config/dbConfig.js";

const sunfordCategories = [
  {
    name: "Torch Lights",
    slug: "torch-lights",
    description: "High performance rechargeable flashlights, Micro series, BH series and waterproof torches.",
  },
  {
    name: "Searchlights",
    slug: "searchlights",
    description: "Heavy-duty long range rechargeable LED searchlights for security, outdoor, and industrial use.",
  },
  {
    name: "Emergency Lights",
    slug: "emergency-lights",
    description: "Rechargeable backup emergency lights and multi-functional lanterns.",
  },
  {
    name: "Table Lamps",
    slug: "table-lamps",
    description: "Modern AC and AC/DC rechargeable desk study lamps and night lights.",
  },
  {
    name: "Head Lamps",
    slug: "head-lamps",
    description: "Hands-free rechargeable wearable LED headlamps for climbing, mining, and outdoor exploration.",
  },
  {
    name: "Rechargeable Fans",
    slug: "rechargeable-fans",
    description: "Portable rechargeable table fans, desk cooling fans, and handheld mini fans.",
  },
  {
    name: "LED Bulbs",
    slug: "led-bulbs",
    description: "Energy-saving AC and AC/DC inverter rechargeable emergency LED bulbs.",
  },
  {
    name: "Batteries & Accessories",
    slug: "batteries-accessories",
    description: "High-capacity lithium batteries, replacement Ni-MH packs, and sealed acid power cells.",
  },
];

async function seedCategories() {
  console.log("Seeding Sunford-style categories...");

  for (const cat of sunfordCategories) {
    const existing = await prisma.category.findFirst({
      where: {
        OR: [{ name: cat.name }, { slug: cat.slug }],
      },
    });

    if (existing) {
      console.log(`Updating existing category: ${cat.name}`);
      await prisma.category.update({
        where: { id: existing.id },
        data: {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          isActive: true,
        },
      });
    } else {
      console.log(`Creating category: ${cat.name}`);
      await prisma.category.create({
        data: {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          isActive: true,
        },
      });
    }
  }

  console.log("Categories seeded successfully!");
  await prisma.$disconnect();
}

seedCategories().catch(async (e) => {
  console.error("Error seeding categories:", e);
  await prisma.$disconnect();
  process.exit(1);
});
