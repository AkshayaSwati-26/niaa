import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {admin} from "@/lib/auth"
export const GET=admin(async()=>NextResponse.json(await db.testimonial.findMany({orderBy:{sort:"asc"}})))
export const POST=admin(async r=>{const p=z.object({quote:z.string().min(5).max(400),author:z.string().min(2).max(80)}).safeParse(await r.json());if(!p.success)return NextResponse.json({error:"Quote and name required"},{status:400});return NextResponse.json(await db.testimonial.create({data:p.data}))})
