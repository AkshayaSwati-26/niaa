import {db} from "@/lib/db";import {userId} from "@/lib/auth";import {invoiceHtml,loadTaxInvoice} from "@/lib/invoice"
export async function GET(r:Request){const id=userId();if(!id)return new Response("Please sign in.",{status:401})
 const o=await db.order.findFirst({where:{number:new URL(r.url).searchParams.get("number")||"",userId:id,status:{not:"PENDING"}},include:{items:true}});if(!o)return new Response("Not found",{status:404})
 return new Response(invoiceHtml(o,process.env,await loadTaxInvoice(o.id)),{headers:{"content-type":"text/html; charset=utf-8"}})}
