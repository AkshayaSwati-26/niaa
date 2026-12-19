"use client";import {createContext,useContext,useEffect,useState} from "react"
// Tamil strings cover navigation, bag and key buttons only. Have a native speaker review them before launch.
const TA:Record<string,string>={Shop:"கடை",Bridal:"மணப்பெண்",Story:"எங்கள் கதை",Account:"கணக்கு",Wishlist:"விருப்பப்பட்டியல்",Bag:"பை","Your bag":"உங்கள் பை",Checkout:"பணம் செலுத்த",Close:"மூடு",Subtotal:"மொத்தம்","View full bag":"முழு பையைப் பார்க்க","Your bag is empty.":"உங்கள் பை காலியாக உள்ளது.","Book a designer":"வடிவமைப்பாளரை சந்திக்க","Explore collections":"தொகுப்புகளை பார்க்க","Add to bag":"பையில் சேர்க்க"}
const L=createContext<any>({t:(k:string)=>k,lang:"en",toggle:()=>{}});export const useLang=()=>useContext(L)
export function LangProvider({children}:{children:React.ReactNode}){const [lang,setLang]=useState("en")
 useEffect(()=>{try{const s=localStorage.getItem("niaa_lang");if(s==="ta")setLang("ta")}catch{}},[]);useEffect(()=>{document.documentElement.lang=lang},[lang])
 const toggle=()=>setLang(l=>{const n=l==="en"?"ta":"en";try{localStorage.setItem("niaa_lang",n)}catch{};return n})
 return <L.Provider value={{lang,toggle,t:(k:string)=>lang==="ta"&&TA[k]?TA[k]:k}}>{children}</L.Provider>}
