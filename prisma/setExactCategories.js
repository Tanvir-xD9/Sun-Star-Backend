import "dotenv/config";
import prisma from "../config/dbConfig.js";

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
    description: "Comfortable wearable hands-free rechargeable LED headlamps.",
  },
  {
    name: "Battery & accessories",
    slug: "battery-accessories",
    description: "Replacement lithium-ion batteries, chargers, mounts, and power accessories.",
  },
];

async function updateToExactCategories() {
  console.log("Updating categories to the exact requested list...");

  const targetNames = targetCategories.map((c) => c.name);

  // 1. Deactivate all other categories so only these 6 exist in the store
  await prisma.category.updateMany({
    where: {
      NOT: {
        name: { in: targetNames },
      },
    },
    data: {
      isActive: false,
    },
  });

  // 2. Upsert each of the 6 categories
  for (const item of targetCategories) {
    const existing = await prisma.category.findFirst({
      where: {
        OR: [{ name: item.name }, { slug: item.slug }],
      },
    });

    if (existing) {
      console.log(`Updating category: ${item.name}`);
      await prisma.category.update({
        where: { id: existing.id },
        data: {
          name: item.name,
          slug: item.slug,
          description: item.description,
          isActive: true,
        },
      });
    } else {
      console.log(`Creating category: ${item.name}`);
      await prisma.category.create({
        data: {
          name: item.name,
          slug: item.slug,
          description: item.description,
          isActive: true,
        },
      });
    }
  }

  // 3. Confirm active categories
  const activeList = await prisma.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true },
  });

  console.log("\nActive categories in database now:");
  console.table(activeList);

  process.exit(0);
}

updateToExactCategories().catch((err) => {
  console.error("Error updating categories:", err);
  process.exit(1);
});
