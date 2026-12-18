import {NextResponse} from "next/server";import {cookies} from "next/headers";import {randomUUID} from "crypto";import {db} from "@/lib/db"
const sid=()=>{let s=cookies().get("niaa_sid")?.value;const fresh=!s;if(!s)s=randomUUID();return {s,fresh}}
const out=(d:any,s:string,fresh:boolean)=>{const r=NextResponse.json(d);if(fresh)r.cookies.set("niaa_sid",s,{httpOnly:true,sameSite:"lax",maxAge:31536e3,path:"/"});return r}
export async function GET(){const {s,fresh}=sid();return out(await db.wishlist.findMany({where:{sessionId:s}}),s,fresh)}
export async function POST(r:Request){const {s,fresh}=sid();const {productId}=await r.json();await db.wishlist.upsert({where:{sessionId_productId:{sessionId:s,productId}},update:{},create:{sessionId:s,productId}});return out({ok:true},s,fresh)}
export async function DELETE(r:Request){const {s,fresh}=sid();const {productId}=await r.json();await db.wishlist.deleteMany({where:{sessionId:s,productId}});return out({ok:true},s,fresh)}
