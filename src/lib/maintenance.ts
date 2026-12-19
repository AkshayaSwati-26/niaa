import {db} from "./db";import {mail,orderShipped} from "./notify";import {trackAwb} from "./ship";import {expireReservations} from "./inventory";
export async function runMaintenance(){
 const now=Date.now(),out={reminded:0,synced:0,expired:await expireReservations()}
 const pend=await db.order.findMany({where:{status:"PENDING",reminded:false,email:{not:null},createdAt:{lt:new Date(now-36e5),gt:new Date(now-864e5)}}})
 for(const o of pend){await mail(o.email,"Your Niaa Boutique bag is waiting",`<p>Hi ${o.customer.replace(/</g,"")}, you left something beautiful behind. Your bag is saved: <a href="${process.env.SITE_URL}/cart">return to your bag</a>. Made-to-order pieces take time, so order soon.</p>`);await db.order.update({where:{id:o.id},data:{reminded:true}});out.reminded++}
 const sh=await db.order.findMany({where:{status:{in:["PROCESSING","SHIPPED"]},trackingId:{not:null},shiprocketOrderId:{not:null}}})
 for(const o of sh){try{const s=(await trackAwb(o.trackingId!)).toLowerCase(),next=s.includes("delivered")&&!s.includes("undelivered")?"DELIVERED":/transit|out for|picked|shipped/.test(s)?"SHIPPED":null
  if(next&&next!==o.status){await db.order.update({where:{id:o.id},data:{status:next}});if(next==="SHIPPED")await orderShipped(o);out.synced++}}catch{}}
 return out;
}
