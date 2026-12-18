import {NextResponse} from "next/server";import {createHash,randomBytes} from "crypto";import {db} from "@/lib/db";import {mail} from "@/lib/notify";import {limited} from "@/lib/rate"
export async function POST(r:Request){if(await limited(r,"forgot",5,36e5))return NextResponse.json({error:"Too many requests. Try again later."},{status:429})
 const {email}=await r.json().catch(()=>({}));const u=await db.user.findUnique({where:{email:String(email||"").toLowerCase()}})
 if(u){const t=randomBytes(32).toString("hex");await db.passwordReset.deleteMany({where:{userId:u.id}});await db.passwordReset.create({data:{userId:u.id,tokenHash:createHash("sha256").update(t).digest("hex"),expiresAt:new Date(Date.now()+36e5)}})
  await mail(u.email,"Reset your Niaa Boutique password",`<p>Use this link within one hour: <a href="${process.env.SITE_URL}/account/reset?token=${t}">Reset password</a>. If you did not ask for this, ignore this email.</p>`)}
 return NextResponse.json({ok:true}) } // same answer whether or not the email exists
