import { access } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { products } from "./catalogue-seed-data";
import { moveStock } from "../src/lib/inventory";

const db = new PrismaClient();

async function main() {
  let created = 0, skipped = 0, variants = 0;
  for (const product of products) {
    const images: string[] = [];
    for (let i = 1; i <= 3; i++) {
      const relative = `/placeholders/${product.slug}-${i}.svg`;
      try { await access(path.join(process.cwd(), "public", relative.slice(1))); images.push(relative); } catch { /* Asset unavailable. */ }
    }
    const result = await db.$transaction(async tx => {
      if (await tx.product.findUnique({ where: { slug: product.slug }, select: { id: true } })) return null;
      const category = await tx.category.upsert({ where: { slug: product.category }, update: {},
        create: { slug: product.category, name: product.category[0].toUpperCase() + product.category.slice(1) } });
      const saved = await tx.product.create({ data: {
        slug: product.slug, title: product.title, description: product.description,
        category: product.category, categoryId: category.id, price: product.price,
        comparePrice: product.comparePrice ?? null, madeToOrder: product.madeToOrder ?? false,
        leadDays: product.leadDays ?? 0, bestSeller: product.bestSeller ?? false, newArrival: product.newArrival ?? false,
        fabric: product.fabric, work: product.work, occasion: product.occasion,
        colours: JSON.stringify(product.colours), images: JSON.stringify(images),
        details: JSON.stringify({ Fabric: product.fabric, Work: product.work, Care: product.care, Delivery: product.delivery }),
      } });
      for (const [index, size] of product.sizes.entries()) {
        const variant = await tx.variant.create({ data: { productId: saved.id, size,
          sku: `${product.slug}-${size.toLowerCase().replace(/\s+/g, "-")}`, stock: 0 } });
        const stock = product.stock[index] ?? 0;
        if (stock > 0) await moveStock(tx, { variantId: variant.id, delta: stock, expectedStock: 0, reason: "OPENING", reference: saved.id });
      }
      return product.sizes.length;
    }, { maxWait: 15000, timeout: 15000 });
    if (result === null) skipped++;
    else { created++; variants += result; }
  }
  console.log(`Catalogue seed complete. Created ${created} products and ${variants} variants; preserved ${skipped} existing products.`);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => db.$disconnect());
