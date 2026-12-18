import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {userId,verifyPw,hash} from "@/lib/auth";import {limited} from "@/lib/rate"
export async function PATCH(r:Request){const id=userId();if(!id)return NextResponse.json({error:"Not signed in"},{status:401});if(await limited(r,"pw",6,9e5))return NextResponse.json({error:"Too many attempts."},{status:429})
 const p=z.object({current:z.string(),next:z.string().min(8).max(100)}).safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"New password needs 8+ characters."},{status:400})
 const u=await db.user.findUnique({where:{id}});if(!u||!verifyPw(p.data.current,u.passHash))return NextResponse.json({error:"Current password is incorrect."},{status:400})
 await db.user.update({where:{id},data:{passHash:hash(p.data.next)}});return NextResponse.json({ok:true})}
