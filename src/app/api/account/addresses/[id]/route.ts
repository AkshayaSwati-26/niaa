import {NextResponse} from "next/server";import {db} from "@/lib/db";import {userId} from "@/lib/auth";import {AS} from "@/lib/address-schema"
export async function PATCH(r:Request,{params}:{params:{id:string}}){const u=userId();if(!u)return NextResponse.json({error:"Not signed in"},{status:401})
 const p=AS.partial().safeParse(await r.json().catch(()=>null));if(!p.success)return NextResponse.json({error:"Invalid address"},{status:400})
 if(!(await db.address.findFirst({where:{id:params.id,userId:u}})))return NextResponse.json({error:"Not found"},{status:404})
 await db.$transaction(async t=>{if(p.data.isDefault)await t.address.updateMany({where:{userId:u},data:{isDefault:false}});await t.address.update({where:{id:params.id},data:p.data})});return NextResponse.json({ok:true})}
export async function DELETE(_:Request,{params}:{params:{id:string}}){const u=userId();if(!u)return NextResponse.json({error:"Not signed in"},{status:401})
 const a=await db.address.findFirst({where:{id:params.id,userId:u}});if(!a)return NextResponse.json({error:"Not found"},{status:404});await db.address.delete({where:{id:a.id}})
 if(a.isDefault){const n=await db.address.findFirst({where:{userId:u}});if(n)await db.address.update({where:{id:n.id},data:{isDefault:true}})}return NextResponse.json({ok:true})}
