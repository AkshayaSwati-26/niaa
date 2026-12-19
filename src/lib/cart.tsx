"use client";import {createContext,useContext,useEffect,useState} from "react"
export type Line={variantId:string;title:string;size:string;price:number;qty:number;image?:string}
const C=createContext<any>(null);export const useCart=()=>useContext(C)
export function CartProvider({children}:{children:React.ReactNode}){const [lines,set]=useState<Line[]>([]),[open,setOpen]=useState(false),[ready,setReady]=useState(false)
 useEffect(()=>{try{set(JSON.parse(localStorage.getItem("niaa_cart")||"[]"))}catch{};setReady(true)},[])
 useEffect(()=>{if(ready)try{localStorage.setItem("niaa_cart",JSON.stringify(lines))}catch{}},[lines,ready])
 const add=(l:Line)=>{set(p=>{const e=p.find(x=>x.variantId===l.variantId);return e?p.map(x=>x===e?{...x,qty:Math.min(10,x.qty+l.qty)}:x):[...p,l]});setOpen(true)}
 const setQty=(id:string,q:number)=>set(p=>q<1?p.filter(x=>x.variantId!==id):p.map(x=>x.variantId===id?{...x,qty:Math.min(10,q)}:x))
 return <C.Provider value={{lines,add,setQty,clear:()=>set([]),open,setOpen,count:lines.reduce((s,l)=>s+l.qty,0),subtotal:lines.reduce((s,l)=>s+l.price*l.qty,0)}}>{children}</C.Provider>}
