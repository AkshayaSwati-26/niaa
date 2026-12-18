import {NextResponse} from "next/server";import {db} from "@/lib/db"
export const dynamic = "force-dynamic";
const PUBLIC_KEYS=["whatsapp","address","hours","instagram","mapsUrl","heroSub","heroImage","heroVideo","heroVideoMobile","heroTone","storyImage","aariImage","scrubVideo","reelVideo1","reelVideo2","reelVideo3","reelVideo4","reelVideo5","reelVideo6","reelVideo7","reelVideo8"]
export async function GET(){const s=await db.setting.findMany({where:{key:{in:PUBLIC_KEYS}}});return NextResponse.json(Object.fromEntries(s.map(x=>[x.key,x.value])))}
