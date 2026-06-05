import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const permissions = [
  ["manage", "all"],
  ["read", "dashboard"],
  ["manage", "products"],
  ["manage", "inventory"],
  ["manage", "transactions"],
  ["manage", "pos"],
  ["read", "reports"],
  ["manage", "settings"],
  ["manage", "outlets"]
] as const;


async function main() {
  const [mainOutlet, secondOutlet] = await Promise.all([
    prisma.outlet.upsert({
      where: { code: "JKT-01" },
      update: {},
      create: { code: "JKT-01", name: "Outlet Jakarta", address: "Jl. Sudirman No. 1", phone: "021-555-1000" }
    }),
    prisma.outlet.upsert({
      where: { code: "BDG-01" },
      update: {},
      create: { code: "BDG-01", name: "Outlet Bandung", address: "Jl. Asia Afrika No. 2", phone: "022-555-2000" }
    })
  ]);

  const createdPermissions = await Promise.all(
    permissions.map(([action, subject]) =>
      prisma.permission.upsert({
        where: { action_subject: { action, subject } },
        update: {},
        create: { action, subject, description: `${action} ${subject}` }
      })
    )
  );

  const admin = await prisma.role.upsert({
    where: { name: "Admin" },
    update: {
      permissions: {
        deleteMany: {},
        create: createdPermissions.map((p) => ({ permissionId: p.id }))
      }
    },
    create: {
      name: "Admin",
      description: "Full system access",
      permissions: { create: createdPermissions.map((p) => ({ permissionId: p.id })) }
    }
  });

  const supervisor = await prisma.role.upsert({
    where: { name: "Supervisor" },
    update: {
      permissions: {
        deleteMany: {},
        create: createdPermissions
          .filter((p) => ["dashboard", "products", "inventory", "transactions", "reports", "pos"].includes(p.subject))
          .map((p) => ({ permissionId: p.id }))
      }
    },
    create: {
      name: "Supervisor",
      description: "Operational supervisor",
      permissions: {
        create: createdPermissions
          .filter((p) => ["dashboard", "products", "inventory", "transactions", "reports", "pos"].includes(p.subject))
          .map((p) => ({ permissionId: p.id }))
      }
    }
  });

  const cashier = await prisma.role.upsert({
    where: { name: "Kasir" },
    update: {
      permissions: {
        deleteMany: {},
        create: createdPermissions
          .filter((p) => ["dashboard", "transactions", "pos"].includes(p.subject))
          .map((p) => ({ permissionId: p.id }))
      }
    },
    create: {
      name: "Kasir",
      description: "Cashier terminal access",
      permissions: {
        create: createdPermissions
          .filter((p) => ["dashboard", "transactions", "pos"].includes(p.subject))
          .map((p) => ({ permissionId: p.id }))
      }
    }
  });

  const passwordHash = await bcrypt.hash("password123", 12);
  const [adminUser, cashierUser] = await Promise.all([
    prisma.user.upsert({
      where: { email: "admin@pos.test" },
      update: {},
      create: { name: "Admin POS", email: "admin@pos.test", passwordHash, roleId: admin.id, outletId: mainOutlet.id }
    }),
    prisma.user.upsert({
      where: { email: "cashier@pos.test" },
      update: {},
      create: { name: "Kasir Satu", email: "cashier@pos.test", passwordHash, roleId: cashier.id, outletId: mainOutlet.id }
    })
  ]);

  await prisma.user.upsert({
    where: { email: "supervisor@pos.test" },
    update: {},
    create: { name: "Supervisor POS", email: "supervisor@pos.test", passwordHash, roleId: supervisor.id, outletId: secondOutlet.id }
  });

  const [food, drink] = await Promise.all([
    prisma.category.upsert({ where: { name: "Makanan" }, update: {}, create: { name: "Makanan" } }),
    prisma.category.upsert({ where: { name: "Minuman" }, update: {}, create: { name: "Minuman" } })
  ]);

  const unit = await prisma.unit.upsert({ where: { name: "Pcs" }, update: {}, create: { name: "Pcs", symbol: "pcs" } });
  const tax = await prisma.tax.create({ data: { name: "PPN 11%", rate: 11 } }).catch(() => prisma.tax.findFirstOrThrow({ where: { name: "PPN 11%" } }));
  const supplier = await prisma.supplier.create({ data: { name: "PT Sumber Makmur", phone: "08123456789", email: "sales@sumber.test" } });
  const customer = await prisma.customer.create({ data: { name: "Pelanggan Umum", phone: "0800000000" } });

  const productSeeds = [
    { sku: "SKU-001", barcode: "899100100001", name: "Kopi Susu Aren", costPrice: 12000, sellingPrice: 22000, categoryId: drink.id },
    { sku: "SKU-002", barcode: "899100100002", name: "Teh Lemon", costPrice: 8000, sellingPrice: 16000, categoryId: drink.id },
    { sku: "SKU-003", barcode: "899100100003", name: "Roti Bakar Coklat", costPrice: 10000, sellingPrice: 20000, categoryId: food.id },
    { sku: "SKU-004", barcode: "899100100004", name: "Nasi Ayam Sambal Matah", costPrice: 18000, sellingPrice: 35000, categoryId: food.id }
  ];

  const products = await Promise.all(
    productSeeds.map((p) =>
      prisma.product.upsert({
        where: { sku: p.sku },
        update: {},
        create: { ...p, supplierId: supplier.id, unitId: unit.id, taxId: tax.id, minimumStock: 10 }
      })
    )
  );

  for (const product of products) {
    await prisma.inventory.upsert({
      where: { productId_outletId: { productId: product.id, outletId: mainOutlet.id } },
      update: { quantity: 50 },
      create: { productId: product.id, outletId: mainOutlet.id, quantity: 50 }
    });
    await prisma.stockMovement.create({
      data: { productId: product.id, outletId: mainOutlet.id, type: "IN", quantity: 50, reference: "SEED", notes: "Initial stock" }
    });
  }

  const tx = await prisma.transaction.create({
    data: {
      invoiceNumber: `INV-${Date.now()}`,
      cashierId: cashierUser.id,
      customerId: customer.id,
      outletId: mainOutlet.id,
      subtotal: 57000,
      taxAmount: 6270,
      discountAmount: 5000,
      grandTotal: 58270,
      paidAmount: 60000,
      changeAmount: 1730,
      items: {
        create: [
          { productId: products[0].id, quantity: 1, price: 22000, taxAmount: 2420, total: 24420 },
          { productId: products[3].id, quantity: 1, price: 35000, discountAmount: 5000, taxAmount: 3850, total: 33850 }
        ]
      },
      payments: { create: [{ method: "CASH", amount: 60000 }] }
    }
  });

  await prisma.auditLog.create({
    data: { userId: adminUser.id, action: "seed", entity: "database", entityId: tx.id, metadata: { message: "Dummy data generated" } }
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
