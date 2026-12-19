import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {userId} from "@/lib/auth";import {owner} from "@/lib/notify"
export async function GET(r:Request){const pid=new URL(r.url).searchParams.get("productId")||"";const rv=await db.review.findMany({where:{productId:pid,approved:true},orderBy:{createdAt:"desc"},select:{id:true,userName:true,rating:true,body:true,createdAt:true}})
 return NextResponse.json({reviews:rv,avg:rv.length?rv.reduce((s,x)=>s+x.rating,0)/rv.length:0})}
export async function POST(r:Request){const u=userId();if(!u)return NextResponse.json({error:"Please sign in to write a review."},{status:401})
 const p=z.object({productId:z.string(),rating:z.number().int().min(1).max(5),body:z.string().min(5).max(800)}).safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Add a rating and at least a short comment."},{status:400})
 const vs=await db.variant.findMany({where:{productId:p.data.productId},select:{id:true}});const bought=await db.orderItem.findFirst({where:{variantId:{in:vs.map(v=>v.id)},order:{userId:u,status:{in:["PAID","PROCESSING","SHIPPED","DELIVERED"]}}}})
 if(!bought)return NextResponse.json({error:"Only customers who bought this piece can review it."},{status:403})
 const user=await db.user.findUnique({where:{id:u}});await db.review.upsert({where:{productId_userId:{productId:p.data.productId,userId:u}},update:{rating:p.data.rating,body:p.data.body,approved:false},create:{...p.data,userId:u,userName:user?.name.split(" ")[0]||"Customer"}})
 await owner("New review to approve",`<p>${p.data.rating}/5: ${p.data.body.replace(/</g,"&lt;")}</p>`);return NextResponse.json({ok:true})}
