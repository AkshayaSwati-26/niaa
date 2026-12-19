import Razorpay from "razorpay";import {createHmac,timingSafeEqual} from "crypto"
export const rz=()=>{if(!process.env.RAZORPAY_KEY_ID)throw new Error("NO_PAYMENTS");return new Razorpay({key_id:process.env.RAZORPAY_KEY_ID,key_secret:process.env.RAZORPAY_KEY_SECRET!})}
export function sigOk(body:string,sig:string,secret:string){const e=createHmac("sha256",secret).update(body).digest("hex");const a=Buffer.from(e),b=Buffer.from(sig||"");return a.length===b.length&&timingSafeEqual(a,b)}
