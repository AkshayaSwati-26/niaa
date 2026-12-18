import {db} from "@/lib/db";import {admin} from "@/lib/auth";import {invoiceHtml} from "@/lib/invoice"
export const GET=admin(async(_,{params})=>{const o=await db.order.findUnique({where:{id:params.id},include:{items:true}});if(!o)return new Response("Not found",{status:404});return new Response(invoiceHtml(o),{headers:{"content-type":"text/html; charset=utf-8"}})})
