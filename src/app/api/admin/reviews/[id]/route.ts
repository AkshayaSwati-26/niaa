import {NextResponse} from "next/server";import {db} from "@/lib/db";import {admin} from "@/lib/auth"
export const PATCH=admin(async(r,{params})=>{const {approved}=await r.json();return NextResponse.json(await db.review.update({where:{id:params.id},data:{approved:!!approved}}))})
export const DELETE=admin(async(_,{params})=>{await db.review.delete({where:{id:params.id}});return NextResponse.json({ok:true})})
