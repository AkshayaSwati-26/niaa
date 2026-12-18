import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {admin} from "@/lib/auth";import {orderShipped} from "@/lib/notify"
const S=z.object({status:z.enum(["PAID","PROCESSING","SHIPPED","DELIVERED","CANCELLED"]).optional(),trackingId:z.string().optional(),courier:z.string().optional()})
export const PATCH=admin(async(r,{params})=>{const p=S.safeParse(await r.json());if(!p.success)return NextResponse.json({error:"Invalid update"},{status:400})
 const o=await db.order.update({where:{id:params.id},data:p.data});if(p.data.status==="SHIPPED")await orderShipped(o);return NextResponse.json(o)})
