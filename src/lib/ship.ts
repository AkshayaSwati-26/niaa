// Shiprocket booking. NOT tested against a live account: try one test shipment and check the Shiprocket dashboard before relying on it.
const B="https://apiv2.shiprocket.in/v1/external"
async function sr(path:string,body?:any,tok?:string){const r=await fetch(B+path,{method:"POST",headers:{"Content-Type":"application/json",...(tok?{Authorization:"Bearer "+tok}:{})},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||"Shiprocket error "+r.status);return j}
export async function bookShipment(o:any){const {SHIPROCKET_EMAIL:e,SHIPROCKET_PASSWORD:p}=process.env;if(!e||!p)throw new Error("Shiprocket is not configured.")
 const pin=(o.address.match(/\b\d{6}\b/)||[])[0];if(!pin)throw new Error("The delivery address has no 6-digit pincode.")
 const parts=o.address.replace(pin,"").split(",").map((s:string)=>s.trim()).filter(Boolean),city=parts[parts.length-1]||"",d=process.env.SHIP_DIM_CM||"10",[first,...rest]=o.customer.split(" ")
 const {token}=await sr("/auth/login",{email:e,password:p})
 const c=await sr("/orders/create/adhoc",{order_id:o.number,order_date:new Date(o.createdAt).toISOString().slice(0,16).replace("T"," "),pickup_location:process.env.SHIPROCKET_PICKUP||"Primary",billing_customer_name:first,billing_last_name:rest.join(" "),billing_address:o.address,billing_city:city,billing_pincode:pin,billing_state:process.env.SHIP_DEFAULT_STATE||"Tamil Nadu",billing_country:"India",billing_email:o.email||"noreply@example.com",billing_phone:o.phone,shipping_is_billing:true,
  order_items:o.items.map((i:any)=>({name:i.title,sku:i.variantId,units:i.qty,selling_price:i.price})),payment_method:"Prepaid",sub_total:o.subtotal,length:+d,breadth:+d,height:+d,weight:+(process.env.SHIP_WEIGHT_KG||.5)},token)
 const a=await sr("/courier/assign/awb",{shipment_id:c.shipment_id},token);const d2=a?.response?.data||{}
 return {shiprocketOrderId:String(c.order_id),trackingId:d2.awb_code?String(d2.awb_code):undefined,courier:d2.courier_name}}
// Returns Shiprocket's current status text for an AWB, e.g. "In Transit" or "Delivered". Untested against a live account.
export async function trackAwb(awb:string){const {SHIPROCKET_EMAIL:e,SHIPROCKET_PASSWORD:p}=process.env;if(!e||!p)throw new Error("Shiprocket is not configured.");const {token}=await sr("/auth/login",{email:e,password:p})
 const r=await fetch(`${B}/courier/track/awb/${encodeURIComponent(awb)}`,{headers:{Authorization:"Bearer "+token}});const j=await r.json().catch(()=>({}));return String(j?.tracking_data?.shipment_track?.[0]?.current_status||"")}
