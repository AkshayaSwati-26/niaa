import {NextResponse} from "next/server";import {z} from "zod";import {db} from "@/lib/db";import {hash,makeUserSession,userCookie} from "@/lib/auth";import {limited} from "@/lib/rate"
const S=z.object({name:z.string().min(2).max(80),email:z.string().email(),password:z.string().min(8).max(100),phone:z.string().max(20).default("")})
export async function POST(r:Request){if(await limited(r,"reg",8,36e5))return NextResponse.json({error:"Too many attempts. Try later."},{status:429})
 const p=S.safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Check your details. Password needs 8+ characters."},{status:400})
 const email=p.data.email.toLowerCase();if(await db.user.findUnique({where:{email}}))return NextResponse.json({error:"An account with this email already exists."},{status:409})
 const u=await db.user.create({data:{name:p.data.name,email,phone:p.data.phone,passHash:hash(p.data.password)}});const res=NextResponse.json({ok:true});res.cookies.set("niaa_user",makeUserSession(u.id),userCookie);return res}
