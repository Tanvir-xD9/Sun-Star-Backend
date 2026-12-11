import "dotenv/config";
import prisma from "../config/dbConfig.js";

const sunfordNames = [
  "Torch Lights",
  "Searchlights",
  "Emergency Lights",
  "Table Lamps",
  "Head Lamps",
  "Rechargeable Fans",
  "LED Bulbs",
  "Batteries & Accessories",
];

async function cleanupOldCategories() {
  // Set older news portal categories to inactive so only Sunford store categories show
  await prisma.category.updateMany({
    where: {
      NOT: {
        name: { in: sunfordNames },
      },
    },
    data: {
      isActive: false,
    },
  });

  console.log("Old portal categories set to inactive. Active categories are now Sunford categories!");
  process.exit(0);
}

cleanupOldCategories().catch(console.error);
