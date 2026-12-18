import {NextResponse} from "next/server";import {db} from "@/lib/db";import {mail,orderShipped} from "@/lib/notify";import {trackAwb} from "@/lib/ship";import {expireReservations} from "@/lib/inventory";export const dynamic="force-dynamic"
// Runs daily (see vercel.json). 1) reminds customers who started checkout but did not pay, once. 2) syncs courier status for booked shipments.
export async function GET(r:Request){if(!process.env.CRON_SECRET||r.headers.get("authorization")!=="Bearer "+process.env.CRON_SECRET)return NextResponse.json({error:"Unauthorized"},{status:401})
 const now=Date.now(),out={reminded:0,synced:0,expired:await expireReservations()}
 const pend=await db.order.findMany({where:{status:"PENDING",reminded:false,email:{not:null},createdAt:{lt:new Date(now-36e5),gt:new Date(now-864e5)}}})
 for(const o of pend){await mail(o.email,"Your Niaa Boutique bag is waiting",`<p>Hi ${o.customer.replace(/</g,"")}, you left something beautiful behind. Your bag is saved: <a href="${process.env.SITE_URL}/cart">return to your bag</a>. Made-to-order pieces take time, so order soon.</p>`);await db.order.update({where:{id:o.id},data:{reminded:true}});out.reminded++}
 const sh=await db.order.findMany({where:{status:{in:["PROCESSING","SHIPPED"]},trackingId:{not:null},shiprocketOrderId:{not:null}}})
 for(const o of sh){try{const s=(await trackAwb(o.trackingId!)).toLowerCase(),next=s.includes("delivered")&&!s.includes("undelivered")?"DELIVERED":/transit|out for|picked|shipped/.test(s)?"SHIPPED":null
  if(next&&next!==o.status){await db.order.update({where:{id:o.id},data:{status:next}});if(next==="SHIPPED")await orderShipped(o);out.synced++}}catch{}}
 return NextResponse.json(out)} // unpaid orders are never auto-cancelled: a late payment must still be matched to its order
