import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {admin} from "@/lib/auth"
const S=z.object({status:z.enum(["NEW","CONTACTED","QUOTED","ADVANCE_PAID","IN_PRODUCTION","DELIVERED"]).optional(),notes:z.string().max(2000).optional(),teamNote:z.string().max(500).optional()})
export const PATCH=admin(async(r,{params})=>{const p=S.safeParse(await r.json());if(!p.success)return NextResponse.json({error:"Invalid update"},{status:400});return NextResponse.json(await db.enquiry.update({where:{id:params.id},data:p.data}))})
