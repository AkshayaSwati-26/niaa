import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {admin} from "@/lib/auth"
const KEYS=["whatsapp","address","hours","instagram","mapsUrl","heroSub","heroImage","heroVideo","heroVideoMobile","heroTone","storyImage","aariImage","scrubVideo","reelVideo1","reelVideo2","reelVideo3","reelVideo4","reelVideo5","reelVideo6","reelVideo7","reelVideo8"]
export const GET=admin(async()=>NextResponse.json(await db.setting.findMany()))
export const PUT=admin(async r=>{const p=z.object({key:z.enum(KEYS as [string,...string[]]),value:z.string().max(500)}).safeParse(await r.json());if(!p.success)return NextResponse.json({error:"Invalid"},{status:400})
 return NextResponse.json(await db.setting.upsert({where:{key:p.data.key},update:{value:p.data.value},create:p.data}))})
