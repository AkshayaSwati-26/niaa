const headers=[{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"SAMEORIGIN"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},{key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}]
module.exports={output:"standalone",optimizeFonts:false,async headers(){return [{source:"/(.*)",headers}]}}
