import {NextResponse} from "next/server";import {db} from "@/lib/db"
export async function GET(_:Request,{params}:{params:{slug:string}}){const p=await db.product.findUnique({where:{slug:params.slug},include:{variants:true}})
 if(!p||!p.active)return NextResponse.json({error:"Not found"},{status:404});let images:string[]=[],details:Record<string,string>={},colours:string[]=[];try{images=JSON.parse(p.images||"[]")}catch{}try{details=JSON.parse(p.details||"{}")}catch{}try{colours=JSON.parse(p.colours||"[]")}catch{}return NextResponse.json({...p,images,details,colours})}
