import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../../src/lib/prisma";

async function create(): Promise<void> {
  const suffix = `browser-${Date.now()}`;
  const email = `${suffix}@example.test`;
  const password = "CropNestBrowserE2E!57";
  const farmer = await prisma.user.create({
    data: {
      email,
      name: "Browser E2E Farmer",
      role: "FARMER",
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
      passwordHash: await bcrypt.hash(password, 10),
    },
  });
  await prisma.farmerProfile.create({ data: { userId: farmer.id } });
  const ownerUser = await prisma.user.create({
    data: {
      email: `owner-${suffix}@example.test`,
      name: "Browser E2E Storage Owner",
      role: "STORAGE_OWNER",
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
    },
  });
  const owner = await prisma.storageOwner.create({ data: { userId: ownerUser.id } });
  const crop = await prisma.crop.create({
    data: { name: `Browser E2E Potato ${suffix}`, slug: suffix },
  });
  const storageType = await prisma.storageType.create({
    data: { name: `Browser E2E Cold Store ${suffix}`, slug: suffix },
  });
  await prisma.storageCropCompatibility.create({
    data: { storageTypeId: storageType.id, cropId: crop.id },
  });
  const farm = await prisma.farm.create({
    data: {
      farmerId: farmer.id,
      name: "Browser E2E Farm",
      village: "Nashik",
      district: "Nashik",
      state: "Maharashtra",
      pincode: "422001",
    },
  });
  const lot = await prisma.produceLot.create({
    data: {
      lotNumber: `BROWSER-${suffix}`,
      farmerId: farmer.id,
      cropId: crop.id,
      farmId: farm.id,
      originalQuantityKg: new Prisma.Decimal("25.500"),
      currentQuantityKg: new Prisma.Decimal("25.500"),
    },
  });
  const facility = await prisma.storageFacility.create({
    data: {
      ownerId: owner.id,
      storageTypeId: storageType.id,
      name: `Browser E2E Store ${suffix}`,
      address: "Pune, Maharashtra, India",
      district: "Pune",
      state: "Maharashtra",
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
      totalCapacityKg: new Prisma.Decimal("5000.000"),
      availableCapacityKg: new Prisma.Decimal("4500.000"),
    },
  });
  await prisma.storagePrice.create({
    data: {
      facilityId: facility.id,
      unit: "PER_KG_PER_DAY",
      price: new Prisma.Decimal("0.10"),
      effectiveFrom: new Date(Date.now() - 86_400_000),
      isActive: true,
    },
  });
  const rateCard = await prisma.transportRateCard.create({
    data: {
      vehicleType: "Truck",
      baseFare: new Prisma.Decimal("50.00"),
      ratePerKm: new Prisma.Decimal("2.00"),
      perKgRate: new Prisma.Decimal("0.10"),
      minCharge: new Prisma.Decimal("100.00"),
      effectiveFrom: new Date(Date.now() - 86_400_000),
      isActive: true,
    },
  });
  await prisma.marketPrice.createMany({
    data: [1, 2, 3, 4, 5, 6].map((daysAgo, index) => ({
      cropId: crop.id,
      marketName: "Nashik Browser E2E Market",
      district: "Nashik",
      state: "Maharashtra",
      modalPrice: new Prisma.Decimal(String(1200 + index * 10)),
      priceDate: new Date(Date.now() - daysAgo * 86_400_000),
      source: "Browser E2E local fixture",
    })),
  });
  console.log(
    JSON.stringify({
      suffix,
      email,
      password,
      lotId: lot.id,
      facilityId: facility.id,
      rateCardId: rateCard.id,
    }),
  );
}

async function cleanup(suffix: string, rateCardId: string): Promise<void> {
  const users = await prisma.user.findMany({
    where: { OR: [{ email: `${suffix}@example.test` }, { email: `owner-${suffix}@example.test` }] },
    select: { id: true },
  });
  const farmerIds = users.map((user) => user.id);
  const owner = await prisma.storageOwner.findFirst({
    where: { userId: { in: farmerIds } },
    select: { id: true },
  });
  const crop = await prisma.crop.findFirst({ where: { slug: suffix }, select: { id: true } });
  const storageType = await prisma.storageType.findFirst({
    where: { slug: suffix },
    select: { id: true },
  });
  const facility = await prisma.storageFacility.findFirst({
    where: { name: `Browser E2E Store ${suffix}` },
    select: { id: true },
  });
  if (crop) await prisma.marketPrice.deleteMany({ where: { cropId: crop.id } });
  if (facility) {
    await prisma.storagePrice.deleteMany({ where: { facilityId: facility.id } });
    await prisma.storageFacility.deleteMany({ where: { id: facility.id } });
  }
  await prisma.transportRateCard.deleteMany({ where: { id: rateCardId } });
  if (crop && storageType) {
    await prisma.storageCropCompatibility.deleteMany({
      where: { cropId: crop.id, storageTypeId: storageType.id },
    });
  }
  if (crop) await prisma.produceLot.deleteMany({ where: { cropId: crop.id } });
  await prisma.farm.deleteMany({ where: { farmerId: { in: farmerIds } } });
  if (storageType) await prisma.storageType.deleteMany({ where: { id: storageType.id } });
  if (crop) await prisma.crop.deleteMany({ where: { id: crop.id } });
  if (owner) await prisma.storageOwner.deleteMany({ where: { id: owner.id } });
  await prisma.user.deleteMany({ where: { id: { in: farmerIds } } });
}

const action = process.argv[2] ?? "create";
const value = process.argv[3];
const rateCardId = process.argv[4];
(action === "cleanup" && value && rateCardId ? cleanup(value, rateCardId) : create())
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
