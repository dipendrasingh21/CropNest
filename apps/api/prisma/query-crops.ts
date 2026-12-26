import { prisma } from "../src/lib/prisma";

async function main() {
  const crops = await prisma.crop.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      varieties: {
        where: { isActive: true },
        select: { id: true, name: true },
      },
    },
    orderBy: { name: "asc" },
  });

  console.log(`Found ${crops.length} active crops:`);
  for (const crop of crops) {
    console.log(`  - ${crop.name} (slug: ${crop.slug})`);
    if (crop.varieties.length > 0) {
      console.log(`    Varieties: ${crop.varieties.map((v) => v.name).join(", ")}`);
    }
  }

  await prisma.$disconnect();
}

main().catch(console.error);
