import {NextResponse} from "next/server";import {runMaintenance} from "@/lib/maintenance";export const dynamic="force-dynamic"
export async function GET(r:Request){if(!process.env.CRON_SECRET||r.headers.get("authorization")!=="Bearer "+process.env.CRON_SECRET)return NextResponse.json({error:"Unauthorized"},{status:401})
 return NextResponse.json(await runMaintenance())}
