"use client";import {useState} from "react";import Frame from "@/components/Frame"
const S=["PAID","PROCESSING","SHIPPED","DELIVERED"]
export default function T(){const [o,setO]=useState<any>(null),[e,setE]=useState("")
 return <Frame><main><div className="px-6 md:px-16 py-16 max-w-xl"><h1 className="font-serif text-5xl font-light">Track your order</h1>
  <form className="grid gap-5 mt-8" onSubmit={async x=>{x.preventDefault();const f=new FormData(x.currentTarget);const r=await fetch(`/api/orders/track?number=${f.get("number")}&phone=${f.get("phone")}`);const d=await r.json();r.ok?(setO(d),setE("")):(setO(null),setE(d.error))}}>
  <input name="number" required placeholder="Order number" className="bg-transparent border-b border-plum/30 py-3"/><input name="phone" required placeholder="Last 4 digits of phone" className="bg-transparent border-b border-plum/30 py-3"/><button className="bg-plum text-pearl py-3 rounded-full">Track</button></form><p role="alert" className="text-orchid mt-4">{e}</p>
  {o&&<div className="mt-10"><div className="flex">{S.map((s,i)=><div key={s} className="flex-1 text-center text-xs"><div className={`h-1 ${S.indexOf(o.status)>=i?"bg-orchid":"bg-plum/20"}`}/><p className="mt-2">{s}</p></div>)}</div>
   {o.status==="PENDING"&&<p className="mt-4">Awaiting payment confirmation.</p>}{o.trackingId&&<p className="mt-4">{o.courier}: {o.trackingId}</p>}{o.items.map((i:any,k:number)=><p key={k}>{i.title} ({i.size}) x{i.qty}</p>)}</div>}</div></main></Frame>}
