/**
 * Seed a few sample registrations so the admin views have data to show.
 *
 * Idempotent: re-running upserts the same fixed reference codes instead of
 * creating duplicates. Every sample shares the password below.
 *
 *   pnpm prisma:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_PASSWORD = "password123";

const SAMPLES = [
  {
    referenceCode: "REG-SEED2345",
    name: "สมชาย ใจดี",
    email: "somchai@example.com",
    phone: "081-234-5678",
    organization: "Acme Corporation",
    position: "Software Engineer",
    tShirtSize: "L",
    dietaryRequirement: "Vegetarian",
    note: "Arriving early.",
  },
  {
    referenceCode: "REG-SEED6789",
    name: "Maria Garcia",
    email: "maria@example.com",
    phone: "+66 2 123 4567",
    organization: "Globex Co., Ltd.",
    position: "Product Manager",
    tShirtSize: "M",
    dietaryRequirement: null,
    note: null,
  },
  {
    referenceCode: "REG-MEET2345",
    name: "John Smith",
    email: "john@example.com",
    phone: "089-999-0000",
    organization: "Initech",
    position: "Data Analyst",
    tShirtSize: "XL",
    dietaryRequirement: "No nuts",
    note: "Wheelchair access needed.",
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10);

  for (const sample of SAMPLES) {
    await prisma.registration.upsert({
      where: { referenceCode: sample.referenceCode },
      update: { ...sample, passwordHash },
      create: { ...sample, passwordHash },
    });
  }

  console.log(`Seeded ${SAMPLES.length} registrations.`);
  console.log(`Reference codes: ${SAMPLES.map((s) => s.referenceCode).join(", ")}`);
  console.log(`Password for all seeded registrations: ${SEED_PASSWORD}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
