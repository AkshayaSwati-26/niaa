import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {admin} from "@/lib/auth";import {orderShipped} from "@/lib/notify";import {canTransition} from "@/lib/orderState"
const S=z.object({status:z.enum(["PAID","PROCESSING","SHIPPED","DELIVERED","CANCELLED"]).optional(),trackingId:z.string().optional(),courier:z.string().optional()})
export const PATCH=admin(async(r,{params})=>{const p=S.safeParse(await r.json());if(!p.success)return NextResponse.json({error:"Invalid update"},{status:400})
 const current=await db.order.findUnique({where:{id:params.id}});if(!current)return NextResponse.json({error:"Order not found."},{status:404});
 if(p.data.status&&p.data.status!==current.status&&(p.data.status==="PAID"||p.data.status==="CANCELLED"||!canTransition(current.status,p.data.status)))return NextResponse.json({error:"Use the payment or refund workflow for this change."},{status:409});
 const o=await db.order.update({where:{id:params.id},data:p.data});if(p.data.status==="SHIPPED"&&current.status!=="SHIPPED")await orderShipped(o);return NextResponse.json(o)})
