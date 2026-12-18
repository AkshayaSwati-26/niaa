import {db} from "./db";import {orderPaid} from "./notify";import {rz} from "./rz"
// Idempotent: safe if the verify endpoint and the webhook both fire. Stock moves and emails go out once.
export async function markPaid(rzpOrderId:string,paymentId:string){
 const r=await db.$transaction(async t=>{
  const o=await t.order.findUnique({where:{rzpOrderId},include:{items:true}});if(!o)return {order:null,fresh:false};if(o.status!=="PENDING")return {order:o,fresh:false}
  for(const i of o.items){const v=await t.variant.findUnique({where:{id:i.variantId},include:{product:true}});if(v&&!v.product.madeToOrder)await t.variant.update({where:{id:v.id},data:{stock:{decrement:i.qty}}})}
  return {order:await t.order.update({where:{id:o.id},data:{status:"PAID",rzpPaymentId:paymentId},include:{items:true}}),fresh:true}})
 if(r.fresh&&r.order){try{const m=(await rz().payments.fetch(paymentId)).method;await db.order.update({where:{id:r.order.id},data:{paymentMethod:String(m)}})}catch{};await orderPaid(r.order)}
 return r.order}
// Stock held by unpaid orders started in the last 30 minutes, so two customers cannot both buy the last piece.
export async function held(variantId:string){const a=await db.orderItem.aggregate({where:{variantId,order:{status:"PENDING",createdAt:{gt:new Date(Date.now()-30*60*1000)}}},_sum:{qty:true}});return a._sum.qty||0}
