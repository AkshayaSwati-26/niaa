import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {userId} from "@/lib/auth"
export async function GET(){const id=userId();if(!id)return NextResponse.json({error:"Not signed in"},{status:401})
 const u=await db.user.findUnique({where:{id}});if(!u)return NextResponse.json({error:"Not signed in"},{status:401})
 const orders=await db.order.findMany({where:{userId:id},include:{items:true},orderBy:{createdAt:"desc"}})
 const [enquiries,addresses]=await Promise.all([db.enquiry.findMany({where:{userId:id},orderBy:{createdAt:"desc"},select:{id:true,occasion:true,message:true,status:true,referenceUrl:true,teamNote:true,createdAt:true}}),db.address.findMany({where:{userId:id},orderBy:{isDefault:"desc"}})])
 return NextResponse.json({user:{id:u.id,name:u.name,email:u.email,phone:u.phone},orders,enquiries,addresses})}
export async function PATCH(r:Request){const id=userId();if(!id)return NextResponse.json({error:"Not signed in"},{status:401})
 const p=z.object({name:z.string().min(2).max(80),phone:z.string().max(20),address:z.string().max(500).optional()}).safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Invalid details"},{status:400})
 await db.user.update({where:{id},data:p.data});return NextResponse.json({ok:true})}
