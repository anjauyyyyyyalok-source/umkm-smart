import { PrismaClient, BusinessCategory, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_OWNER_EMAIL || "owner@umkmsmart.demo";
  const password = process.env.SEED_OWNER_PASSWORD;

  if (!password || password.length < 10) {
    console.log(
      "Lewati seeding demo: set SEED_OWNER_PASSWORD (min 10 karakter) untuk membuat akun contoh lokal."
    );
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Akun demo sudah ada:", email);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        name: "Pemilik Demo",
        phone: "081234567890",
        passwordHash,
      },
    });

    const business = await tx.business.create({
      data: {
        name: "Toko Demo UMKM Smart",
        slug: "toko-demo-umkm",
        category: BusinessCategory.BUCKET_HADIAH,
        whatsapp: "6281234567890",
        city: "Tegal",
        description: "Toko contoh untuk pengujian lokal UMKM SMART.",
      },
    });

    await tx.businessMember.create({
      data: {
        businessId: business.id,
        userId: user.id,
        role: Role.OWNER,
      },
    });

    await tx.setting.create({
      data: {
        businessId: business.id,
        enableCustomModule: true,
        receiptFooter: "Terima kasih telah berbelanja di Toko Demo UMKM Smart!",
      },
    });

    const cat = await tx.category.create({
      data: {
        businessId: business.id,
        name: "Produk Utama",
      },
    });

    await tx.product.createMany({
      data: [
        {
          businessId: business.id,
          categoryId: cat.id,
          sku: "PRD-001",
          name: "Buket Bunga Satin Medium",
          costPrice: 45000,
          sellPrice: 95000,
          unit: "buket",
          stock: 15,
          minStock: 3,
        },
        {
          businessId: business.id,
          categoryId: cat.id,
          sku: "PRD-002",
          name: "Hampers Lebaran Eksklusif",
          costPrice: 120000,
          sellPrice: 210000,
          unit: "paket",
          stock: 4,
          minStock: 5,
        },
      ],
    });
  });

  console.log("Seeding demo selesai untuk:", email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
