import {NextResponse} from "next/server";import {sigOk} from "@/lib/rz";import {markPaid} from "@/lib/orders"
export async function POST(r:Request){const raw=await r.text()
 if(!sigOk(raw,r.headers.get("x-razorpay-signature")||"",process.env.RAZORPAY_WEBHOOK_SECRET||"x"))return NextResponse.json({error:"bad signature"},{status:400})
 const e=JSON.parse(raw);if(e.event==="payment.captured"||e.event==="order.paid"){const p=e.payload.payment.entity;await markPaid(p.order_id,p.id)}
 return NextResponse.json({ok:true})}
