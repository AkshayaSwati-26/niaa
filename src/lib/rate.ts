// Uses Upstash Redis (shared across serverless instances) when configured, else in-memory (single server / dev). Fails open if Redis is down.
const m=new Map<string,number[]>()
export async function limited(r:Request,key:string,max:number,windowMs:number):Promise<boolean>{
 const ip=(r.headers.get("x-forwarded-for")||"local").split(",")[0],k=key+":"+ip,U=process.env.UPSTASH_REDIS_REST_URL,T=process.env.UPSTASH_REDIS_REST_TOKEN
 if(U&&T){try{const res=await fetch(U+"/pipeline",{method:"POST",headers:{Authorization:"Bearer "+T},body:JSON.stringify([["INCR",k],["EXPIRE",k,Math.ceil(windowMs/1000),"NX"]])});return (await res.json())[0].result>max}catch{return false}}
 const now=Date.now(),a=(m.get(k)||[]).filter(t=>now-t<windowMs);if(a.length>=max){m.set(k,a);return true}m.set(k,[...a,now]);if(m.size>5000)m.clear();return false}
