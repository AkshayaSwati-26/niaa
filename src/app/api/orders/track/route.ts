import {NextResponse} from "next/server";import {db} from "@/lib/db";import {limited} from "@/lib/rate"
export async function GET(r:Request){if(await limited(r,"trk",15,6e5))return NextResponse.json({error:"Too many attempts. Please wait."},{status:429});const q=new URL(r.url).searchParams;const o=await db.order.findUnique({where:{number:q.get("number")||""},include:{items:true}})
 if(!o||o.phone.slice(-4)!==(q.get("phone")||"").slice(-4))return NextResponse.json({error:"No order found with those details."},{status:404}) // number + last 4 phone digits
 return NextResponse.json({number:o.number,status:o.status,total:o.total,courier:o.courier,trackingId:o.trackingId,items:o.items.map(i=>({title:i.title,size:i.size,qty:i.qty}))})}
