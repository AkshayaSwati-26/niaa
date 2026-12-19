import {calculateCoupon,readCoupons} from "@/lib/coupons";import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {rz} from "@/lib/rz";import {InsufficientStock,reserveStock} from "@/lib/inventory";import {limited} from "@/lib/rate";import {userId} from "@/lib/auth"
import { readPaymentSettings } from "@/lib/payment-settings";
import { makeUpiInstructions, saveUpiInstructions } from "@/lib/upi-orders";
import { checkoutTotals } from "@/lib/checkout-totals";
import { razorpayConfigured } from "@/lib/payments/providers";
import { randomUUID } from "node:crypto";
const orderNumber = () => "NB" + Date.now().toString(36).toUpperCase() + randomUUID().slice(0, 8).toUpperCase();
const S=z.object({method:z.enum(["upi_qr","razorpay","cod","pay_at_store"]).default("razorpay"),supplyCode:z.string().regex(/^\d{2}$/).optional(),supplyName:z.string().trim().min(2).max(60).optional(),buyerGstin:z.string().trim().toUpperCase().regex(/^\d{2}[A-Z0-9]{13}$/).optional(),coupon:z.string().max(32).optional(),customer:z.string().min(2),phone:z.string().min(8),email:z.string().email().optional(),address:z.string().min(10),items:z.array(z.object({variantId:z.string(),qty:z.number().int().min(1).max(10)})).min(1)})
export async function POST(r:Request){if(await limited(r,"co",10,6e5))return NextResponse.json({error:"Too many attempts. Please wait a few minutes."},{status:429});const p=S.safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Please complete name, phone, address and cart."},{status:400})
 const vs=await db.variant.findMany({where:{id:{in:p.data.items.map(i=>i.variantId)}},include:{product:true}})
 const lines:{variantId:string;title:string;size:string;price:number;qty:number}[]=[];for(const i of p.data.items){const v=vs.find(x=>x.id===i.variantId)
  if(!v||!v.product.active)return NextResponse.json({error:"An item is no longer available."},{status:409})
  if(!v.product.madeToOrder&&v.stock<i.qty)return NextResponse.json({error:`Only ${v.stock} left of ${v.product.title} (${v.size}).`},{status:409})
  lines.push({variantId:v.id,title:v.product.title,size:v.size,price:v.product.price,qty:i.qty})} // price from DB only
 const paymentSettings=await readPaymentSettings();
 if(p.data.method==="cod"&&!paymentSettings.codEnabled||p.data.method==="pay_at_store"&&!paymentSettings.payAtStoreEnabled||p.data.method==="razorpay"&&(!paymentSettings.razorpayEnabled||!razorpayConfigured()))return NextResponse.json({error:"This payment method is unavailable."},{status:400});
 const subtotal=lines.reduce((s,l)=>s+l.price*l.qty,0),discount=p.data.coupon ? await readCoupons().then(c=>calculateCoupon(c,p.data.coupon!,subtotal)).catch(()=>-1) : 0;
 let totals;try{totals=checkoutTotals(subtotal,discount,p.data.method,paymentSettings)}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Invalid order total."},{status:400})}
 const {shipping,total}=totals;
 if(p.data.method==="cod"||p.data.method==="pay_at_store"){
  const number=orderNumber();
  try{await db.$transaction(async tx=>{
   const order=await tx.order.create({data:{number,customer:p.data.customer,phone:p.data.phone,email:p.data.email,address:p.data.address,subtotal,shipping,discount,total,balanceDue:total,status:"AWAITING_COLLECTION",paymentMethod:p.data.method,userId:userId(),placeOfSupply:p.data.supplyCode&&p.data.supplyName?`${p.data.supplyCode}|${p.data.supplyName}`:undefined,items:{create:lines}}});
   if(p.data.buyerGstin||p.data.method==="cod")await tx.setting.create({data:{key:`invoice.details.${order.id}`,value:JSON.stringify({buyerGstin:p.data.buyerGstin,collectionFee:p.data.method==="cod"?paymentSettings.codFee:0})}});
   await reserveStock(tx,order.id,lines,new Date(Date.now()+7*24*60*60*1000));
  })}catch(e){if(e instanceof InsufficientStock)return NextResponse.json({error:e.message},{status:409});throw e}
  return NextResponse.json({orderNumber:number,method:p.data.method,amount:total});
 }
 if(p.data.method==="upi_qr"){
  const customerId=userId();
  if(!customerId)return NextResponse.json({error:"Sign in to use UPI QR checkout."},{status:400});
  const settings=paymentSettings,number=orderNumber();
  let instructions;try{instructions=makeUpiInstructions(settings,total,number)}catch{return NextResponse.json({error:"UPI is not configured."},{status:503})}
  try{await db.$transaction(async tx=>{
   const order=await tx.order.create({data:{number,customer:p.data.customer,phone:p.data.phone,email:p.data.email,address:p.data.address,subtotal,shipping,discount,total,balanceDue:total,status:"PENDING_PAYMENT",paymentMethod:"upi",userId:customerId,placeOfSupply:p.data.supplyCode&&p.data.supplyName?`${p.data.supplyCode}|${p.data.supplyName}`:undefined,items:{create:lines}}});
   if(p.data.buyerGstin)await tx.setting.create({data:{key:`invoice.details.${order.id}`,value:JSON.stringify({buyerGstin:p.data.buyerGstin})}});
   await saveUpiInstructions(tx,order.id,instructions);await reserveStock(tx,order.id,lines,new Date(instructions.expiresAt));
  })}catch(e){if(e instanceof InsufficientStock)return NextResponse.json({error:e.message},{status:409});throw e}
  return NextResponse.json({orderNumber:number,method:"upi_qr",amount:total});
 }
 let o;try{o=await rz().orders.create({amount:total*100,currency:"INR"})}catch(e:any){return NextResponse.json({error:e.message==="NO_PAYMENTS"?"Payments are not configured yet.":"Payment provider error."},{status:503})}
 const n=orderNumber()
 try{await db.$transaction(async tx=>{const order=await tx.order.create({data:{number:n,customer:p.data.customer,phone:p.data.phone,email:p.data.email,address:p.data.address,subtotal,shipping,discount,total,rzpOrderId:o.id,userId:userId(),placeOfSupply:p.data.supplyCode&&p.data.supplyName?`${p.data.supplyCode}|${p.data.supplyName}`:undefined,items:{create:lines}}});if(p.data.buyerGstin)await tx.setting.create({data:{key:`invoice.details.${order.id}`,value:JSON.stringify({buyerGstin:p.data.buyerGstin})}});await reserveStock(tx,order.id,lines,new Date(Date.now()+30*60*1000))})}catch(e){if(e instanceof InsufficientStock)return NextResponse.json({error:e.message},{status:409});throw e}
 return NextResponse.json({orderNumber:n,rzpOrderId:o.id,amount:total,keyId:process.env.RAZORPAY_KEY_ID})}
