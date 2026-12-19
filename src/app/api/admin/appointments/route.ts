import {NextResponse} from "next/server";import {db} from "@/lib/db";import {admin} from "@/lib/auth"
export const GET=admin(async()=>NextResponse.json(await db.appointment.findMany({orderBy:{createdAt:"desc"}})))
