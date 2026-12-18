// Prices are treated as GST-inclusive. Rate and business details come from env: have your CA confirm the rate and HSN before issuing real invoices.
const esc=(s:string)=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]!))
export function gstSplit(total:number,ratePct:number){const taxable=Math.round(total/(1+ratePct/100));return {taxable,gst:total-taxable}}
export function invoiceHtml(o:any,env:Record<string,string|undefined>=process.env){
 const rate=+(env.GST_RATE||5),g=gstSplit(o.total,rate),rs=(n:number)=>"Rs. "+n.toLocaleString("en-IN")
 return `<!doctype html><meta charset="utf-8"><title>Invoice ${esc(o.number)}</title><style>body{font:15px/1.6 Georgia,serif;max-width:720px;margin:40px auto;padding:0 20px;color:#2b2220}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right}@media print{button{display:none}}</style>
<h1>${esc(env.BUSINESS_NAME||"Niaa Boutique")}</h1><p>${esc(env.BUSINESS_ADDRESS||"Chennai, Tamil Nadu")}<br>GSTIN: ${esc(env.GSTIN||"(add GSTIN)")}</p>
<h2>Tax invoice ${esc(o.number)}</h2><p>Date: ${new Date(o.createdAt).toLocaleDateString("en-IN")}<br>Billed to: ${esc(o.customer)}, ${esc(o.phone)}<br>${esc(o.address)}</p>
<table><tr><th>Item</th><th>Size</th><th class="r">Qty</th><th class="r">Amount</th></tr>${o.items.map((i:any)=>`<tr><td>${esc(i.title)}</td><td>${esc(i.size)}</td><td class="r">${i.qty}</td><td class="r">${rs(i.price*i.qty)}</td></tr>`).join("")}
<tr><td colspan="3">Shipping</td><td class="r">${rs(o.shipping)}</td></tr><tr><td colspan="3">Taxable value</td><td class="r">${rs(g.taxable)}</td></tr><tr><td colspan="3">GST included @ ${rate}%</td><td class="r">${rs(g.gst)}</td></tr><tr><th colspan="3">Total paid</th><th class="r">${rs(o.total)}</th></tr></table><p><button onclick="print()">Print or save as PDF</button></p>`}
