import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { hash } from "../src/lib/auth";
import { moveStock } from "../src/lib/inventory";

const db = new PrismaClient();
import { products, type ProductSeed } from "./catalogue-seed-data";
const esc = (value: string) => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[character]!));
const variantsFor = (product: ProductSeed) => product.sizes.map((size, index) => ({ size, sku: `${product.slug}-${size.toLowerCase().replace(/\s+/g, "-")}`, stock: product.stock[index] ?? 0 }));

async function writePlaceholder(slug: string, title: string, colors: [string, string, string]) {
  const directory = path.join(process.cwd(), "public", "placeholders");
  await mkdir(directory, { recursive: true });
  for (let index = 1; index <= 3; index++) {
    const id = `${slug}-${index}`;
    const shift = index * 12;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" role="img" aria-labelledby="title desc"><title id="title">${esc(title)} sample artwork</title><desc id="desc">Decorative local placeholder; replace with a product photograph.</desc><defs><linearGradient id="silk" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${colors[0]}"/><stop offset=".54" stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[2]}"/></linearGradient><pattern id="weave" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(${index * 7})"><path d="M0 0V30M15 0V30M0 15H30" stroke="#fff" stroke-opacity=".09" stroke-width="1"/><path d="M4 4l8 8m10 6 5 5" stroke="#fff" stroke-opacity=".16" stroke-width="2"/></pattern><radialGradient id="glow"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1000" fill="url(#silk)"/><rect width="800" height="1000" fill="url(#weave)"/><ellipse cx="${220 + shift}" cy="${230 + shift}" rx="250" ry="210" fill="url(#glow)"/><g fill="none" stroke="#fff" stroke-opacity=".48" stroke-width="2"><path d="M170 510c90-150 150-170 230 0s140 150 230 0"/><path d="M210 535c70-90 110-105 190 0s120 95 190 0"/><path d="M300 470c0 80 200 80 200 0s-200-80-200 0Z"/></g><g fill="#fff" fill-opacity=".62">${Array.from({ length: 32 }, (_, dot) => `<circle cx="${174 + (dot * 83) % 450}" cy="${510 + (dot * 37) % 110}" r="2.5"/>`).join("")}</g><rect x="38" y="38" width="724" height="924" rx="22" fill="none" stroke="#fff" stroke-opacity=".35"/><text x="400" y="900" text-anchor="middle" fill="#fff" fill-opacity=".9" font-family="Georgia,serif" font-size="26" letter-spacing="4">${esc(title.toUpperCase())}</text></svg>`;
    await writeFile(path.join(directory, `${id}.svg`), svg, "utf8");
  }
}

async function main() {
  await Promise.all(products.map((product) => writePlaceholder(product.slug, product.title, product.gradients)));
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set before seeding.");
  const legacyAdmin = await db.admin.upsert({ where: { email: process.env.ADMIN_EMAIL }, update: {}, create: { email: process.env.ADMIN_EMAIL, passHash: hash(process.env.ADMIN_PASSWORD) } });
  await db.staff.upsert({ where: { email: legacyAdmin.email }, update: { name: legacyAdmin.email.split("@")[0], role: "OWNER", active: true }, create: { id: legacyAdmin.id, name: legacyAdmin.email.split("@")[0], email: legacyAdmin.email, passwordHash: legacyAdmin.passHash, role: "OWNER", legacyAdminId: legacyAdmin.id } });
  const now = Date.now();
  for (const [index, product] of products.entries()) {
    const category = await db.category.upsert({ where: { slug: product.category }, update: {}, create: { slug: product.category, name: product.category[0].toUpperCase() + product.category.slice(1) } });
    const fields = {
      title: product.title, description: product.description, category: product.category, categoryId: category.id, price: product.price,
      comparePrice: product.comparePrice ?? null, madeToOrder: product.madeToOrder ?? false, leadDays: product.leadDays ?? 0,
      bestSeller: product.bestSeller ?? false, newArrival: product.newArrival ?? false, fabric: product.fabric, work: product.work,
      occasion: product.occasion, colours: JSON.stringify(product.colours),
      images: JSON.stringify([1, 2, 3].map((variant) => `/placeholders/${product.slug}-${variant}.svg`)),
      details: JSON.stringify({ Fabric: product.fabric, Work: product.work, Care: product.care, Delivery: product.delivery }),
      createdAt: new Date(now - (products.length - index - 1) * 24 * 60 * 60 * 1000), active: true,
    };
    const saved = await db.product.upsert({ where: { slug: product.slug }, update: fields, create: { slug: product.slug, ...fields } });
    const variants = variantsFor(product);
    for (const variant of variants) await db.$transaction(async tx => {
      const existing = await tx.variant.findUnique({ where: { sku: variant.sku } });
      const row = existing ?? await tx.variant.create({ data: { ...variant, stock: 0, productId: saved.id } });
      if (variant.stock !== row.stock) await moveStock(tx, { variantId: row.id, delta: variant.stock - row.stock, expectedStock: row.stock, reason: existing ? "SEED_ADJUSTMENT" : "OPENING", reference: saved.id });
    });
  }
  console.log(`Seeded ${products.length} products and ${products.reduce((count, product) => count + product.sizes.length, 0)} variants. Placeholder art is in public/placeholders/.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
