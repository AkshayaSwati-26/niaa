import {NextResponse} from "next/server";import {db} from "@/lib/db";import {admin} from "@/lib/auth"
export const GET=admin(async r=>{const s=new URL(r.url).searchParams.get("status");return NextResponse.json(await db.order.findMany({where:s?{status:s}:{},include:{items:true},orderBy:{createdAt:"desc"},take:200}))})
