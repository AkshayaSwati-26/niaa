import {NextResponse} from "next/server";import {db} from "@/lib/db";import {verifyPw,makeUserSession,userCookie} from "@/lib/auth";import {limited} from "@/lib/rate"
export async function POST(r:Request){if(await limited(r,"ulogin",10,9e5))return NextResponse.json({error:"Too many attempts. Try again in 15 minutes."},{status:429})
 const {email,password}=await r.json().catch(()=>({}));const u=await db.user.findUnique({where:{email:String(email||"").toLowerCase()}})
 if(!u||!verifyPw(String(password||""),u.passHash))return NextResponse.json({error:"Incorrect email or password."},{status:401})
 const res=NextResponse.json({ok:true});res.cookies.set("niaa_user",makeUserSession(u.id),userCookie);return res}
