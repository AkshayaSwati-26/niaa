import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { admin } from "@/lib/auth";
import { moveStock } from "@/lib/inventory";
import { PS } from "@/lib/product-schema";

export const PATCH = admin(async (request, { params }) => {
  const parsed = PS.partial().extend({ variants: PS.shape.variants.element.extend({ stock: PS.shape.variants.element.shape.stock.optional() }).array().min(1).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { variants, images, details, colours, collectionIds, adjustmentReason, ...fields } = parsed.data;
  try {
    const product = await db.$transaction(async tx => {
      if (variants) {
        const existing = await tx.variant.findMany({ where: { productId: params.id } });
        if (existing.some(v => !variants.some(next => next.sku === v.sku))) {
          throw new Error("Existing variants cannot be removed after stock has been recorded.");
        }
        for (const { stock, ...variant } of variants) {
          const current = existing.find(v => v.sku === variant.sku);
          if (current) {
            await tx.variant.update({ where: { id: current.id }, data: variant });
            if (stock !== undefined && stock !== current.stock) await moveStock(tx, { variantId: current.id, delta: stock - current.stock, expectedStock: current.stock, reason: adjustmentReason || "CATALOG_ADJUSTMENT", reference: params.id });
          } else {
            const created = await tx.variant.create({ data: { ...variant, productId: params.id, stock: 0 } });
            if (stock) await moveStock(tx, { variantId: created.id, delta: stock, reason: "OPENING", reference: params.id });
          }
        }
      }
      return tx.product.update({ where: { id: params.id }, data: {
        ...fields,
        ...(images ? { images: JSON.stringify(images) } : {}),
        ...(details ? { details: JSON.stringify(details) } : {}),
        ...(colours ? { colours: JSON.stringify(colours) } : {}),
        ...(collectionIds ? { collections: { deleteMany: {}, create: collectionIds.map((collectionId, position) => ({ collectionId, position })) } } : {}),
        ...(fields.lifecycle ? { active: fields.lifecycle === "ACTIVE" } : fields.active !== undefined ? { lifecycle: fields.active ? "ACTIVE" : "ARCHIVED" } : {}),
      }, include: { variants: true } });
    });
    return NextResponse.json(product);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update product." }, { status: 409 });
  }
});

export const DELETE = admin(async (_, { params }) => {
  await db.product.update({ where: { id: params.id }, data: { active: false, lifecycle: "ARCHIVED" } });
  return NextResponse.json({ ok: true });
});
