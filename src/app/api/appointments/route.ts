import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {limited} from "@/lib/rate";import {owner} from "@/lib/notify"
const S=z.object({name:z.string().min(2).max(80),phone:z.string().min(8).max(20),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),slot:z.enum(["Morning","Afternoon","Evening"]),note:z.string().max(500).default("")})
export async function POST(r:Request){if(await limited(r,"apt",5,6e5))return NextResponse.json({error:"Too many requests. Please try again shortly."},{status:429})
 const p=S.safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Please check your name, phone and date."},{status:400})
 if(new Date(p.data.date)<new Date(new Date().toDateString()))return NextResponse.json({error:"Please choose a future date."},{status:400})
 const a=await db.appointment.create({data:p.data});await owner("New appointment request",`<p>${a.name}, ${a.phone}<br>${a.date} (${a.slot})<br>${a.note}</p>`);return NextResponse.json({ok:true})}
