import {NextResponse} from "next/server";import {sigOk} from "@/lib/rz";import {markPaid} from "@/lib/orders"
export async function POST(r:Request){const b=await r.json().catch(()=>null);if(!b?.razorpay_order_id||!b.razorpay_payment_id||!b.razorpay_signature)return NextResponse.json({error:"Bad request"},{status:400})
 if(!sigOk(b.razorpay_order_id+"|"+b.razorpay_payment_id,b.razorpay_signature,process.env.RAZORPAY_KEY_SECRET||""))return NextResponse.json({error:"Payment verification failed."},{status:400})
 const o=await markPaid(b.razorpay_order_id,b.razorpay_payment_id);return NextResponse.json({ok:true,orderNumber:o?.number})}
