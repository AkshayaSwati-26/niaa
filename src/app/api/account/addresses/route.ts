import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {userId} from "@/lib/auth"
export const AS=z.object({label:z.string().max(20).default("Home"),name:z.string().min(2).max(80),phone:z.string().min(8).max(20),line:z.string().min(5).max(200),city:z.string().min(2).max(60),pincode:z.string().regex(/^\d{6}$/),isDefault:z.boolean().optional()})
export async function GET(){const u=userId();if(!u)return NextResponse.json({error:"Not signed in"},{status:401});return NextResponse.json(await db.address.findMany({where:{userId:u},orderBy:[{isDefault:"desc"}]}))}
export async function POST(r:Request){const u=userId();if(!u)return NextResponse.json({error:"Not signed in"},{status:401});const p=AS.safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Check the address. Pincode must be 6 digits."},{status:400})
 const first=(await db.address.count({where:{userId:u}}))===0,def=first||!!p.data.isDefault
 return NextResponse.json(await db.$transaction(async t=>{if(def)await t.address.updateMany({where:{userId:u},data:{isDefault:false}});return t.address.create({data:{...p.data,userId:u,isDefault:def}})}))}
