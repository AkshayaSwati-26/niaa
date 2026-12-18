import {NextResponse} from "next/server";import {createHash} from "crypto";import {z} from "zod";import {db} from "@/lib/db";import {hash} from "@/lib/auth";import {limited} from "@/lib/rate"
export async function POST(r:Request){if(await limited(r,"reset",10,36e5))return NextResponse.json({error:"Too many attempts."},{status:429})
 const p=z.object({token:z.string().length(64),password:z.string().min(8).max(100)}).safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Password needs 8+ characters."},{status:400})
 const t=await db.passwordReset.findUnique({where:{tokenHash:createHash("sha256").update(p.data.token).digest("hex")}});if(!t||t.expiresAt<new Date())return NextResponse.json({error:"This link has expired. Request a new one."},{status:400})
 await db.$transaction([db.user.update({where:{id:t.userId},data:{passHash:hash(p.data.password)}}),db.passwordReset.deleteMany({where:{userId:t.userId}})]);return NextResponse.json({ok:true})}
