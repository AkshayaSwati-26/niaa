import { NextResponse } from "next/server";
import { z } from "zod";
import { admin } from "@/lib/auth";
import { db } from "@/lib/db";

export const GET = admin(async () => {
  const [categories, collections] = await Promise.all([
    db.category.findMany({ orderBy: { name: "asc" } }),
    db.collection.findMany({ orderBy: { name: "asc" } }),
  ]);
  return NextResponse.json({ categories, collections });
});

export const POST = admin(async request => {
  const parsed = z.object({ kind: z.enum(["category", "collection"]), slug: z.string().regex(/^[a-z0-9-]+$/), name: z.string().trim().min(1).max(100) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a name and a lowercase slug." }, { status: 400 });
  const { kind, slug, name } = parsed.data;
  const row = kind === "category"
    ? await db.category.upsert({ where: { slug }, update: { name }, create: { slug, name } })
    : await db.collection.upsert({ where: { slug }, update: { name }, create: { slug, name } });
  return NextResponse.json(row);
});
