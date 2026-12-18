import {NextResponse} from "next/server";import {db} from "@/lib/db";import {admin} from "@/lib/auth";import {PS} from "../route"
export const PATCH=admin(async(r,{params})=>{const p=PS.partial().omit({variants:true}).extend({variants:PS.shape.variants.optional()}).safeParse(await r.json());if(!p.success)return NextResponse.json({error:p.error.flatten()},{status:400})
 const {variants,images,details,colours,...d}=p.data as any
 return NextResponse.json(await db.$transaction(async t=>{if(variants){await t.variant.deleteMany({where:{productId:params.id}});await t.variant.createMany({data:variants.map((v:any)=>({...v,productId:params.id}))})}
  return t.product.update({where:{id:params.id},data:{...d,...(images?{images:JSON.stringify(images)}:{}),...(details?{details:JSON.stringify(details)}:{}),...(colours?{colours:JSON.stringify(colours)}:{})},include:{variants:true}})}))})
export const DELETE=admin(async(_,{params})=>{await db.product.update({where:{id:params.id},data:{active:false}});return NextResponse.json({ok:true,note:"Archived, not deleted, so past orders stay intact."})})
