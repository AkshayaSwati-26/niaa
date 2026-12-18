"use client";import {useState} from "react"
export default function Login(){const [e,setE]=useState("")
 return <form className="max-w-sm mx-auto mt-32 grid gap-4 p-6" onSubmit={async x=>{x.preventDefault();const f=Object.fromEntries(new FormData(x.currentTarget));const r=await fetch("/api/admin/login",{method:"POST",body:JSON.stringify(f)});r.ok?location.href="/admin":setE((await r.json()).error)}}>
 <h1 className="font-serif text-4xl">Niaa admin</h1><input name="email" type="email" required placeholder="Email" className="border-b py-2 bg-transparent"/><input name="password" type="password" required placeholder="Password" className="border-b py-2 bg-transparent"/>
 <button className="bg-plum text-pearl py-3 rounded-full">Sign in</button><p role="alert" className="text-orchid">{e}</p></form>}
