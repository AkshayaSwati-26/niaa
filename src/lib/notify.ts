// Email via Resend's HTTP API (no extra dependency). Set RESEND_API_KEY, MAIL_FROM, OWNER_EMAIL. Never throws: a failed email must not fail an order.
export async function mail(to:string|undefined|null,subject:string,html:string){
 if(!to||!process.env.RESEND_API_KEY){console.log("[notify:skipped]",subject);return}
 try{const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:process.env.MAIL_FROM,to,subject,html})});if(!r.ok)console.error("[notify:error]",r.status)}catch(e){console.error("[notify:error]",e)}}
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]!))
export const owner=(s:string,h:string)=>mail(process.env.OWNER_EMAIL,s,h)
export const orderPaid=(o:any)=>Promise.all([mail(o.email,`Niaa Boutique: order ${o.number} confirmed`,`<p>Thank you, ${esc(o.customer)}. Your order <b>${o.number}</b> (Rs. ${o.total}) is confirmed. Track it on our site with your order number and the last 4 digits of your phone.</p>`),owner(`New paid order ${o.number}`,`<p>${esc(o.customer)}, ${esc(o.phone)}, Rs. ${o.total}</p><p>${o.items.map((i:any)=>esc(i.title)+" ("+esc(i.size)+") x"+i.qty).join("<br>")}</p><p>${esc(o.address)}</p>`)])
export const orderShipped=(o:any)=>mail(o.email,`Niaa Boutique: order ${o.number} has shipped`,`<p>Your order is on its way. ${o.courier?esc(o.courier)+": ":""}${esc(o.trackingId||"")}</p>`)
export const newEnquiry=(e:any)=>owner("New custom enquiry",`<p>${esc(e.name)}, ${esc(e.phone)}<br>${esc(e.occasion)}<br>${esc(e.message)}</p>`)
export const refunded=(o:any,amt:number)=>mail(o.email,`Niaa Boutique: refund for order ${o.number}`,`<p>A refund of Rs. ${amt} for order <b>${o.number}</b> has been issued to your original payment method. Banks usually take 5 to 7 working days to show it.</p>`)
