import {calculateCoupon,readCoupons} from "@/lib/coupons";import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {rz} from "@/lib/rz";import {InsufficientStock,reserveStock} from "@/lib/inventory";import {limited} from "@/lib/rate";import {userId} from "@/lib/auth"
const S=z.object({coupon:z.string().max(32).optional(),customer:z.string().min(2),phone:z.string().min(8),email:z.string().email().optional(),address:z.string().min(10),items:z.array(z.object({variantId:z.string(),qty:z.number().int().min(1).max(10)})).min(1)})
export async function POST(r:Request){if(await limited(r,"co",10,6e5))return NextResponse.json({error:"Too many attempts. Please wait a few minutes."},{status:429});const p=S.safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Please complete name, phone, address and cart."},{status:400})
 const vs=await db.variant.findMany({where:{id:{in:p.data.items.map(i=>i.variantId)}},include:{product:true}})
 const lines:{variantId:string;title:string;size:string;price:number;qty:number}[]=[];for(const i of p.data.items){const v=vs.find(x=>x.id===i.variantId)
  if(!v||!v.product.active)return NextResponse.json({error:"An item is no longer available."},{status:409})
  if(!v.product.madeToOrder&&v.stock<i.qty)return NextResponse.json({error:`Only ${v.stock} left of ${v.product.title} (${v.size}).`},{status:409})
  lines.push({variantId:v.id,title:v.product.title,size:v.size,price:v.product.price,qty:i.qty})} // price from DB only
 const subtotal=lines.reduce((s,l)=>s+l.price*l.qty,0),shipping=subtotal>=+(process.env.FREE_SHIPPING_ABOVE||5000)?0:+(process.env.FLAT_SHIPPING||99),discount=p.data.coupon ? await readCoupons().then(c=>calculateCoupon(c,p.data.coupon!,subtotal)).catch(()=>-1) : 0,total=subtotal+shipping-discount
 if(discount<0||total<=0)return NextResponse.json({error:"Coupon is unavailable for this order."},{status:400})
 let o;try{o=await rz().orders.create({amount:total*100,currency:"INR"})}catch(e:any){return NextResponse.json({error:e.message==="NO_PAYMENTS"?"Payments are not configured yet.":"Payment provider error."},{status:503})}
 const n="NB"+Date.now().toString(36).toUpperCase()
 try{await db.$transaction(async tx=>{const order=await tx.order.create({data:{number:n,customer:p.data.customer,phone:p.data.phone,email:p.data.email,address:p.data.address,subtotal,shipping,discount,total,rzpOrderId:o.id,userId:userId(),items:{create:lines}}});await reserveStock(tx,order.id,lines,new Date(Date.now()+30*60*1000))})}catch(e){if(e instanceof InsufficientStock)return NextResponse.json({error:e.message},{status:409});throw e}
 return NextResponse.json({orderNumber:n,rzpOrderId:o.id,amount:total,keyId:process.env.RAZORPAY_KEY_ID})}
