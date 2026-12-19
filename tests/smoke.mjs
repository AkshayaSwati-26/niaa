// Run with the dev server up: node tests/smoke.mjs [baseUrl]
const B=process.argv[2]||"http://localhost:3001";let bad=0
const t=async(n,f)=>{try{await f();console.log("ok  ",n)}catch(e){bad++;console.log("FAIL",n,e.message)}}
const j=(p,o)=>fetch(B+p,o),eq=(a,b)=>{if(a!==b)throw new Error(`expected ${b}, got ${a}`)}
await t("health",async()=>eq((await j("/api/health")).status,200))
await t("products list",async()=>{const r=await j("/api/products");eq(r.status,200);const data=await r.json();if(!Array.isArray(data.items)||typeof data.total!=="number")throw new Error("expected paged items and total")})
await t("bad enquiry rejected",async()=>eq((await j("/api/enquiries",{method:"POST",body:JSON.stringify({name:"x"})})).status,400))
await t("empty checkout rejected",async()=>eq((await j("/api/checkout",{method:"POST",body:"{}"})).status,400))
await t("admin api needs login",async()=>eq((await j("/api/admin/orders")).status,401))
await t("account needs login",async()=>eq((await j("/api/account/me")).status,401))
await t("cron needs secret",async()=>eq((await j("/api/cron/maintenance")).status,401))
await t("tracking unknown order",async()=>eq((await j("/api/orders/track?number=NOPE&phone=0000")).status,404))
await t("home page renders",async()=>{const r=await j("/");eq(r.status,200)})
process.exit(bad?1:0)
