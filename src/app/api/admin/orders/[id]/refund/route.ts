import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {admin} from "@/lib/auth";import {rz} from "@/lib/rz";import {refunded} from "@/lib/notify";import {moveStock} from "@/lib/inventory"
export const POST=admin(async(r,{params})=>{const p=z.object({amount:z.number().int().positive().optional()}).safeParse(await r.json().catch(()=>({})));if(!p.success)return NextResponse.json({error:"Invalid amount"},{status:400})
 const o=await db.order.findUnique({where:{id:params.id},include:{items:true}});if(!o||!o.rzpPaymentId||o.status==="PENDING")return NextResponse.json({error:"This order has no captured payment to refund."},{status:400})
 const amt=p.data.amount??o.total-o.refundedAmount;if(amt<=0||o.refundedAmount+amt>o.total)return NextResponse.json({error:`Refundable balance is Rs. ${o.total-o.refundedAmount}.`},{status:400})
 try{await rz().payments.refund(o.rzpPaymentId,{amount:amt*100})}catch{return NextResponse.json({error:"Razorpay rejected the refund. Check the dashboard."},{status:502})}
 const full=o.refundedAmount+amt===o.total,restock=full&&(o.status==="PAID"||o.status==="PROCESSING")
 await db.$transaction(async t=>{await t.order.update({where:{id:o.id},data:{refundedAmount:{increment:amt},...(full?{status:"CANCELLED"}:{})}})
  if(restock)for(const i of o.items){const v=await t.variant.findUnique({where:{id:i.variantId},include:{product:true}});if(v&&!v.product.madeToOrder)await moveStock(t,{variantId:v.id,delta:i.qty,reason:"RETURN",reference:o.id})}})
 await refunded(o,amt);return NextResponse.json({ok:true,refunded:amt,restocked:restock})})
