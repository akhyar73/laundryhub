import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@laundryhub.com" },
    update: {},
    create: {
      name: "Administrator",
      email: "admin@laundryhub.com",
      passwordHash: adminHash,
      role: "ADMIN",
      phone: "08123456789",
    },
  });

  const kasirHash = await bcrypt.hash("kasir123", 10);
  await prisma.user.upsert({
    where: { email: "kasir@laundryhub.com" },
    update: {},
    create: {
      name: "Kasir Utama",
      email: "kasir@laundryhub.com",
      passwordHash: kasirHash,
      role: "KASIR",
      phone: "08129876543",
    },
  });

  const services = [
    { name: "Cuci Kiloan Regular", type: "KILOAN" as const, price: 7000, unit: "kg", description: "Cuci + kering, estimasi 2-3 hari" },
    { name: "Cuci Kiloan Express", type: "EXPRESS" as const, price: 12000, unit: "kg", description: "Selesai dalam 1 hari" },
    { name: "Cuci Sepatu", type: "SATUAN" as const, price: 30000, unit: "pasang", description: "Cuci sepatu + pengeringan" },
    { name: "Cuci Tas", type: "SATUAN" as const, price: 25000, unit: "buah", description: "Cuci tas kecil-sedang" },
    { name: "Cuci Selimut/Bed Cover", type: "SATUAN" as const, price: 35000, unit: "buah", description: "Cuci selimut / bed cover" },
    { name: "Setrika Saja", type: "KILOAN" as const, price: 5000, unit: "kg", description: "Setrika tanpa cuci" },
  ];

  for (const svc of services) {
    await prisma.service.create({ data: svc }).catch(() => null);
  }

  console.log("\nSeed selesai!");
  console.log("Login Admin : admin@laundryhub.com  | admin123");
  console.log("Login Kasir : kasir@laundryhub.com  | kasir123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
